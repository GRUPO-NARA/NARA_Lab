package lab.learning;

import java.util.*;
import com.fasterxml.jackson.databind.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/** Publica snapshots imutáveis; corrigir uma trilha já publicada exige incrementar sua versão. */
@Component
@ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
public class LearningCatalog {
    private final ObjectMapper json;
    private final JdbcTemplate db;
    public final List<JsonNode> modules;
    public final List<String> characters;
    public LearningCatalog(ObjectMapper json,JdbcTemplate db) throws java.io.IOException {
        this.json=json;this.db=db;
        JsonNode root;try(var in=new ClassPathResource("learning/catalog.json").getInputStream()){root=json.readTree(in);}
        modules=new ArrayList<>();root.get("modules").forEach(modules::add);
        var people=new ArrayList<String>();root.path("characters").forEach(id->people.add(id.asText()));
        if(people.isEmpty())throw new IllegalStateException("Catálogo sem personagens.");
        characters=List.copyOf(people);
        for(JsonNode course:root.get("courses")) {
            validate(course);
            db.update("INSERT INTO learning_courses(module_id,version,definition) VALUES (?,?,?::jsonb) ON CONFLICT DO NOTHING",course.path("moduleId").asText(),course.path("version").asInt(),course.toString());
            if(!course.equals(course(course.path("moduleId").asText(),course.path("version").asInt())))
                throw new IllegalStateException("Definição de trilha já publicada foi alterada. Publique nova versão.");
        }
    }
    private void validate(JsonNode course) {
        var ids=new HashSet<String>();var endpoints=new HashSet<String>();int position=0;
        if(!course.path("lessons").isArray() || course.path("lessons").isEmpty()) throw new IllegalStateException("Trilha sem etapas.");
        for(var lesson:course.path("lessons")) {
            int n=lesson.path("questions").size();
            if(!ids.add(lesson.path("id").asText()) || !endpoints.add(lesson.path("endpoint").asText()) || lesson.path("position").asInt()!=++position || !lesson.path("assessment").asText().equals("quiz") || n<6 || n>12)
                throw new IllegalStateException("Definição de etapa ou quiz inválida.");
            for(var q:lesson.path("questions")) if(!q.path("answer").canConvertToInt() || q.path("answer").asInt()<0 || q.path("answer").asInt()>=q.path("options").size()) throw new IllegalStateException("Gabarito inválido.");
        }
    }
    public JsonNode course(String module,int version) {
        var rows=db.queryForList("SELECT definition::text FROM learning_courses WHERE module_id=? AND version=?",String.class,module,version);
        if(rows.isEmpty()) throw new LearningProblem(404,"COURSE_NOT_FOUND","Trilha não encontrada.");
        try{return json.readTree(rows.getFirst());}catch(Exception e){throw new IllegalStateException("Snapshot inválido.");}
    }
    public JsonNode module(String id) { return modules.stream().filter(m->m.path("id").asText().equals(id)).findFirst().orElseThrow(()->new LearningProblem(404,"MODULE_NOT_FOUND","Módulo não encontrado.")); }
    public JsonNode currentCourse(String module) {var m=module(module);if(!m.path("status").asText().equals("tracked"))throw new LearningProblem(409,"TRACKING_NOT_AVAILABLE","Este módulo ainda não possui uma trilha avaliativa.");return course(module,m.path("currentVersion").asInt());}
    public JsonNode findLesson(JsonNode course,String id) {for(var lesson:course.path("lessons"))if(lesson.path("id").asText().equals(id))return lesson;return null;}
    public JsonNode currentContaining(String id) {for(var m:modules)if(m.path("status").asText().equals("tracked")){var c=currentCourse(m.path("id").asText());if(findLesson(c,id)!=null)return c;}throw new LearningProblem(404,"LESSON_NOT_FOUND","Simulação não encontrada.");}
    /** Identifica a aula pelo endpoint gerado pelo próprio backend, nunca por ID escolhido no JSON do aluno. */
    public String lessonAtEndpoint(String path) {for(var m:modules)if(m.path("status").asText().equals("tracked"))for(var l:currentCourse(m.path("id").asText()).path("lessons"))if(l.path("endpoint").asText().equals(path)||l.path("stateEndpoint").asText().equals(path))return l.path("id").asText();return null;}
}
