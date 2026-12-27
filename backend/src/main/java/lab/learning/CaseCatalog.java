package lab.learning;

import java.util.*;
import com.fasterxml.jackson.databind.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/** Publica versões imutáveis dos cases: quem começou em uma versão termina nela. */
@Component
@ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
public class CaseCatalog {
    private static final List<String> IDS=List.of("backend");
    private final JdbcTemplate db;private final ObjectMapper json;private final LearningCatalog lessons;
    private final Map<String,JsonNode> current=new LinkedHashMap<>();
    public CaseCatalog(JdbcTemplate db,ObjectMapper json,LearningCatalog lessons) throws java.io.IOException {
        this.db=db;this.json=json;this.lessons=lessons;
        for(String id:IDS) {
            JsonNode c;try(var in=new ClassPathResource("learning/cases/"+id+".json").getInputStream()){c=json.readTree(in);}
            validate(c);int version=c.path("version").asInt();
            db.update("INSERT INTO case_definitions(case_id,version,definition) VALUES (?,?,?::jsonb) ON CONFLICT DO NOTHING",id,version,c.toString());
            if(!c.equals(version(id,version)))throw new IllegalStateException("Definição de case já publicada foi alterada. Publique nova versão.");
            current.put(id,c);
        }
    }
    public JsonNode current(String id) {var c=current.get(id);if(c==null)throw new LearningProblem(404,"CASE_NOT_FOUND","Case não encontrado.");return c;}
    public JsonNode version(String id,int version) {
        try{return json.readTree(db.queryForObject("SELECT definition::text FROM case_definitions WHERE case_id=? AND version=?",String.class,id,version));}
        catch(com.fasterxml.jackson.core.JsonProcessingException e){throw new IllegalStateException("Definição de case inválida.");}
    }
    /** Título e caminho da aula indicada para revisão. */
    public Map<String,Object> lesson(JsonNode definition,String id) {
        var l=lessons.findLesson(lessons.currentCourse(definition.path("module").asText()),id);
        return l==null?null:Map.of("id",id,"title",l.path("title").asText(),"path",l.path("path").asText());
    }
    /** Um erro editorial impede a inicialização, em vez de chegar ao estudante. */
    private void validate(JsonNode c) {
        var ids=new HashSet<String>();
        check(c.path("attempts").asInt()>0&&c.path("pauseMinutes").asInt()>0&&!c.path("stages").isEmpty(),"regras");
        for(var stage:c.path("stages")) {
            check(ids.add(stage.path("id").asText())&&!stage.path("challenges").isEmpty(),"estágio");
            for(var q:stage.path("challenges")) {
                String id=q.path("id").asText();
                check(ids.add(id)&&lesson(c,q.path("lesson").asText())!=null&&!q.path("hint").asText().isBlank()&&!q.path("explanation").asText().isBlank(),id);
                switch(q.path("type").asText()) {
                    case "choice" -> {int right=0;for(var o:q.path("options")){if(o.path("correct").asBoolean())right++;check(!o.path("outcome").asText().isBlank(),id);}check(right==1&&q.path("options").size()==3,id);}
                    case "order" -> {check(q.path("items").size()>2,id);for(int i=1;i<q.path("items").size();i++)check(q.path("items").get(i).has("early"),id);}
                    case "match" -> {var rights=new HashSet<String>();for(var p:q.path("pairs"))check(rights.add(p.path("right").asText())&&p.has("wrong"),id);check(rights.size()>2,id);}
                    case "line" -> check(q.path("answer").asInt()>=1&&q.path("answer").asInt()<=q.path("lines").size()&&q.has("otherLine"),id);
                    default -> check(false,id);
                }
            }
        }
    }
    private static void check(boolean valid,String where) {if(!valid)throw new IllegalStateException("Definição de case inválida: "+where);}
}
