package lab.learning;

import java.util.*;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Case final do módulo: chances por estágio, pausa e correção no servidor.
 * O usuário fica bloqueado durante cada operação, para duas abas não disputarem chances.
 * O progresso das aulas é apenas consultado; administradores exploram sem gravar nada.
 */
@Service
@ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
@Transactional
public class CaseService {
    private final JdbcTemplate db;private final CaseCatalog catalog;private final ObjectMapper json;
    public CaseService(JdbcTemplate db,CaseCatalog catalog,ObjectMapper json){this.db=db;this.catalog=catalog;this.json=json;}

    /** Situação de um estágio na rodada atual. */
    private record Round(int number,int chances,long pauseSeconds,boolean completed){}
    private record Answered(String challenge,List<Integer> answer,boolean correct){}

    public Map<String,Object> state(UUID user,String id,boolean admin) {
        var current=catalog.current(id);if(admin)return preview(user,current);
        lock(user);requireModule(user,current);return state(user,id);
    }
    public Map<String,Object> start(UUID user,String id,boolean admin) {
        var current=catalog.current(id);if(admin)return preview(user,current);
        lock(user);requireModule(user,current);
        if(db.update("INSERT INTO case_progress(user_id,case_id,version) VALUES (?,?,?) ON CONFLICT DO NOTHING",user,id,current.path("version").asInt())>0)open(user,id,current,current.path("stages").get(0));
        return state(user,id);
    }
    public Map<String,Object> answer(UUID user,String id,UUID request,String challengeId,int round,List<Integer> answer,boolean admin) {
        var current=catalog.current(id);if(admin)return explore(user,current,challengeId,answer);
        lock(user);requireModule(user,current);var definition=started(user,id);
        if(definition==null)throw new LearningProblem(409,"CASE_NOT_STARTED","Inicie o projeto final antes de responder.");
        var repeated=repeated(user,definition,request,challengeId,round,answer);if(repeated!=null)return result(repeated,user,id);
        var stage=currentStage(user,id,definition);
        if(stage==null)throw new LearningProblem(409,"CASE_COMPLETED","Você já concluiu este projeto final.");
        String stageId=stage.path("id").asText();var r=round(user,id,definition,stageId);
        if(r.pauseSeconds()>0)throw new LearningProblem(409,"STAGE_PAUSED","Este estágio está em manutenção. Aguarde o fim da pausa.",Map.of("pauseSeconds",r.pauseSeconds()));
        var solved=solved(user,id,stageId,r.number());var next=nextChallenge(stage,solved);
        if(!next.path("id").asText().equals(challengeId))throw new LearningProblem(409,"CHALLENGE_NOT_CURRENT","Este não é o desafio atual. Atualize a página.");
        if(round!=r.number())throw new LearningProblem(409,"ROUND_CHANGED","O estágio recomeçou e as alternativas mudaram de ordem. Atualize a página.");
        var challenge=new CaseChallenge(next,user,r.number());var original=challenge.original(answer);
        for(var a:answers(user,id,stageId,r.number()))if(a.challenge().equals(challengeId)&&a.answer().equals(original))throw new LearningProblem(409,"ALREADY_TESTED","Você já testou esta resposta. Escolha outra.");
        boolean correct=challenge.correct(original);
        db.update("INSERT INTO case_answers(user_id,request_id,case_id,stage_id,challenge_id,round,answer,correct) VALUES (?,?,?,?,?,?,?::jsonb,?)",user,request,id,stageId,challengeId,round,json.valueToTree(original).toString(),correct);
        if(!correct)db.update("UPDATE case_stages SET chances=chances-1,paused_until=CASE WHEN chances=1 THEN now()+(? * interval '1 minute') END WHERE user_id=? AND case_id=? AND stage_id=?",definition.path("pauseMinutes").asInt(),user,id,stageId);
        else if(solved.size()+1==stage.path("challenges").size())finish(user,id,definition,stage);
        return result(challenge.feedback(original),user,id,!correct&&r.chances()==1,correct&&solved.size()+1==stage.path("challenges").size(),stage);
    }

