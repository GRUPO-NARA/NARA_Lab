package lab.auth;

import java.util.UUID;
import jakarta.validation.Validation;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Provisiona exclusivamente o primeiro administrador, por execução local no servidor.
 * Não é bean web, endpoint HTTP, migração ou rotina automática de inicialização.
 * O operador confirma a identidade; o cadastro público mantém a confirmação por e-mail.
 */
public final class AdminProvisioning {
    private final JdbcTemplate db;
    private final PasswordEncoder passwords;
    private final TransactionTemplate transaction;
    public AdminProvisioning(JdbcTemplate db, PasswordEncoder passwords, PlatformTransactionManager manager) {
        this.db=db; this.passwords=passwords; this.transaction=new TransactionTemplate(manager);
    }
    /**
     * Retorna true ao criar; false ao repetir exatamente uma conta administrativa válida.
     * Nunca promove conta comum existente, altera senha ou substitui outro administrador.
     * O bloqueio transacional PostgreSQL serializa dois provisionamentos simultâneos.
     */
    public boolean create(AuthController.Register input) {
        try(var factory=Validation.buildDefaultValidatorFactory()) {
            if(!factory.getValidator().validate(input).isEmpty())
                throw new AuthFailure(400,"INVALID_INPUT","Confira nome, e-mail e senha do administrador.");
        }
        AuthService.validatePassword(input.password());
        String email=AuthService.normalize(input.email());
        return Boolean.TRUE.equals(transaction.execute(status -> {
            db.execute("SELECT pg_advisory_xact_lock(671102401)");
            var existing=db.queryForList("SELECT id,password_hash,email_verified FROM users WHERE email=? FOR UPDATE",email);
            if(!existing.isEmpty()) {
                var row=existing.getFirst();
                boolean admin=Boolean.TRUE.equals(db.queryForObject("SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=? AND role='ADMIN')",Boolean.class,row.get("id")));
                if(admin && Boolean.TRUE.equals(row.get("email_verified")) && passwords.matches(input.password(),(String)row.get("password_hash"))) return false;
                throw new AuthFailure(409,"ACCOUNT_EXISTS","Esse e-mail já possui conta. Nenhuma senha ou permissão foi alterada.");
            }
            if(Boolean.TRUE.equals(db.queryForObject("SELECT EXISTS(SELECT 1 FROM user_roles WHERE role='ADMIN')",Boolean.class)))
                throw new AuthFailure(409,"ADMIN_EXISTS","Já existe administrador. O provisionamento inicial não cria contas adicionais.");
            UUID id=UUID.randomUUID();
            db.update("INSERT INTO users(id,name,email,password_hash,email_verified) VALUES (?,?,?,?,true)",id,input.name().strip(),email,passwords.encode(input.password()));
            db.update("INSERT INTO user_roles(user_id,role) VALUES (?,'ADMIN')",id);
            return true;
        }));
    }
}
