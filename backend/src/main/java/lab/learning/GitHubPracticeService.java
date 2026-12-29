package lab.learning;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Entrega da prática de GitHub, validada só pelo sistema. A consulta ao GitHub acontece fora de transação:
 * uma resposta lenta não segura o banco. Cada conta espera um minuto entre as conferências.
 */
@Service
@ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
public class GitHubPracticeService {
    private static final int WAIT=60;
    private static final String MODULE="github", LETTERS="23456789ABCDEFGHJKLMNPQRSTUVWXYZ", SITE="https://github.com/";
    private final JdbcTemplate db; private final LearningService learning; private final LearningCatalog catalog; private final GitHubPracticeCheck check; private final ObjectMapper json; private final TransactionTemplate transaction;
    public GitHubPracticeService(JdbcTemplate db,LearningService learning,LearningCatalog catalog,GitHubPracticeCheck check,ObjectMapper json,PlatformTransactionManager transactions) {
        this.db=db; this.learning=learning; this.catalog=catalog; this.check=check; this.json=json; this.transaction=new TransactionTemplate(transactions);
    }

    public Map<String,Object> state(UUID user,boolean admin) { if(!admin)requireLessons(user); return view(user,admin); }

    public Map<String,Object> check(UUID user,String link,boolean admin) {
        if(admin)throw new LearningProblem(409,"PREVIEW_ONLY","Administradores veem a prática, mas não fazem entregas.");
        requireLessons(user); String name=GitHubPracticeCheck.repository(link), code=begin(user,name);
        if(code==null)return view(user,false);
        GitHubPracticeCheck.Outcome outcome;
        try { outcome=check.run(name,code); }
        catch(GitHubClient.Unavailable e) {
            if(e.retryAt!=null)throw new LearningProblem(503,"GITHUB_LIMIT","O GitHub atingiu o limite de consultas desta hora. Seu link está guardado.",Map.of("retryAt",e.retryAt.toString()));
            throw new LearningProblem(503,"GITHUB_UNAVAILABLE","O GitHub não respondeu agora. Seu link está guardado: tente de novo em um minuto.");
        }
        try { save(user,outcome,outcome.passed()); }
        catch(DuplicateKeyException e) {
            var results=new ArrayList<>(outcome.results());
            results.set(0,new GitHubPracticeCheck.Result(results.getFirst().id(),"missing","Este repositório já foi entregue por outra conta. Entregue um que você criou."));
            save(user,new GitHubPracticeCheck.Outcome(results,outcome.repositoryId(),outcome.commit()),false);
        }
        return view(user,false);
    }

    private void requireLessons(UUID user) {
        if(!learning.finishedLessons(user,MODULE)&&row(user).isEmpty())throw new LearningProblem(403,"PRACTICE_LOCKED","Conclua as aulas de GitHub para liberar a prática.");
    }
    /** Guarda o link e marca a hora antes de consultar. Devolve o código da conta, ou null se a prática já foi concluída. */
    private String begin(UUID user,String name) {
        return transaction.execute(status->{
            db.queryForObject("SELECT id FROM users WHERE id=? FOR UPDATE",UUID.class,user); var row=row(user);
            if(row.get("completed_at")!=null)return null;
            int wait=wait(row); if(wait>0)throw new LearningProblem(409,"PRACTICE_WAIT","Aguarde um minuto entre uma conferência e outra.",Map.of("waitSeconds",wait));
            db.update("INSERT INTO github_practice(user_id,code,repository) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET checked_at=now(),repository=EXCLUDED.repository,results=CASE WHEN lower(github_practice.repository)=lower(EXCLUDED.repository) THEN github_practice.results END",user,code(user),name);
            return (String)row(user).get("code");
        });
    }
    private void save(UUID user,GitHubPracticeCheck.Outcome outcome,boolean passed) {
        db.update("UPDATE github_practice SET results=?::jsonb,repository_id=?,commit_sha=?,completed_at=CASE WHEN ? THEN now() END WHERE user_id=? AND completed_at IS NULL",json.valueToTree(outcome.results()).toString(),outcome.repositoryId(),outcome.commit(),passed,user);
    }
    private Map<String,Object> row(UUID user) {
        return db.queryForList("SELECT *,ceil(extract(epoch FROM checked_at-now()))+? AS wait FROM github_practice WHERE user_id=?",WAIT,user).stream().findFirst().orElse(Map.of());
    }
    private static int wait(Map<String,Object> row) { return row.get("wait") instanceof Number n?Math.max(0,n.intValue()):0; }
    /** O código nasce da conta, então é o mesmo antes e depois da primeira conferência, sem gravar nada ao abrir a página. */
    static String code(UUID user) {
        try {
            byte[] hash=MessageDigest.getInstance("SHA-256").digest(("github-practice:"+user).getBytes(StandardCharsets.UTF_8));
            var code=new StringBuilder("NARA-"); for(int i=0;i<5;i++)code.append(LETTERS.charAt(hash[i]&31)); return code.toString();
        } catch(NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }
    private Map<String,Object> view(UUID user,boolean admin) {
        var row=admin?Map.<String,Object>of():row(user); boolean completed=row.get("completed_at")!=null;
        List<GitHubPracticeCheck.Result> results=GitHubPracticeCheck.pending();
        if(row.get("results")!=null)try { results=json.readValue(row.get("results").toString(),new TypeReference<>(){}); } catch(java.io.IOException e) { throw new IllegalStateException("Resultado gravado inválido."); }
        var course=catalog.currentCourse(MODULE); var items=new ArrayList<Object>();
        for(var item:GitHubPracticeCheck.Item.values()) {
            var result=results.stream().filter(r->r.id().equals(item.id())).findFirst().orElseThrow(); var lesson=catalog.findLesson(course,item.lesson);
            items.add(Map.of("id",item.id(),"title",item.title,"state",result.state(),"message",result.message(),"lesson",Map.of("title",lesson.path("title").asText(),"position",lesson.path("position").asInt(),"path",lesson.path("path").asText())));
        }
        var view=new LinkedHashMap<String,Object>(); view.put("preview",admin); view.put("code",row.getOrDefault("code",code(user))); view.put("completed",completed);
        view.put("repository",row.get("repository")==null?null:SITE+row.get("repository")); view.put("commit",completed?row.get("commit_sha"):null); view.put("waitSeconds",completed?0:wait(row)); view.put("items",items);
        return view;
    }
}
