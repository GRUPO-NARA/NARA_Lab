package lab.learning;

import java.util.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Indicadores agregados, sem nomes ou e-mails. O período é o semestre de cadastro (coorte), no horário
 * de Brasília: conclusões posteriores continuam no semestre de entrada do estudante.
 */
@Service
@ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
public class AdminDashboardService {
    /** Estudante é quem tem LEARNER sem ADMIN; contas administrativas nunca entram nos indicadores. */
    private static final String STUDENTS="""
        WITH students AS (
         SELECT u.id,u.email_verified,to_char(u.created_at AT TIME ZONE 'America/Sao_Paulo','YYYY')
          ||CASE WHEN extract(month FROM u.created_at AT TIME ZONE 'America/Sao_Paulo')<=6 THEN '-1' ELSE '-2' END AS period
         FROM users u WHERE EXISTS(SELECT 1 FROM user_roles r WHERE r.user_id=u.id AND r.role='LEARNER')
          AND NOT EXISTS(SELECT 1 FROM user_roles r WHERE r.user_id=u.id AND r.role='ADMIN')
        ), cohort AS (SELECT * FROM students WHERE ?::text IS NULL OR period=?)
        """;
    private final JdbcTemplate db;private final LearningCatalog catalog;
    public AdminDashboardService(JdbcTemplate db,LearningCatalog catalog){this.db=db;this.catalog=catalog;}
    public record Students(int registered,int confirmed,int pending,int started){}
    public record Lesson(String id,String title,int position,int viewed,int passed){}
    /** Módulos sem trilha avaliativa não têm números: zero sugeriria que ninguém os acessou. */
    public sealed interface Module permits Tracked,Untracked {}
    public record Untracked(String id,String title,String availability) implements Module {}
    /** completionRate é nulo enquanto ninguém iniciou, pois não há denominador. */
    public record Tracked(String id,String title,String availability,int started,int inProgress,int completed,Integer completionRate,List<Lesson> lessons) implements Module {}
    public record Dashboard(String period,List<String> periods,Students students,List<Module> modules){}

    /** Todas as consultas leem o mesmo instante do banco, para que os totais fechem entre si. */
    @Transactional(readOnly=true,isolation=Isolation.REPEATABLE_READ)
    public Dashboard dashboard(String period) {
        if(period!=null&&!period.matches("[0-9]{4}-[12]")) throw new LearningProblem(400,"INVALID_PERIOD","Informe o período como ano e semestre, por exemplo 2026-1.");
        var periods=db.queryForList(STUDENTS+"SELECT DISTINCT period FROM students ORDER BY period DESC",String.class,null,null);
        var students=db.queryForObject(STUDENTS+"""
            SELECT count(*) AS registered,count(*) FILTER(WHERE email_verified) AS confirmed,
             count(*) FILTER(WHERE EXISTS(SELECT 1 FROM learning_enrollments e WHERE e.user_id=cohort.id AND e.started_at IS NOT NULL)) AS started
            FROM cohort""",(r,n)->new Students(r.getInt("registered"),r.getInt("confirmed"),r.getInt("registered")-r.getInt("confirmed"),r.getInt("started")),period,period);
        var modules=new ArrayList<Module>();
        for(var m:catalog.modules) modules.add(module(m.path("id").asText(),m.path("title").asText(),m.path("status").asText(),period));
        return new Dashboard(period,periods,students,modules);
    }
    private Module module(String id,String title,String availability,String period) {
        if(!availability.equals("tracked")) return new Untracked(id,title,availability);
        var totals=db.queryForMap(STUDENTS+"""
            SELECT count(*) AS started,count(e.completed_at) AS completed
            FROM learning_enrollments e JOIN cohort c ON c.id=e.user_id WHERE e.module_id=? AND e.started_at IS NOT NULL""",period,period,id);
        int started=((Number)totals.get("started")).intValue(),completed=((Number)totals.get("completed")).intValue();
        // Estudantes de versões diferentes da trilha são somados pela identidade da aula, sem repetir pessoas.
        var reached=new HashMap<String,int[]>();
        db.query(STUDENTS+"""
            SELECT p.lesson_id,count(DISTINCT p.user_id) FILTER(WHERE p.viewed_at IS NOT NULL) AS viewed,
             count(DISTINCT p.user_id) FILTER(WHERE p.completed_at IS NOT NULL) AS passed
            FROM learning_progress p JOIN cohort c ON c.id=p.user_id WHERE p.module_id=? GROUP BY p.lesson_id""",
            (org.springframework.jdbc.core.RowCallbackHandler)r->reached.put(r.getString("lesson_id"),new int[]{r.getInt("viewed"),r.getInt("passed")}),period,period,id);
        var lessons=new ArrayList<Lesson>();
        for(var l:catalog.currentCourse(id).path("lessons")) {
            var n=reached.getOrDefault(l.path("id").asText(),new int[2]);
            lessons.add(new Lesson(l.path("id").asText(),l.path("title").asText(),l.path("position").asInt(),n[0],n[1]));
        }
        Integer rate=started==0?null:Math.round(completed*100f/started);
        return new Tracked(id,title,availability,started,started-completed,completed,rate,lessons);
    }
}
