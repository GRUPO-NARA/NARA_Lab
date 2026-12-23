package lab.auth;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import com.fasterxml.jackson.databind.JsonNode;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.jdbc.support.JdbcTransactionManager;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Segundo fator por e-mail do administrador e mensagens de conta, pelo contrato HTTP usado pelo BFF. */
@EnabledIfEnvironmentVariable(named="NARA_AUTH_TEST_DATABASE_URL",matches=".+")
class AdminMfaIntegrationTest extends AccountsIntegrationBase {
    static final String EMAIL="admin-mfa@example.com", PASSWORD="SenhaAdmin123!";

    private void provision() {
        new AdminProvisioning(db,passwords,new JdbcTransactionManager(db.getDataSource())).create(new AuthController.Register("Admin teste",EMAIL,PASSWORD));
    }
    private JsonNode call(String action,Map<String,?> body,int expected) throws Exception {
        var response=api.perform(post("/internal/auth/"+action).header("X-Nara-Bff",INTERNAL).contentType("application/json")
            .content(json.writeValueAsString(body))).andReturn().getResponse();
        assertEquals(expected,response.getStatus(),action);
        return json.readTree(response.getContentAsByteArray());
    }
    private JsonNode login(String email,String password) throws Exception { return call("login",Map.of("email",email,"password",password),200); }
    private String ticket() throws Exception { return login(EMAIL,PASSWORD).path("ticket").asText(); }
    private JsonNode verify(String ticket,String value,int expected) throws Exception { return call("verify-admin-login",Map.of("ticket",ticket,"code",value),expected); }
    private String wrong() { return code.equals("000000") ? "111111" : "000000"; }
    private int adminAccess(String token) throws Exception {
        return api.perform(get("/internal/admin/access").header("Authorization","Bearer "+token)).andReturn().getResponse().getStatus();
    }
    private JsonNode me(String token) throws Exception {
        return json.readTree(api.perform(get("/internal/auth/me").header("X-Nara-Bff",INTERNAL).header("Authorization","Bearer "+token))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray());
    }

