package lab.auth;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.transaction.annotation.Transactional;

/** Limpa registros vencidos sem apagar refresh consumido de uma sessão ainda ativa. */
@Configuration
@EnableScheduling
@ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
public class AuthCleanup {
    private final JdbcTemplate db;
    public AuthCleanup(JdbcTemplate db){this.db=db;}
    @Scheduled(fixedDelay=3600000,initialDelay=60000)
    @Transactional
    public void removeExpired() {
        db.update("DELETE FROM learning_runs WHERE expires_at<now()");
        db.update("DELETE FROM web_sessions WHERE expires_at<now()");
        db.update("DELETE FROM auth_sessions WHERE expires_at<now()-interval '1 day'");
        db.update("DELETE FROM email_challenges WHERE expires_at<now()");
        db.update("DELETE FROM auth_rate_limits WHERE expires_at<now()");
    }
}
