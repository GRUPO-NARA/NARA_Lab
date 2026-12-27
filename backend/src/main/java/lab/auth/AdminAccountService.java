package lab.auth;

import java.time.Instant;
import java.util.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Consulta e gestão de contas de estudantes. Cada ação e seu registro de auditoria pertencem à mesma
 * transação. Contas ADMIN nunca são alteradas aqui, o que também impede o administrador de se bloquear.
 */
@Service
@ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
@Transactional
public class AdminAccountService {
    private static final int PAGE=20;
    private static final String STATUS="CASE WHEN u.suspended_at IS NOT NULL THEN 'SUSPENDED' WHEN u.email_verified THEN 'ACTIVE' ELSE 'PENDING' END";
    private static final String ADMIN="EXISTS(SELECT 1 FROM user_roles r WHERE r.user_id=u.id AND r.role='ADMIN')";
    private static final String SUMMARY="SELECT u.id,u.name,u.email,"+STATUS+" AS status,"+ADMIN+" AS admin,u.created_at,u.suspended_at FROM users u";
    private static final RowMapper<Summary> MAP=(r,i)->new Summary(r.getObject("id",UUID.class),r.getString("name"),r.getString("email"),r.getString("status"),
        r.getBoolean("admin"),instant(r.getTimestamp("created_at")),instant(r.getTimestamp("suspended_at")));
    private final JdbcTemplate db; private final PasswordEncoder passwords; private final AuthRateLimiter limits;
    public AdminAccountService(JdbcTemplate db,PasswordEncoder passwords,AuthRateLimiter limits){this.db=db;this.passwords=passwords;this.limits=limits;}

    /** isProtected indica conta administrativa, que esta área apenas exibe. */
    public record Summary(UUID id,String name,String email,String status,boolean isProtected,Instant createdAt,Instant suspendedAt) {}
    public record Page(List<Summary> accounts,int total,int page,int pages) {}
    public record OpenSession(UUID id,Instant startedAt,Instant expiresAt) {}
    public record Action(String action,String admin,String reason,Instant at) {}
    public record Detail(Summary account,List<OpenSession> sessions,List<Action> actions) {}

    @Transactional(readOnly=true)
    public Page list(String search,String status,int page) {
        if(page<1 || page>100000 || (status!=null && !Set.of("PENDING","ACTIVE","SUSPENDED").contains(status))) throw new AuthFailure(400,"INVALID_FILTER","Filtro inválido.");
        String text=search==null || search.isBlank() ? null : search.strip().toLowerCase(Locale.ROOT);
        String filter=" WHERE (?::text IS NULL OR position(? in lower(u.name))>0 OR position(? in u.email)>0) AND (?::text IS NULL OR "+STATUS+"=?)";
        int total=db.queryForObject("SELECT count(*) FROM users u"+filter,Integer.class,text,text,text,status,status);
        var accounts=db.query(SUMMARY+filter+" ORDER BY u.created_at DESC,u.id LIMIT "+PAGE+" OFFSET ?",MAP,text,text,text,status,status,(page-1)*PAGE);
        return new Page(accounts,total,page,Math.max(1,(total+PAGE-1)/PAGE));
    }
    @Transactional(readOnly=true)
    public Detail detail(UUID id) {
        var account=find(id);
        var sessions=db.query("SELECT id,created_at,expires_at FROM auth_sessions WHERE user_id=? AND revoked_at IS NULL AND expires_at>now() ORDER BY created_at DESC",
            (r,i)->new OpenSession(r.getObject("id",UUID.class),instant(r.getTimestamp("created_at")),instant(r.getTimestamp("expires_at"))),id);
        var actions=db.query("SELECT a.action,u.name,a.reason,a.created_at FROM admin_actions a JOIN users u ON u.id=a.admin_id WHERE a.account_id=? ORDER BY a.id DESC LIMIT 50",
            (r,i)->new Action(r.getString(1),r.getString(2),r.getString(3),instant(r.getTimestamp(4))),id);
        return new Detail(account,sessions,actions);
    }
    /** A situação e o encerramento das sessões mudam juntos: o acesso cai na próxima requisição. */
    public Summary suspend(UUID admin,UUID id,String password,String reason) {
        confirmPassword(admin,password); var account=lock(id);
        if(account.suspendedAt()!=null) throw new AuthFailure(409,"ALREADY_SUSPENDED","Esta conta já está suspensa.");
        db.update("UPDATE users SET suspended_at=now() WHERE id=?",id); endOpen(id);
        record(admin,id,"SUSPENDED",reason.strip()); return account;
    }
    public Summary reactivate(UUID admin,UUID id,String password,String reason) {
        confirmPassword(admin,password); var account=lock(id);
        if(account.suspendedAt()==null) throw new AuthFailure(409,"NOT_SUSPENDED","Esta conta não está suspensa.");
        db.update("UPDATE users SET suspended_at=NULL WHERE id=?",id);
        record(admin,id,"REACTIVATED",reason.strip()); return account;
    }
    public void endSession(UUID admin,UUID id,UUID session) {
        lock(id);
        if(db.update("UPDATE auth_sessions SET revoked_at=now() WHERE id=? AND user_id=? AND revoked_at IS NULL AND expires_at>now()",session,id)==0) throw noSession();
        record(admin,id,"SESSION_ENDED",null);
    }
    public void endAllSessions(UUID admin,UUID id) {
        lock(id); if(endOpen(id)==0) throw noSession();
        record(admin,id,"ALL_SESSIONS_ENDED",null);
    }
    @Transactional(readOnly=true)
    public boolean confirmedAddress(UUID id) { return Boolean.TRUE.equals(db.queryForObject("SELECT email_verified FROM users WHERE id=?",Boolean.class,id)); }
    private int endOpen(UUID id) { return db.update("UPDATE auth_sessions SET revoked_at=now() WHERE user_id=? AND revoked_at IS NULL AND expires_at>now()",id); }
    /** 403, e não 401: errar a confirmação não significa que a sessão do administrador seja inválida. */
    private void confirmPassword(UUID admin,String password) {
        limits.check("admin-confirm",admin.toString(),20);
        if(!passwords.matches(password,db.queryForObject("SELECT password_hash FROM users WHERE id=?",String.class,admin)))
            throw new AuthFailure(403,"INVALID_PASSWORD","Senha incorreta. Nenhuma alteração foi feita.");
    }
    /** Mesmo bloqueio usado por login e renovação: uma sessão não nasce no meio da suspensão. */
    private Summary lock(UUID id) {
        db.query("SELECT id FROM users WHERE id=? FOR UPDATE",(org.springframework.jdbc.core.RowCallbackHandler)r->{},id);
        var account=find(id);
        if(account.isProtected()) throw new AuthFailure(403,"PROTECTED_ACCOUNT","Contas administrativas não podem ser alteradas por esta área.");
        return account;
    }
    private Summary find(UUID id) {
        return db.query(SUMMARY+" WHERE u.id=?",MAP,id).stream().findFirst().orElseThrow(()->new AuthFailure(404,"ACCOUNT_NOT_FOUND","Conta não encontrada."));
    }
    private void record(UUID admin,UUID id,String action,String reason) { db.update("INSERT INTO admin_actions(admin_id,account_id,action,reason) VALUES (?,?,?,?)",admin,id,action,reason); }
    private static AuthFailure noSession() { return new AuthFailure(404,"SESSION_NOT_FOUND","Não há sessão aberta para encerrar."); }
    private static Instant instant(java.sql.Timestamp t) { return t==null ? null : t.toInstant(); }
}
