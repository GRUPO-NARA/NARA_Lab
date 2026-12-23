package lab.auth;

import java.util.*;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.jdbc.support.JdbcTransactionManager;
import org.springframework.mail.MailSendException;
import org.springframework.security.oauth2.jwt.JwtException;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

/** Gestão de contas pelo administrador, pelo contrato HTTP e sobre PostgreSQL real. */
@EnabledIfEnvironmentVariable(named="NARA_AUTH_TEST_DATABASE_URL",matches=".+")
class AdminAccountsIntegrationTest extends AccountsIntegrationBase {
    static final String PASSWORD="SenhaAdmin123!", STUDENT="student@example.com", ACCOUNTS="/internal/admin/accounts";
    String token; UUID admin;

    @BeforeEach void admin() {
        new AdminProvisioning(db,passwords,new JdbcTransactionManager(db.getDataSource())).create(new AuthController.Register("Admin teste","admin@example.com",PASSWORD));
        var session=signInAdmin("admin@example.com",PASSWORD); token=session.accessToken(); admin=session.user().id();
    }
    private JsonNode read(String path,int expected) throws Exception {
        var r=api.perform(get(java.net.URI.create(ACCOUNTS+path)).header("Authorization","Bearer "+token)).andReturn().getResponse();
        assertEquals(expected,r.getStatus(),path); return json.readTree(r.getContentAsByteArray());
    }
    private JsonNode act(UUID id,String action,Map<String,?> body,int expected) throws Exception { return act(token,id,action,body,expected); }
    private JsonNode act(String bearer,UUID id,String action,Map<String,?> body,int expected) throws Exception {
        var r=api.perform(post(ACCOUNTS+"/"+id+"/"+action).header("Authorization","Bearer "+bearer).contentType("application/json").content(json.writeValueAsString(body))).andReturn().getResponse();
        assertEquals(expected,r.getStatus(),action); return json.readTree(r.getContentAsByteArray());
    }
    private static Map<String,String> confirm(String reason) { return Map.of("password",PASSWORD,"reason",reason); }
    private String status(UUID id) throws Exception { return read("/"+id,200).path("account").path("status").asText(); }
    private int actions() { return db.queryForObject("SELECT count(*) FROM admin_actions",Integer.class); }
    private String sid(AuthService.Credentials c) { return decoder.decode(c.accessToken()).getClaimAsString("sid"); }

