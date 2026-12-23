package lab.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Clock;
import java.time.Instant;
import java.time.Duration;
import java.util.*;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import io.swagger.v3.oas.annotations.media.Schema;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Contas reais e ciclo de vida das credenciais, independentes dos dados das aulas.
 * Bloqueios no usuário serializam login, recuperação e renovação. Erros controlados
 * preservam tentativas e revogações; falhas inesperadas continuam revertendo a transação.
 */
@Service
@ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
@Transactional(noRollbackFor=AuthFailure.class)
public class AuthService {
    public record PublicUser(UUID id,String name,String email,List<String> roles) {}
    /** Senha correta de administrador não abre sessão: devolve um pedido temporário que exige o código. */
    @Schema(oneOf={Credentials.class,AdminChallenge.class})
    public sealed interface LoginResult permits Credentials,AdminChallenge {}
    public record AdminChallenge(boolean mfaRequired,String ticket,Instant expiresAt) implements LoginResult {
        @Override public String toString() { return "AdminChallenge[REDACTED]"; }
    }
    public record Credentials(String accessToken,String refreshToken,Instant accessExpiresAt,Instant expiresAt,PublicUser user) implements LoginResult {
        @Override public String toString() { return "Credentials[REDACTED]"; }
    }
    private record Account(UUID id,String name,String email,String passwordHash,boolean verified,boolean suspended) {}
    private final JdbcTemplate db;
    private final PasswordEncoder passwords;
    private final JwtEncoder jwt;
    private final AuthSettings settings;
    private final AccountMail mail;
    private final AuthRateLimiter limits;
    private final Clock clock;
    private final SecureRandom random=new SecureRandom();
    private final String dummyHash;
    public AuthService(JdbcTemplate db,PasswordEncoder passwords,JwtEncoder jwt,AuthSettings settings,
                       AccountMail mail,AuthRateLimiter limits,Clock clock) {
        this.db=db; this.passwords=passwords; this.jwt=jwt; this.settings=settings; this.mail=mail; this.limits=limits; this.clock=clock;
        dummyHash=passwords.encode(UUID.randomUUID().toString());
    }
    private Account map(ResultSet r,int index) throws SQLException {
        return new Account(r.getObject("id",UUID.class),r.getString("name"),r.getString("email"),r.getString("password_hash"),r.getBoolean("email_verified"),r.getTimestamp("suspended_at")!=null);
    }
    private Account account(String email) {
        return db.query("SELECT * FROM users WHERE email=? FOR UPDATE",this::map,normalize(email)).stream().findFirst().orElse(null);
    }
    private Account account(UUID id) {
        return db.query("SELECT * FROM users WHERE id=? FOR UPDATE",this::map,id).stream().findFirst().orElseThrow(AuthFailure::denied);
    }
    private void limit(String action,String email,int perAccount) {
        limits.check(action,"global",500); limits.check(action,normalize(email),perAccount);
    }
    public static String normalize(String email) { return email.strip().toLowerCase(Locale.ROOT); }
    /** Regra solicitada: 8 a 128 caracteres, letras, números e pelo menos um símbolo. */
    static void validatePassword(String value) {
        if(value==null || value.length()<8 || value.length()>128 || !value.codePoints().anyMatch(Character::isLetter)
            || !value.codePoints().anyMatch(Character::isDigit) || !value.codePoints().anyMatch(c->!Character.isLetterOrDigit(c)&&!Character.isWhitespace(c)))
            throw new AuthFailure(400,"WEAK_PASSWORD","Use de 8 a 128 caracteres, com letras, números e símbolo.");
    }
    public void register(String name,String email,String password) {
        validatePassword(password); limit("register",email,4);
        var existing=account(email);
        if(existing!=null) return; // Cadastro repetido não altera senha nem informa a existência da conta.
        UUID id=UUID.randomUUID();
        db.update("INSERT INTO users(id,name,email,password_hash) VALUES (?,?,?,?) ON CONFLICT(email) DO NOTHING",id,name.strip(),normalize(email),passwords.encode(password));
        if(!Boolean.TRUE.equals(db.queryForObject("SELECT EXISTS(SELECT 1 FROM users WHERE id=?)",Boolean.class,id))) return;
        db.update("INSERT INTO user_roles(user_id,role) VALUES (?,'LEARNER')",id);
        sendChallenge(account(id),AccountMail.Kind.VERIFY,null);
    }
    public void resend(String email) {
        limit("resend",email,3); var user=account(email);
        if(user!=null && !user.verified()) sendChallenge(user,AccountMail.Kind.VERIFY,null);
    }
    public void verify(String email,String code) {
        limit("verify",email,10); var user=account(email);
        if(user==null || !consumeChallenge(user,"VERIFY",code)) throw invalidCode();
        db.update("UPDATE users SET email_verified=true WHERE id=?",user.id());
    }
    public void forgot(String email) {
        limit("forgot",email,3); var user=account(email);
        if(user!=null && user.verified()) sendChallenge(user,AccountMail.Kind.RESET,null);
    }
    public void resetPassword(String email,String code,String password) {
        validatePassword(password); limit("reset",email,10); var user=account(email);
        if(user==null || !consumeChallenge(user,"RESET",code)) throw invalidCode();
        replacePassword(user,password);
    }
    public void changePassword(UUID uid,String current,String replacement) {
        validatePassword(replacement); var user=account(uid); limit("change",user.email(),5);
        // 403: a sessão continua válida; 401 faria o BFF desconectar quem apenas digitou errado.
        if(!passwords.matches(current,user.passwordHash())) throw new AuthFailure(403,"INVALID_PASSWORD","Senha atual incorreta. Nenhuma alteração foi feita.");
        replacePassword(user,replacement);
    }
    private void replacePassword(Account user,String password) {
        db.update("UPDATE users SET password_hash=? WHERE id=?",passwords.encode(password),user.id());
        db.update("DELETE FROM email_challenges WHERE user_id=?",user.id());
        revokeAll(user.id());
    }
    /** Não distingue conta ausente, senha incorreta ou cadastro ainda não confirmado. A suspensão só é informada a quem acertou a senha. */
    public LoginResult login(String email,String password) {
        limit("login",email,10); var user=account(email);
        boolean matches=passwords.matches(password,user==null ? dummyHash : user.passwordHash());
        if(user==null || !matches || !user.verified()) throw AuthFailure.denied();
        requireNotSuspended(user);
        if(!isAdmin(user.id())) return openSession(user,false);
        String ticket=opaque(); sendAdminCode(user,ticket);
        return new AdminChallenge(true,ticket,clock.instant().plus(Duration.ofMinutes(10)));
    }
    /** O código só vale junto do ticket emitido depois da senha; a sessão nasce marcada com o segundo fator. */
    public Credentials verifyAdminLogin(String ticket,String code) {
        var user=ticketOwner(ticket); limit("admin-verify",user.email(),10);
        if(!consumeChallenge(user,"ADMIN_LOGIN",code)) { audit(user,"CODE_REJECTED"); throw invalidCode(); }
        if(!user.verified() || !isAdmin(user.id())) throw AuthFailure.denied();
        requireNotSuspended(user); audit(user,"LOGIN_SUCCEEDED");
        return openSession(user,true);
    }
    /** Mantém o pedido e substitui o código anterior, inclusive a contagem de tentativas. */
    public void resendAdminCode(String ticket) { sendAdminCode(ticketOwner(ticket),ticket); }
    private void sendAdminCode(Account user,String ticket) {
        limit("admin-code",user.email(),5); sendChallenge(user,AccountMail.Kind.ADMIN_LOGIN,hash(ticket)); audit(user,"CODE_SENT");
    }
    /** Bloqueia a conta antes de reler o ticket: outro login pode tê-lo substituído nesse intervalo. */
    private Account ticketOwner(String ticket) {
        String owner="SELECT user_id FROM email_challenges WHERE purpose='ADMIN_LOGIN' AND ticket_hash=? AND expires_at>now()";
        var found=db.queryForList(owner,UUID.class,hash(ticket)); if(found.isEmpty()) throw invalidCode();
        var user=account(found.getFirst());
        if(db.queryForList(owner,UUID.class,hash(ticket)).isEmpty()) throw invalidCode();
        return user;
    }
    private static void requireNotSuspended(Account user) {
        if(user.suspended()) throw new AuthFailure(403,"ACCOUNT_SUSPENDED","Sua conta está suspensa. Fale com a equipe responsável pelo NARA Lab.");
    }
    private boolean isAdmin(UUID id) { return Boolean.TRUE.equals(db.queryForObject("SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=? AND role='ADMIN')",Boolean.class,id)); }
    private void audit(Account user,String event) { db.update("INSERT INTO admin_auth_events(user_id,event) VALUES (?,?)",user.id(),event); }
    private Credentials openSession(Account user,boolean mfa) {
        UUID session=UUID.randomUUID(); Instant expires=clock.instant().plus(Duration.ofDays(7));
        db.update("INSERT INTO auth_sessions(id,user_id,expires_at,mfa_verified) VALUES (?,?,?,?)",session,user.id(),ts(expires),mfa);
        return issue(user,session,expires);
    }
    private String opaque() { byte[] bytes=new byte[32]; random.nextBytes(bytes); return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes); }
    /** Rotação de uso único. Reutilizar um token antigo revoga toda a sessão correspondente. */
    public Credentials refresh(String token) {
        String digest=hash(token);
        var owners=db.query("SELECT s.user_id FROM refresh_tokens r JOIN auth_sessions s ON s.id=r.session_id WHERE r.token_hash=?",(r,i)->r.getObject(1,UUID.class),digest);
        if(owners.isEmpty()) throw AuthFailure.denied();
        var user=account(owners.getFirst());
        limit("refresh",user.email(),60); // Mesma ordem de bloqueio usada no logout/troca de senha.
        var rows=db.queryForList("SELECT r.session_id,r.used_at,r.expires_at,s.expires_at AS session_expires_at,s.revoked_at FROM refresh_tokens r JOIN auth_sessions s ON s.id=r.session_id WHERE r.token_hash=? FOR UPDATE OF r,s",digest);
        var row=rows.getFirst(); UUID sid=(UUID)row.get("session_id");
        Instant expiry=((java.sql.Timestamp)row.get("expires_at")).toInstant();
        if(row.get("used_at")!=null) { revoke(sid); throw AuthFailure.denied(); }
        if(row.get("revoked_at")!=null || !expiry.isAfter(clock.instant()) || !((java.sql.Timestamp)row.get("session_expires_at")).toInstant().isAfter(clock.instant()) || !user.verified() || user.suspended()) throw AuthFailure.denied();
        db.update("UPDATE refresh_tokens SET used_at=now() WHERE token_hash=?",digest);
        return issue(user,sid,expiry);
    }
    private Credentials issue(Account user,UUID sid,Instant expires) {
        Instant now=clock.instant(); Instant accessExpiry=now.plusSeconds(600);
        if(accessExpiry.isAfter(expires)) accessExpiry=expires;
        var claims=JwtClaimsSet.builder().issuer(settings.issuer()).audience(List.of(settings.audience()))
            .subject(user.id().toString()).id(UUID.randomUUID().toString()).issuedAt(now).notBefore(now)
            .expiresAt(accessExpiry).claim("sid",sid.toString()).build();
        String access=jwt.encode(JwtEncoderParameters.from(JwsHeader.with(SignatureAlgorithm.RS256).keyId("nara-auth-v1").build(),claims)).getTokenValue();
        String refresh=opaque();
        db.update("INSERT INTO refresh_tokens(token_hash,session_id,expires_at) VALUES (?,?,?)",hash(refresh),sid,ts(expires));
        return new Credentials(access,refresh,accessExpiry,expires,publicUser(user,sid));
    }
    public PublicUser me(UUID id,UUID session) { return publicUser(account(id),session); }
    private PublicUser publicUser(Account a,UUID session) {
        var roles=effectiveRoles(db,a.id(),session);
        return new PublicUser(a.id(),a.name(),a.email(),roles);
    }
    /** Fonte única dos papéis: ADMIN só é efetivo em sessão aberta com segundo fator. */
    static List<String> effectiveRoles(JdbcTemplate db,UUID user,UUID session) {
        return db.queryForList("SELECT role FROM user_roles WHERE user_id=? AND (role<>'ADMIN' OR EXISTS(SELECT 1 FROM auth_sessions WHERE id=? AND user_id=user_roles.user_id AND mfa_verified)) ORDER BY role",String.class,user,session);
    }
    public void logout(UUID uid,UUID sid) { account(uid); revoke(sid); }
    public void logoutAll(UUID uid) { account(uid); revokeAll(uid); }
    private void revoke(UUID sid) { db.update("UPDATE auth_sessions SET revoked_at=COALESCE(revoked_at,now()) WHERE id=?",sid); }
    private void revokeAll(UUID uid) { db.update("UPDATE auth_sessions SET revoked_at=COALESCE(revoked_at,now()) WHERE user_id=?",uid); }
    private void sendChallenge(Account user,AccountMail.Kind kind,String ticketHash) {
        String purpose=kind.name();
        String code=String.format(Locale.ROOT,"%06d",random.nextInt(1000000));
        String verifier=challengeVerifier(user.id(),purpose,code);
        db.update("INSERT INTO email_challenges(user_id,purpose,verifier,ticket_hash,expires_at) VALUES (?,?,?,?,now()+interval '10 minutes') ON CONFLICT(user_id,purpose) DO UPDATE SET verifier=EXCLUDED.verifier,ticket_hash=EXCLUDED.ticket_hash,expires_at=EXCLUDED.expires_at,attempts=0,created_at=now()",user.id(),purpose,verifier,ticketHash);
        mail.send(kind,user.name(),user.email(),code);
    }
    private boolean consumeChallenge(Account user,String purpose,String code) {
        var rows=db.queryForList("SELECT * FROM email_challenges WHERE user_id=? AND purpose=? FOR UPDATE",user.id(),purpose);
        if(rows.isEmpty()) return false;
        var row=rows.getFirst();
        if(((Number)row.get("attempts")).intValue()>=5 || !((java.sql.Timestamp)row.get("expires_at")).toInstant().isAfter(clock.instant())) return false;
        db.update("UPDATE email_challenges SET attempts=attempts+1 WHERE user_id=? AND purpose=?",user.id(),purpose);
        boolean valid=MessageDigest.isEqual(((String)row.get("verifier")).getBytes(StandardCharsets.US_ASCII),challengeVerifier(user.id(),purpose,code).getBytes(StandardCharsets.US_ASCII));
        if(valid) db.update("DELETE FROM email_challenges WHERE user_id=? AND purpose=?",user.id(),purpose);
        return valid;
    }
    private String challengeVerifier(UUID uid,String purpose,String code) {
        try { var mac=Mac.getInstance("HmacSHA256"); mac.init(new SecretKeySpec(settings.challengeSecret().getBytes(StandardCharsets.UTF_8),"HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal((uid+":"+purpose+":"+code).getBytes(StandardCharsets.UTF_8)));
        } catch(java.security.GeneralSecurityException ex) { throw new IllegalStateException("HMAC indisponível",ex); }
    }
    private static AuthFailure invalidCode() { return new AuthFailure(400,"INVALID_CODE","Código inválido, expirado ou com limite de tentativas atingido."); }
    static String hash(String value) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8))); }
        catch(java.security.NoSuchAlgorithmException ex) { throw new IllegalStateException(ex); }
    }
    private static java.sql.Timestamp ts(Instant i) { return java.sql.Timestamp.from(i); }
}