    private void lock(UUID user){db.queryForObject("SELECT id FROM users WHERE id=? FOR UPDATE",UUID.class,user);}
    private void requireModule(UUID user,JsonNode definition) {
        if(db.queryForObject("SELECT count(*) FROM learning_enrollments WHERE user_id=? AND module_id=? AND state='COMPLETED'",Integer.class,user,definition.path("module").asText())==0)
            throw new LearningProblem(403,"CASE_LOCKED","Conclua as aulas do módulo para liberar o projeto final.");
    }
    private JsonNode started(UUID user,String id) {
        return db.queryForList("SELECT version FROM case_progress WHERE user_id=? AND case_id=?",Integer.class,user,id).stream().findFirst().map(v->catalog.version(id,v)).orElse(null);
    }
    private void open(UUID user,String id,JsonNode definition,JsonNode stage) {
        db.update("INSERT INTO case_stages(user_id,case_id,stage_id,chances) VALUES (?,?,?,?)",user,id,stage.path("id").asText(),definition.path("attempts").asInt());
    }
    private void finish(UUID user,String id,JsonNode definition,JsonNode stage) {
        db.update("UPDATE case_stages SET completed_at=now() WHERE user_id=? AND case_id=? AND stage_id=?",user,id,stage.path("id").asText());
        var next=definition.path("stages").get(stage.path("position").asInt());
        if(next!=null)open(user,id,definition,next);
        else db.update("UPDATE case_progress SET completed_at=now() WHERE user_id=? AND case_id=?",user,id);
    }
    private JsonNode currentStage(UUID user,String id,JsonNode definition) {
        var open=db.queryForList("SELECT stage_id FROM case_stages WHERE user_id=? AND case_id=? AND completed_at IS NULL",String.class,user,id);
        for(var s:definition.path("stages"))if(open.contains(s.path("id").asText()))return s;
        return null;
    }
    /** Com a pausa vencida, a leitura já abre a nova rodada: chances novas e outra ordem. */
    private Round round(UUID user,String id,JsonNode definition,String stage) {
        db.update("UPDATE case_stages SET round=round+1,chances=?,paused_until=NULL WHERE user_id=? AND case_id=? AND stage_id=? AND paused_until<=now()",definition.path("attempts").asInt(),user,id,stage);
        return db.query("SELECT round,chances,completed_at IS NOT NULL AS done,COALESCE(CEIL(EXTRACT(EPOCH FROM paused_until-now())),0)::bigint AS pause FROM case_stages WHERE user_id=? AND case_id=? AND stage_id=?",
            (rs,n)->new Round(rs.getInt("round"),rs.getInt("chances"),rs.getLong("pause"),rs.getBoolean("done")),user,id,stage).stream().findFirst().orElse(null);
    }
    private List<Integer> positions(String text){try{return json.readValue(text,new TypeReference<>(){});}catch(Exception e){throw new IllegalStateException("Resposta gravada inválida.");}}
    private List<Answered> answers(UUID user,String id,String stage,int round) {
        return db.query("SELECT challenge_id,answer::text AS answer,correct FROM case_answers WHERE user_id=? AND case_id=? AND stage_id=? AND round=? ORDER BY created_at,request_id",
            (rs,n)->new Answered(rs.getString("challenge_id"),positions(rs.getString("answer")),rs.getBoolean("correct")),user,id,stage,round);
    }
    private Set<String> solved(UUID user,String id,String stage,int round) {
        var ids=new LinkedHashSet<String>();for(var a:answers(user,id,stage,round))if(a.correct())ids.add(a.challenge());return ids;
    }
    private static JsonNode nextChallenge(JsonNode stage,Set<String> solved) {for(var c:stage.path("challenges"))if(!solved.contains(c.path("id").asText()))return c;return null;}
    private static JsonNode find(JsonNode definition,String challenge) {
        for(var s:definition.path("stages"))for(var c:s.path("challenges"))if(c.path("id").asText().equals(challenge))return c;
        throw new LearningProblem(404,"CHALLENGE_NOT_FOUND","Desafio não encontrado.");
    }
    /** A repetição do mesmo envio devolve o mesmo resultado, sem gastar outra chance. */
    private Map<String,Object> repeated(UUID user,JsonNode definition,UUID request,String challenge,int round,List<Integer> answer) {
        var rows=db.queryForList("SELECT challenge_id,round,answer::text AS answer,stage_id FROM case_answers WHERE user_id=? AND request_id=?",user,request);
        if(rows.isEmpty())return null;var row=rows.getFirst();var saved=positions((String)row.get("answer"));
        var c=new CaseChallenge(find(definition,(String)row.get("challenge_id")),user,((Number)row.get("round")).intValue());
        if(!c.id.equals(challenge)||((Number)row.get("round")).intValue()!=round||!c.original(answer).equals(saved))throw new LearningProblem(409,"ANSWER_CONFLICT","Este envio já foi usado com outra resposta.");
        var feedback=c.feedback(saved);String id=definition.path("id").asText();JsonNode stage=null;
        for(var s:definition.path("stages"))if(s.path("id").asText().equals(row.get("stage_id")))stage=s;
        var now=round(user,id,definition,stage.path("id").asText());var last=stage.path("challenges").get(stage.path("challenges").size()-1).path("id").asText();
        boolean correct=c.correct(saved);feedback.put("paused",!correct&&now.pauseSeconds()>0);feedback.put("stageCompleted",correct&&now.completed()&&c.id.equals(last));
        feedback.put("stage",stage);return feedback;
    }
    private Map<String,Object> result(Map<String,Object> repeated,UUID user,String id) {
        var stage=(JsonNode)repeated.remove("stage");return result(repeated,user,id,(boolean)repeated.get("paused"),(boolean)repeated.get("stageCompleted"),stage);
    }
    private Map<String,Object> result(Map<String,Object> feedback,UUID user,String id,boolean paused,boolean stageCompleted,JsonNode stage) {
        var state=state(user,id);feedback.put("paused",paused);feedback.put("stageCompleted",stageCompleted);
        if(stageCompleted)feedback.put("stageDone",stage.path("done"));
        feedback.put("caseCompleted",stageCompleted&&Boolean.TRUE.equals(state.get("completed")));feedback.put("state",state);return feedback;
    }