    @Test void onlyAdminManagesAccounts() throws Exception {
        var c=registered(STUDENT);
        for(String path:List.of("","/"+c.user().id())) {
            assertEquals(401,api.perform(get(ACCOUNTS+path)).andReturn().getResponse().getStatus());
            assertEquals(403,api.perform(get(ACCOUNTS+path).header("Authorization","Bearer "+c.accessToken())).andReturn().getResponse().getStatus());
        }
        act(c.accessToken(),c.user().id(),"suspend",confirm("Motivo"),403); decoder.decode(c.accessToken());
    }
    @Test void suspensionEndsSessionsBlocksLoginAndPreservesProgress() throws Exception {
        var c=registered(STUDENT); UUID id=c.user().id();
        db.update("INSERT INTO learning_enrollments(id,user_id,module_id,version,state,started_at) VALUES (?,?,'backend',1,'ACTIVE',now())",UUID.randomUUID(),id);
        act(id,"suspend",confirm("  Compartilhou a senha  "),200);
        assertEquals("SUSPENDED",status(id));
        assertThrows(JwtException.class,()->decoder.decode(c.accessToken()));
        assertThrows(AuthFailure.class,()->service.refresh(c.refreshToken()));
        assertEquals("ACCOUNT_SUSPENDED",assertThrows(AuthFailure.class,()->service.login(STUDENT,"Senha123!")).code);
        assertEquals("INVALID_CREDENTIALS",assertThrows(AuthFailure.class,()->service.login(STUDENT,"Errada123!")).code);
        assertEquals(1,db.queryForObject("SELECT count(*) FROM learning_enrollments WHERE user_id=?",Integer.class,id));
        var log=read("/"+id,200).path("actions").path(0);
        assertEquals("SUSPENDED",log.path("action").asText()); assertEquals("Compartilhou a senha",log.path("reason").asText()); assertEquals("Admin teste",log.path("admin").asText());
    }
    @Test void suspendedAccountIsRefusedEvenIfASessionRemains() {
        var c=registered(STUDENT); db.update("UPDATE users SET suspended_at=now() WHERE id=?",c.user().id());
        assertThrows(JwtException.class,()->decoder.decode(c.accessToken())); assertThrows(AuthFailure.class,()->service.refresh(c.refreshToken()));
    }
    @Test void passwordRecoveryDoesNotReactivate() throws Exception {
        var c=registered(STUDENT); act(c.user().id(),"suspend",confirm("Motivo"),200);
        service.forgot(STUDENT); service.resetPassword(STUDENT,code,"OutraSenha123!");
        assertEquals("ACCOUNT_SUSPENDED",assertThrows(AuthFailure.class,()->service.login(STUDENT,"OutraSenha123!")).code);
    }
    @Test void reactivationAllowsNewLoginButNotOldSession() throws Exception {
        var c=registered(STUDENT); UUID id=c.user().id(); act(id,"suspend",confirm("Motivo"),200); act(id,"reactivate",confirm("Resolvido"),200);
        assertEquals("ACTIVE",status(id)); decoder.decode(signIn(STUDENT,"Senha123!").accessToken());
        assertThrows(JwtException.class,()->decoder.decode(c.accessToken())); assertEquals(2,actions());
    }
    @Test void sensitiveActionRequiresAdminPasswordAndReason() throws Exception {
        var c=registered(STUDENT); UUID id=c.user().id();
        // 403 e não 401: senha errada na confirmação não encerra a sessão do administrador no BFF.
        assertEquals("INVALID_PASSWORD",act(id,"suspend",Map.of("password","Errada123!","reason","Motivo"),403).path("code").asText());
        act(id,"suspend",Map.of("password",PASSWORD,"reason","   "),400); act(id,"suspend",Map.of("reason","Motivo"),400);
        act(id,"suspend",Map.of("password",PASSWORD,"reason","x".repeat(501)),400);
        decoder.decode(c.accessToken()); decoder.decode(token); assertEquals("ACTIVE",status(id)); assertEquals(0,actions());
    }
    @Test void passwordConfirmationIsRateLimited() throws Exception {
        UUID id=registered(STUDENT).user().id(); int last=0;
        for(int i=0;i<21;i++) last=api.perform(post(ACCOUNTS+"/"+id+"/suspend").header("Authorization","Bearer "+token).contentType("application/json")
            .content("{\"password\":\"Errada123!\",\"reason\":\"Motivo\"}")).andReturn().getResponse().getStatus();
        assertEquals(429,last);
    }
    @Test void administratorsAreProtectedIncludingThemselves() throws Exception {
        UUID other=registered("other@example.com").user().id(); db.update("INSERT INTO user_roles(user_id,role) VALUES (?,'ADMIN')",other);
        for(UUID id:List.of(admin,other)) for(String action:List.of("suspend","reactivate","sessions/end-all"))
            assertEquals("PROTECTED_ACCOUNT",act(id,action,confirm("Motivo"),403).path("code").asText());
        assertTrue(read("/"+admin,200).path("account").path("isProtected").asBoolean()); decoder.decode(token); assertEquals(0,actions());
    }
    @Test void repeatedOrUnknownTargetsAreRejected() throws Exception {
        UUID id=registered(STUDENT).user().id();
        act(id,"reactivate",confirm("Motivo"),409); act(id,"suspend",confirm("Motivo"),200); act(id,"suspend",confirm("Motivo"),409);
        act(UUID.randomUUID(),"suspend",confirm("Motivo"),404); read("/"+UUID.randomUUID(),404); read("/abc",400); assertEquals(1,actions());
    }
    @Test void endsOneOrAllSessionsOfThatAccountOnly() throws Exception {
        var a=registered(STUDENT); var b=signIn(STUDENT,"Senha123!"); var c=signIn(STUDENT,"Senha123!"); var other=registered("other@example.com"); UUID id=a.user().id(); String ended=sid(a);
        assertEquals(3,read("/"+id,200).path("sessions").size());
        act(id,"sessions/"+sid(other)+"/end",Map.of(),404); decoder.decode(other.accessToken());
        act(id,"sessions/"+ended+"/end",Map.of(),200);
        assertThrows(JwtException.class,()->decoder.decode(a.accessToken())); decoder.decode(b.accessToken());
        act(id,"sessions/"+ended+"/end",Map.of(),404);
        act(id,"sessions/end-all",Map.of(),200);
        assertThrows(JwtException.class,()->decoder.decode(b.accessToken())); assertThrows(JwtException.class,()->decoder.decode(c.accessToken())); decoder.decode(other.accessToken());
        assertEquals(0,read("/"+id,200).path("sessions").size()); signIn(STUDENT,"Senha123!");
        assertEquals(List.of("SESSION_ENDED","ALL_SESSIONS_ENDED"),db.queryForList("SELECT action FROM admin_actions ORDER BY id",String.class));
    }
    @Test void failedAuditUndoesTheAction() throws Exception {
        var c=registered(STUDENT); UUID id=c.user().id();
        db.execute("ALTER TABLE admin_actions ADD CONSTRAINT refuse_all CHECK(false) NOT VALID");
        try { act(id,"suspend",confirm("Motivo"),503); } finally { db.execute("ALTER TABLE admin_actions DROP CONSTRAINT refuse_all"); }
        assertEquals("ACTIVE",status(id)); decoder.decode(c.accessToken());
    }
    @Test void noticesHaveNoReasonOrCodeAndFailureKeepsTheAction() throws Exception {
        UUID id=registered(STUDENT).user().id();
        assertEquals("SENT",act(id,"suspend",confirm("Motivo reservado"),200).path("notice").asText());
        assertEquals("NARA Lab: sua conta foi suspensa",subject); assertNull(code);
        for(String body:List.of(text,html)) { assertFalse(body.contains("reservado")); assertFalse(body.contains("código")); assertFalse(body.contains("http")); assertTrue(body.contains("progresso")); assertFalse(body.contains("null")); }
        doThrow(new MailSendException("indisponível")).when(mail).send(any(MimeMessage.class));
        assertEquals("FAILED",act(id,"reactivate",confirm("Resolvido"),200).path("notice").asText()); assertEquals("ACTIVE",status(id));
    }
    @Test void unconfirmedAddressReceivesNoNotice() throws Exception {
        service.register("Pendente","pending@example.com","Senha123!"); int before=sent;
        UUID id=db.queryForObject("SELECT id FROM users WHERE email='pending@example.com'",UUID.class);
        assertEquals("SKIPPED",act(id,"suspend",confirm("Motivo"),200).path("notice").asText()); assertEquals(before,sent);
        act(id,"reactivate",confirm("Motivo"),200); assertEquals("PENDING",status(id));
    }
    @Test void listSearchesFiltersAndPaginatesWithoutCredentials() throws Exception {
        db.update("INSERT INTO users(id,name,email,password_hash,email_verified,suspended_at,created_at) SELECT gen_random_uuid(),'Aluno '||n,'aluno'||n||'@example.com','hash-secreto',n>5,CASE WHEN n>42 THEN now() END,now()-n*interval '1 day' FROM generate_series(1,45) n");
        var first=read("",200); assertEquals(46,first.path("total").asInt()); assertEquals(20,first.path("accounts").size());
        assertEquals("admin@example.com",first.path("accounts").path(0).path("email").asText());
        assertEquals(6,read("?page=3",200).path("accounts").size()); assertEquals(0,read("?page=9",200).path("accounts").size());
        assertEquals(5,read("?status=PENDING",200).path("total").asInt()); assertEquals(3,read("?status=SUSPENDED",200).path("total").asInt()); assertEquals(38,read("?status=ACTIVE",200).path("total").asInt());
        assertEquals(1,read("?search=ALUNO45",200).path("total").asInt()); assertEquals(1,read("?search=aluno%2045",200).path("total").asInt());
        assertEquals(0,read("?search=%25",200).path("total").asInt(),"Curinga é tratado como texto.");
        assertEquals(1,read("?search=aluno44&status=SUSPENDED",200).path("total").asInt());
        read("?status=OUTRA",400); read("?page=0",400); assertFalse(first.toString().contains("hash-secreto"));
    }
}
