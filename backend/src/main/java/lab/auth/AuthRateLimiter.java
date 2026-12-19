package lab.auth;

import com.zaxxer.hikari.HikariDataSource;
import jakarta.annotation.PreDestroy;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/**
 * Contadores PostgreSQL compartilhados e confirmados independentemente do login.
 * Um pool pequeno separado evita esgotar o pool das transações de autenticação
 * quando várias requisições precisam incrementar limites ao mesmo tempo.
 */
@Service
@ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
public class AuthRateLimiter {
    private final HikariDataSource pool;
    private final JdbcTemplate db;
    public AuthRateLimiter(AuthSettings settings) {
        pool=new HikariDataSource(); pool.setJdbcUrl(settings.databaseUrl()); pool.setUsername(settings.databaseUser());
        pool.setPassword(settings.databasePassword()); pool.setMaximumPoolSize(2); pool.setMinimumIdle(0);
        pool.setConnectionTimeout(10000); pool.setPoolName("auth-rate-limits");
        db=new JdbcTemplate(pool); // Autocommit: uma instrução SQL atômica por incremento.
    }
    public void check(String scope,String account,int limit) {
        long bucket=java.time.Instant.now().getEpochSecond()/900;
        String key=AuthService.hash(scope+":"+account+":"+bucket);
        Integer hits=db.queryForObject("INSERT INTO auth_rate_limits(bucket_key,hits,expires_at) VALUES (?,1,now()+interval '30 minutes') ON CONFLICT(bucket_key) DO UPDATE SET hits=auth_rate_limits.hits+1 RETURNING hits",Integer.class,key);
        if(hits>limit) throw new AuthFailure(429,"RATE_LIMITED","Muitas tentativas. Aguarde até 15 minutos e tente novamente.");
    }
    @PreDestroy public void close() { pool.close(); }
}
