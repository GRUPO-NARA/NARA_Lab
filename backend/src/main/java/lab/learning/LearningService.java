package lab.learning;

import java.util.*;
import com.fasterxml.jackson.databind.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Regras de matrícula, execução e avaliação. Toda identidade vem do JWT validado.
 * Escritas bloqueiam o usuário: ativação, troca, avanço e tentativas não disputam estados
 * inconsistentes entre dispositivos. Administradores exploram sem gerar progresso/alunos.
 */
@Service
@ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
@Transactional
public class LearningService {
    private final JdbcTemplate db;private final LearningCatalog catalog;private final ObjectMapper json;
    public LearningService(JdbcTemplate db,LearningCatalog catalog,ObjectMapper json){this.db=db;this.catalog=catalog;this.json=json;}
    private static Map<String,Object> data(Object... pairs){var m=new LinkedHashMap<String,Object>();for(int i=0;i<pairs.length;i+=2)m.put((String)pairs[i],pairs[i+1]);return m;}
    private void lock(UUID user){db.queryForObject("SELECT id FROM users WHERE id=? FOR UPDATE",UUID.class,user);}
    private Map<String,Object> enrollment(UUID user,String module){return db.queryForList("SELECT * FROM learning_enrollments WHERE user_id=? AND module_id=?",user,module).stream().findFirst().orElse(Map.of());}
    private Map<String,Object> active(UUID user){return db.queryForList("SELECT * FROM learning_enrollments WHERE user_id=? AND state='ACTIVE'",user).stream().findFirst().orElse(Map.of());}
    private Map<String,Object> activeInfo(Map<String,Object> row){return row.isEmpty()?null:data("id",row.get("id"),"moduleId",row.get("module_id"),"title",catalog.module((String)row.get("module_id")).path("title").asText());}
    private Map<String,Object> progress(UUID user,JsonNode c,String id){return db.queryForList("SELECT * FROM learning_progress WHERE user_id=? AND module_id=? AND version=? AND lesson_id=?",user,c.path("moduleId").asText(),c.path("version").asInt(),id).stream().findFirst().orElse(Map.of());}
    private record Access(JsonNode course,JsonNode lesson,Map<String,Object> enrollment,boolean additional){}
    private Access resolve(UUID user,String lessonId){
        var current=catalog.currentContaining(lessonId);var e=enrollment(user,current.path("moduleId").asText());
        var pinned=e.isEmpty()?current:catalog.course((String)e.get("module_id"),((Number)e.get("version")).intValue());
        var l=catalog.findLesson(pinned,lessonId);
        if(l!=null)return new Access(pinned,l,e,false);
        if("COMPLETED".equals(e.get("state")))return new Access(current,catalog.findLesson(current,lessonId),e,true);
        throw new LearningProblem(403,"LESSON_LOCKED","Conclua sua versão da trilha antes dos conteúdos adicionais.");
    }
    private Access resolve(UUID user,String lessonId,boolean admin){
        if(!admin)return resolve(user,lessonId);
        var current=catalog.currentContaining(lessonId);return new Access(current,catalog.findLesson(current,lessonId),Map.of(),false);
    }
    private boolean completed(UUID user,JsonNode c,String id){return progress(user,c,id).get("completed_at")!=null;}
    /** Aulas adicionais são concluídas na versão vigente da época; a conquista vale em todas as seguintes. */
    private boolean completedInAnyVersion(UUID user,String module,String id){return db.queryForObject("SELECT count(*) FROM learning_progress WHERE user_id=? AND module_id=? AND lesson_id=? AND completed_at IS NOT NULL",Integer.class,user,module,id)>0;}
    /** Aulas publicadas depois da conclusão também abrem em ordem. */
    private boolean additionalLocked(UUID user,JsonNode course,String id){
        String module=course.path("moduleId").asText();if(completedInAnyVersion(user,module,id))return false;
        for(var previous:course.path("lessons")){
            if(previous.path("id").asText().equals(id))return false;
            if(previous.path("required").asBoolean()&&!completedInAnyVersion(user,module,previous.path("id").asText()))return true;
        }
        return false;
    }
    /** Nome da trilha que falta concluir antes desta, ou null. Quem já começou não perde o acesso se a anterior crescer. */
    private String missingPrerequisite(UUID user,String module,Map<String,Object> enrollment){
        String required=catalog.module(module).path("requires").asText("");if(required.isEmpty()||!enrollment.isEmpty())return null;
        return finishedLessons(user,required)?null:catalog.module(required).path("title").asText();
    }
    /** Todas as aulas obrigatórias da versão vigente, concluídas em qualquer versão. */
    public boolean finishedLessons(UUID user,String module){
        for(var l:catalog.currentCourse(module).path("lessons"))if(l.path("required").asBoolean()&&!completedInAnyVersion(user,module,l.path("id").asText()))return false;
        return true;
    }
    /** Situação da prática no mapa; a entrega em si fica em GitHubPracticeService. */
    private String practice(UUID user,String module,boolean admin){
        if(admin)return "PREVIEW";
        var rows=db.queryForList("SELECT completed_at IS NOT NULL FROM github_practice WHERE user_id=?",Boolean.class,user);
        return rows.contains(true)?"COMPLETED":!rows.isEmpty()||finishedLessons(user,module)?"AVAILABLE":"LOCKED";
    }
    private void requirePrerequisite(UUID user,String module,Map<String,Object> enrollment){
        String missing=missingPrerequisite(user,module,enrollment);if(missing!=null)throw new LearningProblem(403,"LESSON_LOCKED","Conclua "+missing+" para abrir esta trilha.");
    }
    /** Revisão de etapas concluídas não pausa outra trilha nem desfaz conquistas. */
    private void ensure(UUID user,Access a,boolean admin){
        if(!admin && a.additional() && additionalLocked(user,a.course(),a.lesson().path("id").asText()))throw new LearningProblem(403,"LESSON_LOCKED","Conclua as etapas anteriores para liberar esta simulação.");
        if(admin || a.additional() || "COMPLETED".equals(a.enrollment().get("state")) || completed(user,a.course(),a.lesson().path("id").asText()))return;
        var running=active(user);String module=a.course().path("moduleId").asText();
        requirePrerequisite(user,module,a.enrollment());
        if(!running.isEmpty()&&!module.equals(running.get("module_id")))throw new LearningProblem(409,"ACTIVE_MODULE_EXISTS","Você já possui outra trilha ativa. Confirme a troca em Meu aprendizado.",activeInfo(running));
        if("PAUSED".equals(a.enrollment().get("state")))throw new LearningProblem(409,"MODULE_PAUSED","Retome esta trilha em Meu aprendizado.");
        for(var previous:a.course().path("lessons")) {
            if(previous.path("id").asText().equals(a.lesson().path("id").asText()))break;
            if(previous.path("required").asBoolean()&&!completed(user,a.course(),previous.path("id").asText()))throw new LearningProblem(403,"LESSON_LOCKED","Conclua as etapas anteriores para liberar esta simulação.");
        }
    }
    public void requireExecution(UUID user,String lessonId,boolean admin){ensure(user,resolve(user,lessonId,admin),admin);}
    /** Uma troca exige confirmação vinculada à matrícula que o usuário efetivamente viu. */
    public Map<String,Object> activate(UUID user,String module,boolean confirm,UUID expected,boolean admin){
        if(admin)return summary(user,true);
        lock(user);var current=catalog.currentCourse(module);var e=enrollment(user,module);var running=active(user);
        if("COMPLETED".equals(e.get("state")))return summary(user,false);
        requirePrerequisite(user,module,e);
        if(!running.isEmpty()&&!module.equals(running.get("module_id"))) {
            if(!confirm)throw new LearningProblem(409,"ACTIVE_MODULE_EXISTS","Pausar a trilha atual e iniciar a selecionada? Seu progresso será preservado.",activeInfo(running));
            if(!Objects.equals(expected,running.get("id")))throw new LearningProblem(409,"ACTIVE_MODULE_CHANGED","A trilha ativa mudou em outra aba. Atualize e confirme novamente.",activeInfo(running));
            db.update("UPDATE learning_enrollments SET state='PAUSED',updated_at=now() WHERE id=?",running.get("id"));
        }
        if(e.isEmpty()) db.update("INSERT INTO learning_enrollments(id,user_id,module_id,version,state) VALUES (?,?,?,?,'ACTIVE')",UUID.randomUUID(),user,module,current.path("version").asInt());
        else db.update("UPDATE learning_enrollments SET state='ACTIVE',updated_at=now() WHERE id=?",e.get("id"));
        return summary(user,false);
    }
    /** Só uma sequência calculada com sucesso inicia a aula; erros didáticos também são sequências válidas. */
    public Map<String,Object> registerRun(UUID user,String lessonId,JsonNode steps,boolean admin){
        if(admin)return data("mode","preview","lessonId",lessonId,"runId",null);
        lock(user);var a=resolve(user,lessonId);ensure(user,a,false);String module=a.course().path("moduleId").asText();int version=a.course().path("version").asInt();
        if(a.enrollment().isEmpty())activate(user,module,false,null,false);
        db.update("UPDATE learning_enrollments SET started_at=COALESCE(started_at,now()),last_lesson_id=?,updated_at=now() WHERE user_id=? AND module_id=?",lessonId,user,module);
        db.update("INSERT INTO learning_progress(user_id,module_id,version,lesson_id) VALUES (?,?,?,?) ON CONFLICT DO NOTHING",user,module,version,lessonId);
        var ids=json.createArrayNode();for(var step:steps)ids.add(step.path("id").asText());
        UUID run=UUID.randomUUID();db.update("INSERT INTO learning_runs(id,user_id,module_id,version,lesson_id,step_ids,next_allowed_at) VALUES (?,?,?,?,?,?::jsonb,now()+interval '100 milliseconds')",run,user,module,version,lessonId,ids.toString());
        return data("mode","tracked","lessonId",lessonId,"runId",run);
    }
    /**
     * Recibos ordenados/idempotentes pertencem ao usuário e à execução emitida pelo servidor.
     * O cliente só os envia ao fim do relógio de cada etapa. Isso valida o protocolo, não prova atenção humana.
     */
    public Map<String,Object> acknowledge(UUID user,UUID run,int index,String stepId){
        lock(user);var rows=db.queryForList("SELECT *,next_allowed_at<=now() AS ready,expires_at>now() AS fresh FROM learning_runs WHERE id=? AND user_id=? FOR UPDATE",run,user);
        if(rows.isEmpty())throw new LearningProblem(404,"RUN_NOT_FOUND","Execução não encontrada.");
        var r=rows.getFirst();var c=catalog.course((String)r.get("module_id"),((Number)r.get("version")).intValue());
        var a=resolve(user,(String)r.get("lesson_id"));ensure(user,a,false);
        JsonNode ids=parse(r.get("step_ids").toString());int next=((Number)r.get("next_step")).intValue();
        if(index<0||index>=ids.size()||!ids.get(index).asText().equals(stepId))throw new LearningProblem(400,"INVALID_STEP","Etapa inválida para esta execução.");
        if(index<next)return lesson(user,(String)r.get("lesson_id"),false);
        if(!Boolean.TRUE.equals(r.get("fresh")))throw new LearningProblem(409,"RUN_EXPIRED","Esta execução expirou. Execute novamente.");
        if(index!=next)throw new LearningProblem(409,"STEP_OUT_OF_ORDER","As etapas precisam ser reproduzidas na ordem.");
        if(!Boolean.TRUE.equals(r.get("ready")))throw new LearningProblem(409,"STEP_TOO_EARLY","Aguarde o término da etapa para salvar.");
        boolean done=index==ids.size()-1;
        db.update("UPDATE learning_runs SET next_step=next_step+1,next_allowed_at=now()+(? * interval '1 millisecond'),completed_at=CASE WHEN ? THEN now() ELSE completed_at END WHERE id=?",index==ids.size()-2?0:100,done,run);
        if(done)db.update("UPDATE learning_progress SET viewed_at=COALESCE(viewed_at,now()),updated_at=now() WHERE user_id=? AND module_id=? AND version=? AND lesson_id=?",user,c.path("moduleId").asText(),c.path("version").asInt(),r.get("lesson_id"));
        return lesson(user,(String)r.get("lesson_id"),false);
    }
    private JsonNode parse(String text){try{return json.readTree(text);}catch(Exception e){throw new IllegalStateException("Registro inválido.");}}
    public Map<String,Object> lesson(UUID user,String lessonId,boolean admin){
        var a=resolve(user,lessonId,admin);ensure(user,a,admin);var p=admin?Map.<String,Object>of():progress(user,a.course(),lessonId);
        var quiz=new ArrayList<Object>();for(var q:a.lesson().path("questions"))quiz.add(data("id",q.path("id").asText(),"question",q.path("question").asText(),"options",q.path("options")));
        return data("id",lessonId,"moduleId",a.course().path("moduleId").asText(),"version",a.course().path("version").asInt(),"title",a.lesson().path("title").asText(),"preview",admin,"additional",a.additional(),"quizUnlocked",admin||p.get("viewed_at")!=null,"completed",p.get("completed_at")!=null||a.additional()&&completedInAnyVersion(user,a.course().path("moduleId").asText(),lessonId),"bestCorrect",p.getOrDefault("best_correct",0),"quiz",quiz);
    }
    /** A nota é calculada pelo snapshot do servidor; UUID de tentativa impede dupla correção por retry. */
    public Map<String,Object> submit(UUID user,String lessonId,UUID request,List<Integer> answers,boolean admin){
        lock(user);
        if(!admin){var existing=db.queryForList("SELECT lesson_id,answers::text,result::text FROM learning_attempts WHERE user_id=? AND request_id=?",user,request);
            if(!existing.isEmpty()){var row=existing.getFirst();if(!row.get("lesson_id").equals(lessonId)||!parse((String)row.get("answers")).equals(json.valueToTree(answers)))throw new LearningProblem(409,"ATTEMPT_CONFLICT","A tentativa já foi usada com outras respostas.");return json.convertValue(parse((String)row.get("result")),LinkedHashMap.class);}}
        var a=resolve(user,lessonId,admin);ensure(user,a,admin);var p=progress(user,a.course(),lessonId);
        if(!admin&&p.get("viewed_at")==null)throw new LearningProblem(403,"QUIZ_LOCKED","Reproduza todas as etapas antes de responder ao quiz.");
        var questions=a.lesson().path("questions");if(answers==null||answers.size()!=questions.size())throw new LearningProblem(400,"INCOMPLETE_QUIZ","Responda todas as questões.");
        int correct=0;var feedback=new ArrayList<Object>();var recommendations=new LinkedHashMap<String,Object>();
        for(int i=0;i<questions.size();i++){var q=questions.get(i);Integer answer=answers.get(i);if(answer==null||answer<0||answer>=q.path("options").size())throw new LearningProblem(400,"INVALID_ANSWER","Alternativa inválida.");
            boolean right=answer==q.path("answer").asInt();if(right)correct++;else recommendations.putIfAbsent(q.path("topic").asText(),data("topic",q.path("topic").asText(),"study",q.path("study").asText()));
            feedback.add(data("correctAnswer",q.path("answer").asInt(),"correct",right,"explanation",q.path("explanation").asText()));}
        boolean passed=correct*100>=questions.size()*75;var result=data("correct",correct,"total",questions.size(),"percentage",correct*100.0/questions.size(),"passed",passed,"recommendations",new ArrayList<>(recommendations.values()),"feedback",feedback,"preview",admin);
        if(admin)return result;
        String module=a.course().path("moduleId").asText();int version=a.course().path("version").asInt();
        db.update("UPDATE learning_progress SET best_correct=GREATEST(best_correct,?),completed_at=CASE WHEN ? THEN COALESCE(completed_at,now()) ELSE completed_at END,updated_at=now() WHERE user_id=? AND module_id=? AND version=? AND lesson_id=?",correct,passed,user,module,version,lessonId);
        boolean complete=true;for(var l:a.course().path("lessons"))if(l.path("required").asBoolean()&&!completed(user,a.course(),l.path("id").asText()))complete=false;
        if(complete)db.update("UPDATE learning_enrollments SET state='COMPLETED',completed_at=COALESCE(completed_at,now()),updated_at=now() WHERE user_id=? AND module_id=? AND version=?",user,module,version);
        db.update("INSERT INTO learning_attempts(user_id,request_id,module_id,version,lesson_id,answers,result,correct) VALUES (?,?,?,?,?,?::jsonb,?::jsonb,?)",user,request,module,version,lessonId,json.valueToTree(answers).toString(),json.valueToTree(result).toString(),correct);
        return result;
    }
    /** Resumo por conta, sem consultar ou aceitar identificador de outro estudante. */
    public Map<String,Object> summary(UUID user,boolean admin){
        var cards=new ArrayList<Object>();Object resume=null;var running=admin?Map.<String,Object>of():active(user);
        for(var m:catalog.modules){String id=m.path("id").asText();var card=data("id",id,"title",m.path("title").asText(),"availability",m.path("status").asText(),"path",m.path("path").asText(null));cards.add(card);
            if(!m.path("status").asText().equals("tracked"))continue;
            var e=admin?Map.<String,Object>of():enrollment(user,id);var c=e.isEmpty()?catalog.currentCourse(id):catalog.course(id,((Number)e.get("version")).intValue());
            var lessons=new ArrayList<Object>();int done=0;int requiredTotal=0;Object continuation=null;
            for(var l:c.path("lessons")){String lid=l.path("id").asText();var p=admin?Map.<String,Object>of():progress(user,c,lid);boolean finished=p.get("completed_at")!=null;if(l.path("required").asBoolean()){requiredTotal++;if(finished)done++;}
                boolean locked=false;try{ensure(user,new Access(c,l,e,false),admin);}catch(LearningProblem ex){locked=true;}
                String state=admin?"PREVIEW":finished?"COMPLETED":p.get("viewed_at")!=null?"QUIZ_READY":p.isEmpty()?"NOT_STARTED":"IN_PROGRESS";
                var item=data("id",lid,"title",l.path("title").asText(),"path",l.path("path").asText(),"position",l.path("position").asInt(),"required",l.path("required").asBoolean(),"state",state,"locked",locked,"bestCorrect",admin?null:p.getOrDefault("best_correct",0),"totalQuestions",l.path("questions").size());lessons.add(item);
                if(continuation==null&&!locked&&!finished)continuation=item;
            }
            var additional=new ArrayList<Object>();if(!e.isEmpty()&&"COMPLETED".equals(e.get("state"))){
                var latest=catalog.currentCourse(id);
                for(var l:latest.path("lessons")){String lid=l.path("id").asText();if(catalog.findLesson(c,lid)!=null)continue;var p=progress(user,latest,lid);
                    additional.add(data("id",lid,"title",l.path("title").asText(),"path",l.path("path").asText(),"position",l.path("position").asInt(),"state",completedInAnyVersion(user,id,lid)?"COMPLETED":p.get("viewed_at")!=null?"QUIZ_READY":p.isEmpty()?"NOT_STARTED":"IN_PROGRESS","locked",additionalLocked(user,latest,lid)));}
            }
            card.putAll(data("requires",admin?null:missingPrerequisite(user,id,e),"version",c.path("version").asInt(),"state",admin?"PREVIEW":e.getOrDefault("state","NOT_STARTED"),"started",e.get("started_at")!=null,"completedLessons",admin?null:done,"totalLessons",requiredTotal,"percentage",admin?null:done*100/Math.max(1,requiredTotal),"lessons",lessons,"additionalLessons",additional));
            if(id.equals("github"))card.put("practice",practice(user,id,admin));
            if(!running.isEmpty()&&id.equals(running.get("module_id")))resume=continuation;
            if(resume==null&&running.isEmpty()&&!e.isEmpty()&&continuation!=null)resume=continuation;
        }
        return data("preview",admin,"activeModule",activeInfo(running),"continueLesson",resume,"modules",cards);
    }
}