    private Map<String,Object> header(JsonNode definition,boolean preview) {
        var v=new LinkedHashMap<String,Object>();v.put("id",definition.path("id"));v.put("version",definition.path("version"));v.put("title",definition.path("title"));v.put("story",definition.path("story"));
        v.put("attempts",definition.path("attempts"));v.put("pauseMinutes",definition.path("pauseMinutes"));v.put("preview",preview);return v;
    }
    private Map<String,Object> stageCard(JsonNode definition,JsonNode stage,String state,int solved) {
        var v=new LinkedHashMap<String,Object>();for(String k:List.of("id","position","title","intro"))v.put(k,stage.path(k));
        v.put("state",state);v.put("solved",solved);v.put("total",stage.path("challenges").size());
        var lessons=new ArrayList<Object>();stage.path("lessons").forEach(l->lessons.add(catalog.lesson(definition,l.asText())));v.put("lessons",lessons);return v;
    }
    /** Cada arquivo aparece uma vez, na versão deixada pelo último desafio resolvido. */
    private static void addFiles(Map<String,JsonNode> files,JsonNode challenge) {challenge.path("pieces").forEach(p->files.put(p.path("file").asText(),p));}

    private Map<String,Object> state(UUID user,String id) {
        var definition=started(user,id);boolean started=definition!=null;if(!started)definition=catalog.current(id);
        var v=header(definition,false);v.put("started",started);
        var active=started?currentStage(user,id,definition):null;var stages=new ArrayList<Object>();var files=new LinkedHashMap<String,JsonNode>();int done=0;
        for(var stage:definition.path("stages")) {
            String sid=stage.path("id").asText();var r=started?round(user,id,definition,sid):null;var solved=r==null?Set.<String>of():solved(user,id,sid,r.number());
            String state=r==null?(!started&&stage.path("position").asInt()==1?"CURRENT":"LOCKED"):r.completed()?"COMPLETED":r.pauseSeconds()>0?"PAUSED":"CURRENT";
            var card=stageCard(definition,stage,state,solved.size());stages.add(card);
            var solutions=new ArrayList<Object>();
            for(var c:stage.path("challenges"))if(solved.contains(c.path("id").asText())){addFiles(files,c);if(r.completed())solutions.add(new CaseChallenge(c,user,r.number()).solution());}
            if(r!=null&&r.completed()){done++;card.put("done",stage.path("done"));card.put("solutions",solutions);}
        }
        v.put("completed",started&&active==null);v.put("completedStages",done);v.put("stages",stages);v.put("files",files.values());v.put("currentStage",active==null?null:active.path("id"));
        v.put("challenge",null);v.put("tested",List.of());v.put("review",List.of());v.put("chances",definition.path("attempts"));v.put("round",1);v.put("pauseSeconds",0);
        if(active==null)return v;
        String sid=active.path("id").asText();var r=round(user,id,definition,sid);var given=answers(user,id,sid,r.number());
        v.put("chances",r.chances());v.put("round",r.number());v.put("pauseSeconds",r.pauseSeconds());
        if(r.pauseSeconds()>0) {
            var review=new LinkedHashMap<String,Object>();
            for(var a:given)if(!a.correct()){String lesson=find(definition,a.challenge()).path("lesson").asText();review.putIfAbsent(lesson,catalog.lesson(definition,lesson));}
            v.put("review",review.values());return v;
        }
        var c=new CaseChallenge(nextChallenge(active,solved(user,id,sid,r.number())),user,r.number());
        v.put("challenge",c.view());v.put("lesson",catalog.lesson(definition,c.source.path("lesson").asText()));
        v.put("tested",given.stream().filter(a->a.challenge().equals(c.id)).map(a->c.displayed(a.answer())).toList());
        return v;
    }

    /** Prévia administrativa: todos os desafios, sem limite e sem gravação. */
    private Map<String,Object> preview(UUID user,JsonNode definition) {
        var v=header(definition,true);v.put("started",true);v.put("completed",false);v.put("completedStages",0);
        var stages=new ArrayList<Object>();var challenges=new ArrayList<Object>();
        for(var stage:definition.path("stages")) {
            stages.add(stageCard(definition,stage,"PREVIEW",0));
            for(var c:stage.path("challenges")){var view=new CaseChallenge(c,user,1).view();view.put("stage",stage.path("id"));view.put("lesson",catalog.lesson(definition,c.path("lesson").asText()));challenges.add(view);}
        }
        v.put("stages",stages);v.put("challenges",challenges);v.put("files",List.of());v.put("round",1);v.put("tested",List.of());v.put("pauseSeconds",0);return v;
    }
    private Map<String,Object> explore(UUID user,JsonNode definition,String challengeId,List<Integer> answer) {
        var c=new CaseChallenge(find(definition,challengeId),user,1);var original=c.original(answer);var r=c.feedback(original);
        r.put("paused",false);r.put("stageCompleted",false);r.put("caseCompleted",false);if(c.correct(original))r.put("files",c.source.path("pieces"));return r;
    }
}