    @Test void adminPasswordAloneSendsCodeAndCreatesNoSession() throws Exception {
        provision(); var answer=login(EMAIL,PASSWORD);
        assertTrue(answer.path("mfaRequired").asBoolean()); assertTrue(answer.path("ticket").asText().matches("[A-Za-z0-9_-]{43}"));
        assertFalse(answer.has("accessToken")); assertFalse(answer.has("refreshToken"));
        assertEquals(1,sent); assertEquals(0,db.queryForObject("SELECT count(*) FROM auth_sessions",Integer.class));
    }
    @Test void wrongPasswordNeverRevealsOrSendsSecondFactor() throws Exception {
        provision(); assertEquals("INVALID_CREDENTIALS",call("login",Map.of("email",EMAIL,"password","SenhaErrada1!"),401).path("code").asText());
        assertEquals(0,sent);
    }
    @Test void correctCodeOpensAdminSessionThatSurvivesRefresh() throws Exception {
        provision(); String ticket=ticket(); var session=verify(ticket,code,200);
        assertEquals(List.of("ADMIN"),json.convertValue(session.path("user").path("roles"),List.class));
        assertEquals(200,adminAccess(session.path("accessToken").asText()));
        var renewed=call("refresh",Map.of("refreshToken",session.path("refreshToken").asText()),200);
        assertEquals("ADMIN",renewed.path("user").path("roles").path(0).asText()); assertEquals(200,adminAccess(renewed.path("accessToken").asText()));
        verify(ticket,code,400);
    }
    @Test void codeIsBoundToTicketAndLimitedToFiveAttempts() throws Exception {
        provision(); String ticket=ticket(); String valid=code;
        verify("A".repeat(43),valid,400);
        for(int i=0;i<5;i++) verify(ticket,wrong(),400);
        verify(ticket,valid,400);
        assertEquals(0,db.queryForObject("SELECT count(*) FROM auth_sessions",Integer.class));
    }
    @Test void expiredCodeIsRejected() throws Exception {
        provision(); String ticket=ticket(); db.update("UPDATE email_challenges SET expires_at=now()-interval '1 second'");
        verify(ticket,code,400); call("resend-admin-code",Map.of("ticket",ticket),400);
    }
    @Test void resendReplacesPreviousCodeAndIsLimited() throws Exception {
        provision(); String ticket=ticket(); String first=code;
        do { call("resend-admin-code",Map.of("ticket",ticket),202); } while(code.equals(first));
        verify(ticket,first,400); verify(ticket,code,200);
        for(int i=0;i<6;i++) api.perform(post("/internal/auth/login").header("X-Nara-Bff",INTERNAL).contentType("application/json")
            .content(json.writeValueAsString(Map.of("email",EMAIL,"password",PASSWORD))));
        assertEquals("RATE_LIMITED",call("login",Map.of("email",EMAIL,"password",PASSWORD),429).path("code").asText());
        assertTrue(sent<=5,"No máximo cinco códigos administrativos por janela.");
    }
    @Test void passwordResetInvalidatesPendingAdminCode() throws Exception {
        provision(); String ticket=ticket(); String pending=code;
        service.forgot(EMAIL); service.resetPassword(EMAIL,code,"OutraSenha123!");
        verify(ticket,pending,400);
    }
    @Test void studentLoginStaysInOneStep() throws Exception {
        registered("student@example.com"); int before=sent; var answer=login("student@example.com","Senha123!");
        assertTrue(answer.hasNonNull("accessToken")); assertFalse(answer.path("mfaRequired").asBoolean()); assertEquals(before,sent);
    }
    @Test void roleGrantedToSessionWithoutSecondFactorIsNotAdmin() throws Exception {
        var c=registered("promoted@example.com"); db.update("INSERT INTO user_roles(user_id,role) VALUES (?,'ADMIN')",c.user().id());
        assertEquals(403,adminAccess(c.accessToken()));
        assertEquals(List.of("LEARNER"),json.convertValue(me(c.accessToken()).path("roles"),List.class));
    }
    @Test void auditRecordsEventsWithoutCodes() throws Exception {
        provision(); String ticket=ticket(); String valid=code; verify(ticket,wrong(),400); verify(ticket,valid,200);
        assertEquals(List.of("CODE_SENT","CODE_REJECTED","LOGIN_SUCCEEDED"),db.queryForList("SELECT event FROM admin_auth_events ORDER BY id",String.class));
        assertFalse(db.queryForList("SELECT * FROM admin_auth_events").toString().contains(valid));
    }
    @Test void adminMessageIsStructuredAndHidesCodeFromSubject() throws Exception {
        provision(); login(EMAIL,PASSWORD);
        assertEquals("NARA Lab: código de acesso administrativo",subject); assertFalse(subject.contains(code));
        for(String body:List.of(text,html)) {
            assertTrue(body.contains(code)); assertTrue(body.contains("Olá, Admin teste.")); assertTrue(body.contains("10 minutos"));
            assertTrue(body.contains("horário de Brasília")); assertTrue(body.contains("Alguém pode saber sua senha")); assertFalse(body.contains("http"));
        }
    }
    @Test void recoveryMessageExplainsNextStepsAndEscapesName() throws Exception {
        registered("recover@example.com"); db.update("UPDATE users SET name='Ana <b>Lima</b>'"); service.forgot("recover@example.com");
        assertEquals("NARA Lab: redefinição de senha",subject); assertNotNull(html,"E-mail possui versão HTML.");
        for(String body:List.of(text,html)) {
            assertTrue(body.contains(code)); assertTrue(body.contains("nova senha")); assertTrue(body.contains("progresso"));
            assertTrue(body.contains("sua senha continua a mesma")); assertFalse(body.contains("http"));
        }
        assertFalse(html.contains("<b>Lima")); assertTrue(html.contains("&lt;b&gt;Lima"));
    }
    @Test void confirmationMessageNeverRepeatsUnverifiedName() {
        service.register("Ganhe premios em site.example","victim@example.com","Senha123!");
        assertEquals("NARA Lab: confirme seu e-mail",subject); assertNotNull(html,"E-mail possui versão HTML.");
        assertFalse(text.contains("premios")); assertFalse(html.contains("premios"));
    }
    @Test void migrationRevokesOnlyAdminSessionsOpenedWithoutSecondFactor() {
        String schema="mfa_migration"; db.execute("DROP SCHEMA IF EXISTS "+schema+" CASCADE");
        try {
            var base=Flyway.configure().dataSource(db.getDataSource()).schemas(schema);
            base.target("2").load().migrate();
            for(String role:List.of("ADMIN","LEARNER")) {
                UUID id=UUID.randomUUID();
                db.update("INSERT INTO "+schema+".users(id,name,email,password_hash,email_verified) VALUES (?,?,?,'x',true)",id,role,role+"@example.com");
                db.update("INSERT INTO "+schema+".user_roles(user_id,role) VALUES (?,?)",id,role);
                db.update("INSERT INTO "+schema+".auth_sessions(id,user_id,expires_at) VALUES (?,?,now()+interval '1 day')",UUID.randomUUID(),id);
            }
            base.target("latest").load().migrate();
            assertEquals(List.of("ADMIN"),db.queryForList("SELECT u.name FROM "+schema+".auth_sessions s JOIN "+schema+".users u ON u.id=s.user_id WHERE s.revoked_at IS NOT NULL",String.class));
        } finally { db.execute("DROP SCHEMA IF EXISTS "+schema+" CASCADE"); }
    }
}
