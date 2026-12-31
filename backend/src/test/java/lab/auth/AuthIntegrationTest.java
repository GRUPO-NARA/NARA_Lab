package lab.auth;

import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyPairGenerator;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;
import java.util.regex.Pattern;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.test.web.servlet.MockMvc;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Contas, sessões, papéis e aprendizado sobre PostgreSQL real. */
@EnabledIfEnvironmentVariable(named="NARA_AUTH_TEST_DATABASE_URL",matches=".+")
class AuthIntegrationTest extends AccountsIntegrationBase {
    @Test void requiresConfirmationAndStoresOnlyAdaptivePasswordHash() {
        service.register("Bruno"," BRUNO@EXAMPLE.COM ","Senha123!");
        assertThrows(AuthFailure.class,()->service.login("bruno@example.com","Senha123!"));
        var hash=db.queryForObject("SELECT password_hash FROM users",String.class);
        assertNotEquals("Senha123!",hash); assertTrue(passwords.matches("Senha123!",hash));
        service.verify("bruno@example.com",code);
        assertThrows(AuthFailure.class,()->service.verify("bruno@example.com",code));
        var login=signIn("BRUNO@example.com","Senha123!"); var jwt=decoder.decode(login.accessToken());
        assertEquals(login.user().id().toString(),jwt.getSubject()); assertFalse(jwt.hasClaim("email")); assertFalse(jwt.hasClaim("password"));
        assertEquals(List.of("LEARNER"),login.user().roles());
        assertEquals(600,java.time.Duration.between(jwt.getIssuedAt(),jwt.getExpiresAt()).getSeconds());
        assertEquals(AuthService.hash(login.refreshToken()),db.queryForObject("SELECT token_hash FROM refresh_tokens",String.class));
    }
    @Test void validatesIssuerAudienceRequiredClaimsExpiryAndAbsoluteSessionDeadline() {
        var c=registered("claims@example.com"); var original=decoder.decode(c.accessToken());
        for(String invalid:List.of("issuer","audience","expiry","missing-expiry","missing-session")) {
            var claims=JwtClaimsSet.builder().claims(m->m.putAll(original.getClaims()));
            switch(invalid) {
                case "issuer" -> claims.issuer("another-issuer");
                case "audience" -> claims.audience(List.of("another-api"));
                case "expiry" -> claims.issuedAt(Instant.now().minusSeconds(300)).notBefore(Instant.now().minusSeconds(300)).expiresAt(Instant.now().minusSeconds(120));
                case "missing-expiry" -> claims.claims(m->m.remove("exp"));
                case "missing-session" -> claims.claims(m->m.remove("sid"));
            }
            String token=encoder.encode(JwtEncoderParameters.from(JwsHeader.with(org.springframework.security.oauth2.jose.jws.SignatureAlgorithm.RS256).build(),claims.build())).getTokenValue();
            assertThrows(JwtException.class,()->decoder.decode(token));
        }
        db.update("UPDATE auth_sessions SET expires_at=now()-interval '1 second'");
        assertThrows(JwtException.class,()->decoder.decode(c.accessToken()));
        assertThrows(AuthFailure.class,()->service.refresh(c.refreshToken()));
    }
    @Test void refreshIsSingleUseAndReuseRevocationPersistsAfterError() {
        var first=registered("refresh@example.com"); var second=service.refresh(first.refreshToken());
        assertNotEquals(first.refreshToken(),second.refreshToken()); decoder.decode(second.accessToken());
        assertThrows(AuthFailure.class,()->service.refresh(first.refreshToken()));
        assertThrows(JwtException.class,()->decoder.decode(second.accessToken()));
        assertThrows(AuthFailure.class,()->service.refresh(second.refreshToken()));
    }
    @Test void simultaneousRefreshCannotIssueTwoValidSuccessors() throws Exception {
        var first=registered("concurrent@example.com"); var gate=new CountDownLatch(1);
        try(var executor=Executors.newFixedThreadPool(2)) {
            Callable<Boolean> task=()->{ gate.await(); try {service.refresh(first.refreshToken());return true;} catch(AuthFailure e){return false;} };
            var a=executor.submit(task); var b=executor.submit(task); gate.countDown();
            assertNotEquals(a.get(10,TimeUnit.SECONDS),b.get(10,TimeUnit.SECONDS));
        }
        assertThrows(JwtException.class,()->decoder.decode(first.accessToken()));
    }
    @Test void logoutAndLogoutAllRevokeImmediatelyWithoutAffectingOtherAccounts() {
        var a=registered("a@example.com"); var b=signIn("a@example.com","Senha123!"); var other=registered("other@example.com");
        service.logout(a.user().id(),UUID.fromString(decoder.decode(a.accessToken()).getClaimAsString("sid")));
        assertThrows(JwtException.class,()->decoder.decode(a.accessToken())); decoder.decode(b.accessToken());
        service.logoutAll(b.user().id()); assertThrows(JwtException.class,()->decoder.decode(b.accessToken())); decoder.decode(other.accessToken());
    }
    @Test void recoveryAndPasswordChangeRevokeSessionsAndConsumeCodes() {
        var a=registered("reset@example.com"); service.forgot("reset@example.com"); String reset=code;
        service.resetPassword("reset@example.com",reset,"OutraSenha123!");
        assertThrows(JwtException.class,()->decoder.decode(a.accessToken()));
        assertThrows(AuthFailure.class,()->service.resetPassword("reset@example.com",reset,"OutraSenha123!"));
        assertThrows(AuthFailure.class,()->service.login("reset@example.com","Senha123!"));
        var b=signIn("reset@example.com","OutraSenha123!");
        // 403 e não 401: o BFF interpreta 401 como sessão inválida e desconectaria quem apenas errou a senha atual.
        var wrong=assertThrows(AuthFailure.class,()->service.changePassword(b.user().id(),"errada","NovaSenha456!"));
        assertEquals(403,wrong.status); assertEquals("INVALID_PASSWORD",wrong.code);
        decoder.decode(b.accessToken()); service.changePassword(b.user().id(),"OutraSenha123!","NovaSenha456!");
        assertThrows(JwtException.class,()->decoder.decode(b.accessToken())); service.login("reset@example.com","NovaSenha456!");
    }
    @Test void codesExpireHaveFiveAttemptsAndResendInvalidatesPreviousCode() {
        service.register("Teste","code@example.com","Senha123!"); String original=code;
        for(int i=0;i<5;i++) assertThrows(AuthFailure.class,()->service.verify("code@example.com","not-a-code"));
        assertThrows(AuthFailure.class,()->service.verify("code@example.com",original));
        assertEquals(5,db.queryForObject("SELECT attempts FROM email_challenges",Integer.class));
        service.resend("code@example.com"); String newCode=code;
        db.update("UPDATE email_challenges SET expires_at=now()-interval '1 second'");
        assertThrows(AuthFailure.class,()->service.verify("code@example.com",newCode));
    }
    @Test void invalidPasswordsAndLoginRateLimitsAreEnforced() {
        for(String weak:List.of("abc","semnumero!","SemSimbolo123","12345678!")) assertThrows(AuthFailure.class,()->service.register("Teste","weak@example.com",weak));
        for(int i=0;i<10;i++) assertEquals(401,assertThrows(AuthFailure.class,()->service.login("absent@example.com","Senha123!")).status);
        assertEquals(429,assertThrows(AuthFailure.class,()->service.login("absent@example.com","Senha123!")).status);
    }
    @Test void loginBurstDoesNotExhaustTransactionPoolWhileIncrementingLimits() throws Exception {
        try(var executor=Executors.newFixedThreadPool(12)) {
            var gate=new CountDownLatch(1); var tasks=new ArrayList<Future<Integer>>();
            for(int i=0;i<12;i++) {
                String email="burst"+i+"@example.com";
                tasks.add(executor.submit(()->{ gate.await(); try {service.login(email,"Senha123!");return 200;} catch(AuthFailure e){return e.status;} }));
            }
            gate.countDown(); for(var result:tasks) assertEquals(401,result.get(20,TimeUnit.SECONDS));
        }
    }
    @Test void allLearningOperationsRequireConfirmedIdentityAndSupportedRole() throws Exception {
        var paths=List.of("/api/simulations","/api/ia/simulations","/api/school/simulations","/api/school/dto/simulations",
            "/api/school/jpa/simulations","/api/school/validation/simulations","/api/school/relationships/simulations",
            "/api/school/transactions/simulations","/api/boot/simulations","/api/security/simulations","/api/http-bridge/simulations","/api/logic/print-input/simulations","/api/logic/operators/simulations","/api/logic/conditionals/simulations","/api/logic/loops/simulations","/api/logic/loops-range/simulations","/api/logic/structures/simulations","/api/logic/structures-list/simulations","/api/logic/functions/simulations","/api/logic/functions-average/simulations","/api/logic/objects/simulations","/api/logic/objects-robot/simulations","/api/git/commit/simulations","/api/git/commit-first/simulations","/api/git/history/simulations","/api/git/history-ignore/simulations","/api/git/remote/simulations","/api/git/branches/simulations","/api/git/branches-merge/simulations","/api/git/pull/simulations","/api/git/pull-open/simulations","/api/git/remote-push/simulations","/api/fastapi/first/simulations","/api/fastapi/params/simulations","/api/fastapi/params-path/simulations","/api/fastapi/params-query/simulations","/api/fastapi/body-send/simulations","/api/fastapi/body-check/simulations","/api/fastapi/body/simulations","/api/fastapi/first-route/simulations");
        for(String path:paths) api.perform(post(path).contentType("application/json").content("{}").header("X-Role","ADMIN"))
            .andExpect(status().isUnauthorized());
        for(String path:List.of("/api/school/relationships/state","/api/school/transactions/state","/api/logic/print-input/state","/api/git/commit/state","/api/git/history/state","/api/git/remote/state","/api/git/branches/state","/api/git/pull/state","/api/fastapi/first/state","/api/fastapi/params/state","/api/fastapi/body/state"))
            api.perform(get(path)).andExpect(status().isUnauthorized());
        api.perform(get("/api/scenarios")).andExpect(status().isOk());
        service.register("Pendente","pending@example.com","Senha123!");
        assertThrows(AuthFailure.class,()->service.login("pending@example.com","Senha123!"));
        var c=registered("learning@example.com");
        api.perform(get("/api/school/relationships/state").header("Authorization","Bearer "+c.accessToken())).andExpect(status().isForbidden());
        api.perform(post("/api/http-bridge/simulations").header("Authorization","Bearer "+c.accessToken()).contentType("application/json")
            .content("{\"studentId\":1,\"failure\":\"none\"}"))
            .andExpect(status().isOk());
        db.update("DELETE FROM user_roles WHERE user_id=?",c.user().id());
        api.perform(get("/api/school/relationships/state").header("Authorization","Bearer "+c.accessToken())).andExpect(status().isForbidden());
        db.update("INSERT INTO user_roles(user_id,role) VALUES (?,'INSTRUCTOR')",c.user().id());
        api.perform(get("/api/school/relationships/state").header("Authorization","Bearer "+c.accessToken())).andExpect(status().isForbidden());
    }
    @Test void adminAccessRequiresRealDatabaseRoleAndChangesApplyWithoutReissuingJwt() throws Exception {
        var c=registered("permissions@example.com");
        api.perform(get("/internal/admin/access")).andExpect(status().isUnauthorized());
        api.perform(get("/internal/admin/access").header("Authorization","Bearer "+c.accessToken()).header("X-Role","ADMIN"))
            .andExpect(status().isForbidden());
        db.update("INSERT INTO user_roles(user_id,role) VALUES (?,'ADMIN')",c.user().id());
        // A promoção vale somente em uma nova sessão, aberta com o segundo fator.
        api.perform(get("/internal/admin/access").header("Authorization","Bearer "+c.accessToken())).andExpect(status().isForbidden());
        c=signInAdmin("permissions@example.com","Senha123!");
        api.perform(get("/internal/admin/access").header("Authorization","Bearer "+c.accessToken()))
            .andExpect(status().isOk()).andExpect(jsonPath("$.dashboardAvailable").value(true));
        api.perform(get("/api/school/transactions/state").header("Authorization","Bearer "+c.accessToken())).andExpect(status().isOk());
        db.update("DELETE FROM user_roles WHERE user_id=? AND role='ADMIN'",c.user().id());
        api.perform(get("/internal/admin/access").header("Authorization","Bearer "+c.accessToken())).andExpect(status().isForbidden());
        service.logoutAll(c.user().id());
        api.perform(get("/api/school/relationships/state").header("Authorization","Bearer "+c.accessToken())).andExpect(status().isUnauthorized());
    }
    @Test void initialAdminProvisioningHashesPasswordAllowsLoginAndNeverOverwritesAccounts() throws Exception {
        var provisioning=new AdminProvisioning(db,passwords,new org.springframework.jdbc.support.JdbcTransactionManager(db.getDataSource()));
        var input=new AuthController.Register("Admin teste","admin-bootstrap@example.com","SenhaAdmin123!");
        assertTrue(provisioning.create(input)); assertFalse(provisioning.create(input));
        var c=signInAdmin(input.email(),input.password()); assertEquals(List.of("ADMIN"),c.user().roles());
        api.perform(get("/internal/admin/access").header("Authorization","Bearer "+c.accessToken())).andExpect(status().isOk());
        api.perform(get("/api/school/relationships/state").header("Authorization","Bearer "+c.accessToken())).andExpect(status().isOk());
        String stored=db.queryForObject("SELECT password_hash FROM users WHERE id=?",String.class,c.user().id());
        assertTrue(stored.startsWith("{pbkdf2-nara-v1}")); assertTrue(passwords.matches(input.password(),stored));
        assertThrows(AuthFailure.class,()->provisioning.create(new AuthController.Register("Outro","other-admin@example.com","SenhaAdmin123!")));
        assertThrows(AuthFailure.class,()->provisioning.create(new AuthController.Register("Alterar",input.email(),"OutraSenha123!")));
        assertEquals(stored,db.queryForObject("SELECT password_hash FROM users WHERE id=?",String.class,c.user().id()));
        var learner=registered("preserve@example.com");
        assertThrows(AuthFailure.class,()->provisioning.create(new AuthController.Register("Alterar","preserve@example.com","Senha123!")));
        assertEquals(List.of("LEARNER"),service.me(learner.user().id(),UUID.fromString(decoder.decode(learner.accessToken()).getClaimAsString("sid"))).roles());
    }
    @Test void adminCliReadsStdinWithoutStartingWebServerOrPrintingCredentials() throws Exception {
        var input=new AuthController.Register("CLI teste","admin-cli@example.com","SenhaCli123!");
        var process=new ProcessBuilder(System.getProperty("java.home")+"/bin/java","-cp",
            System.getProperty("surefire.test.class.path",System.getProperty("java.class.path")),AdminBootstrap.class.getName())
            .redirectErrorStream(true);
        process.environment().put("DATABASE_URL",System.getenv("NARA_AUTH_TEST_DATABASE_URL"));
        process.environment().put("DATABASE_USER","nara_test");
        process.environment().put("DATABASE_PASSWORD","test-only-database-password");
        var child=process.start();
        try {
            try(var stdin=child.getOutputStream()){stdin.write(new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsBytes(input));}
            assertTrue(child.waitFor(20,TimeUnit.SECONDS));
            String output=new String(child.getInputStream().readAllBytes(),java.nio.charset.StandardCharsets.UTF_8);
            assertEquals(0,child.exitValue()); assertTrue(output.contains("Conta administrativa criada."));
            assertFalse(output.contains(input.password())); assertFalse(output.contains("password_hash"));
            assertEquals(List.of("ADMIN"),signInAdmin(input.email(),input.password()).user().roles());
        } finally { if(child.isAlive()) child.destroyForcibly(); }
    }
    private UUID watchedRun(UUID uid,String lesson) {
        var steps=json.createArrayNode().add(json.createObjectNode().put("id","start")).add(json.createObjectNode().put("id","end"));
        var meta=learning.registerRun(uid,lesson,steps,false); UUID run=(UUID)meta.get("runId");
        for(int index=0;index<2;index++) {db.update("UPDATE learning_runs SET next_allowed_at=now()-interval '1 second' WHERE id=?",run);learning.acknowledge(uid,run,index,index==0?"start":"end");}
        return run;
    }
    private List<Integer> answers(String lesson,boolean correct) {
        var c=learningCatalog.currentContaining(lesson);var values=new ArrayList<Integer>();
        for(var q:learningCatalog.findLesson(c,lesson).path("questions"))values.add(correct?q.path("answer").asInt():(q.path("answer").asInt()+1)%q.path("options").size());
        return values;
    }
    @Test void learningSequenceRequiresViewingAndServerGradeAndNeverRegresses() {
        var c=registered("progress@example.com");UUID uid=c.user().id();
        assertThrows(lab.learning.LearningProblem.class,()->learning.lesson(uid,"backend-boot",false));
        assertThrows(lab.learning.LearningProblem.class,()->learning.submit(uid,"backend-api",UUID.randomUUID(),answers("backend-api",true),false));
        var snapshot=learning.lesson(uid,"backend-api",false);String publicQuiz=json.valueToTree(snapshot).toString();
        assertFalse(publicQuiz.contains("\"answer\":"));assertFalse(publicQuiz.contains("explanation"));
        watchedRun(uid,"backend-api");
        var choices=answers("backend-api",true);UUID attempt=UUID.randomUUID();
        var result=learning.submit(uid,"backend-api",attempt,choices,false);assertEquals(true,result.get("passed"));
        assertEquals(result,learning.submit(uid,"backend-api",attempt,choices,false));
        assertEquals(1,db.queryForObject("SELECT count(*) FROM learning_attempts WHERE user_id=?",Integer.class,uid));
        assertThrows(lab.learning.LearningProblem.class,()->learning.submit(uid,"backend-api",attempt,answers("backend-api",false),false));
        var later=learning.submit(uid,"backend-api",UUID.randomUUID(),answers("backend-api",false),false);assertEquals(false,later.get("passed"));
        assertEquals(true,learning.lesson(uid,"backend-api",false).get("completed"));assertEquals(8,learning.lesson(uid,"backend-api",false).get("bestCorrect"));
        assertNotNull(learning.lesson(uid,"backend-boot",false));
        assertThrows(lab.learning.LearningProblem.class,()->learning.lesson(uid,"backend-products",false));
        assertEquals(1,db.queryForObject("SELECT count(*) FROM learning_enrollments WHERE user_id=? AND started_at IS NOT NULL",Integer.class,uid));
    }
    @Test void learningRunsBelongToOwnerAndRejectJumpsAndPrematureReceipts() {
        var a=registered("run-a@example.com");var b=registered("run-b@example.com");
        var steps=json.createArrayNode().add(json.createObjectNode().put("id","a")).add(json.createObjectNode().put("id","b"));
        UUID run=(UUID)learning.registerRun(a.user().id(),"backend-api",steps,false).get("runId");
        assertEquals(404,assertThrows(lab.learning.LearningProblem.class,()->learning.acknowledge(b.user().id(),run,0,"a")).status);
        assertThrows(lab.learning.LearningProblem.class,()->learning.acknowledge(a.user().id(),run,1,"b"));
        db.update("UPDATE learning_runs SET next_allowed_at=now()+interval '10 seconds' WHERE id=?",run);
        assertEquals("STEP_TOO_EARLY",assertThrows(lab.learning.LearningProblem.class,()->learning.acknowledge(a.user().id(),run,0,"a")).code);
        db.update("UPDATE learning_runs SET next_allowed_at=now()-interval '1 second' WHERE id=?",run);
        learning.acknowledge(a.user().id(),run,0,"a");learning.acknowledge(a.user().id(),run,0,"a");
        assertEquals(false,learning.lesson(a.user().id(),"backend-api",false).get("quizUnlocked"));
        learning.acknowledge(a.user().id(),run,1,"b");assertEquals(true,learning.lesson(a.user().id(),"backend-api",false).get("quizUnlocked"));
        assertEquals(false,learning.lesson(b.user().id(),"backend-api",false).get("quizUnlocked"));
    }
    @Test void completeModuleRequiresAllTenLessonsAndHasNoFinalProject() {
        var c=registered("complete@example.com");var course=learningCatalog.currentCourse("backend");assertEquals(10,course.path("lessons").size());
        for(var lesson:course.path("lessons")){String id=lesson.path("id").asText();watchedRun(c.user().id(),id);learning.submit(c.user().id(),id,UUID.randomUUID(),answers(id,true),false);}
        assertEquals("COMPLETED",db.queryForObject("SELECT state FROM learning_enrollments WHERE user_id=?",String.class,c.user().id()));
        var summary=learning.summary(c.user().id(),false);assertNull(summary.get("activeModule"));
        assertEquals(100,json.valueToTree(summary).path("modules").get(0).path("percentage").asInt());
        watchedRun(c.user().id(),"backend-api");assertEquals("COMPLETED",db.queryForObject("SELECT state FROM learning_enrollments WHERE user_id=?",String.class,c.user().id()));
    }
    @Test void administratorExplorationCreatesNoLearningStatistics() {
        var c=registered("preview@example.com");UUID uid=c.user().id();
        assertEquals("preview",learning.registerRun(uid,"backend-security",json.createArrayNode(),true).get("mode"));
        assertEquals(true,learning.submit(uid,"backend-security",UUID.randomUUID(),answers("backend-security",true),true).get("passed"));
        assertTrue(json.valueToTree(learning.summary(uid,true)).path("preview").asBoolean());
        for(String table:List.of("learning_enrollments","learning_progress","learning_runs","learning_attempts"))assertEquals(0,db.queryForObject("SELECT count(*) FROM "+table+" WHERE user_id=?",Integer.class,uid));
    }
    /** Abrir a aula e ver o erro não contam; só a sequência com a resposta, vista até o fim, libera o quiz. */
    @Test void logicLessonNeedsTheAnsweredProgramAndFiveOfSixSyntaxQuestions() throws Exception {
        var c=registered("logic@example.com");UUID uid=c.user().id();String id="logic-print-input",bearer="Bearer "+c.accessToken();
        api.perform(get("/api/logic/print-input/state").header("Authorization",bearer)).andExpect(status().isOk());
        assertEquals(0,db.queryForObject("SELECT count(*) FROM learning_runs WHERE user_id=?",Integer.class,uid));
        var body=json.readTree(api.perform(post("/api/logic/print-input/simulations").header("Authorization",bearer).contentType("application/json").content("{\"name\":\"Bia\"}"))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        assertEquals("tracked",body.path("learning").path("mode").asText());UUID run=UUID.fromString(body.path("learning").path("runId").asText());
        assertFalse(db.queryForObject("SELECT step_ids::text FROM learning_runs WHERE id=?",String.class,run).contains("Bia"));
        for(int i=0;i<4;i++){
            assertEquals(false,learning.lesson(uid,id,false).get("quizUnlocked"));
            db.update("UPDATE learning_runs SET next_allowed_at=now()-interval '1 second' WHERE id=?",run);
            learning.acknowledge(uid,run,i,body.path("steps").get(i).path("id").asText());
        }
        assertEquals(true,learning.lesson(uid,id,false).get("quizUnlocked"));
        var attempt=new ArrayList<>(answers(id,true));assertEquals(6,attempt.size());
        for(int i=0;i<2;i++)attempt.set(i,(attempt.get(i)+1)%4);
        assertEquals(false,learning.submit(uid,id,UUID.randomUUID(),attempt,false).get("passed"));
        attempt.set(1,answers(id,true).get(1));
        assertEquals(true,learning.submit(uid,id,UUID.randomUUID(),attempt,false).get("passed"));
        // A segunda aula abre com a primeira aprovada; só as sete concluem a trilha atual.
        assertEquals("ACTIVE",db.queryForObject("SELECT state FROM learning_enrollments WHERE user_id=? AND module_id='logic'",String.class,uid));
        var second=json.readTree(api.perform(post("/api/logic/variables/simulations").header("Authorization",bearer).contentType("application/json").content("{\"age\":\"21\"}"))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        UUID next=UUID.fromString(second.path("learning").path("runId").asText());assertEquals(8,second.path("steps").size());
        for(int i=0;i<8;i++){
            db.update("UPDATE learning_runs SET next_allowed_at=now()-interval '1 second' WHERE id=?",next);
            learning.acknowledge(uid,next,i,second.path("steps").get(i).path("id").asText());
        }
        learning.submit(uid,"logic-variables",UUID.randomUUID(),answers("logic-variables",true),false);
        assertEquals("ACTIVE",db.queryForObject("SELECT state FROM learning_enrollments WHERE user_id=? AND module_id='logic'",String.class,uid));
        watchedRun(uid,"logic-operators");learning.submit(uid,"logic-operators",UUID.randomUUID(),answers("logic-operators",true),false);
        assertEquals("ACTIVE",db.queryForObject("SELECT state FROM learning_enrollments WHERE user_id=? AND module_id='logic'",String.class,uid));
        watchedRun(uid,"logic-conditionals");learning.submit(uid,"logic-conditionals",UUID.randomUUID(),answers("logic-conditionals",true),false);
        // A parte 1 da aula 5 não cria execução; só a requisição com as duas partes conta.
        Integer runs=db.queryForObject("SELECT count(*) FROM learning_runs WHERE user_id=?",Integer.class,uid);
        api.perform(post("/api/logic/loops-range/simulations").header("Authorization",bearer).contentType("application/json").content("{\"range\":[\"3\"]}")).andExpect(status().isOk()).andExpect(jsonPath("$.learning").doesNotExist());
        assertEquals(runs,db.queryForObject("SELECT count(*) FROM learning_runs WHERE user_id=?",Integer.class,uid));
        api.perform(post("/api/logic/loops/simulations").header("Authorization",bearer).contentType("application/json").content("{\"range\":[\"3\"],\"queue\":\"1\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.learning.runId").isNotEmpty());
        assertEquals(false,learning.lesson(uid,"logic-loops",false).get("quizUnlocked"));
        watchedRun(uid,"logic-loops");learning.submit(uid,"logic-loops",UUID.randomUUID(),answers("logic-loops",true),false);
        watchedRun(uid,"logic-structures");learning.submit(uid,"logic-structures",UUID.randomUUID(),answers("logic-structures",true),false);
        watchedRun(uid,"logic-functions");learning.submit(uid,"logic-functions",UUID.randomUUID(),answers("logic-functions",true),false);
        watchedRun(uid,"logic-objects");learning.submit(uid,"logic-objects",UUID.randomUUID(),answers("logic-objects",true),false);
        assertEquals("COMPLETED",db.queryForObject("SELECT state FROM learning_enrollments WHERE user_id=? AND module_id='logic'",String.class,uid));
        learning.activate(uid,"backend",false,null,false);
        assertEquals("ACTIVE",db.queryForObject("SELECT state FROM learning_enrollments WHERE user_id=? AND module_id='backend'",String.class,uid));
    }
    @Test void secondLogicLessonStaysLockedUntilTheFirstIsPassed() throws Exception {
        var c=registered("logic-locked@example.com");String bearer="Bearer "+c.accessToken();learning.activate(c.user().id(),"logic",false,null,false);
        api.perform(post("/api/logic/variables/simulations").header("Authorization",bearer).contentType("application/json").content("{\"age\":\"21\"}")).andExpect(status().is4xxClientError());
        assertEquals(0,db.queryForObject("SELECT count(*) FROM learning_runs WHERE user_id=?",Integer.class,c.user().id()));
    }
    /** GitHub é a segunda parada do Nivelamento: só abre com todas as aulas atuais de Lógica, e não fecha para quem já começou. */
    @Test void githubOpensOnlyAfterLogicAndStaysOpen() throws Exception {
        var c=registered("github@example.com");UUID uid=c.user().id();String bearer="Bearer "+c.accessToken();String body="{\"target\":\"jogo.py\",\"message\":\"Limita os palpites\"}";
        assertEquals("Lógica de Programação",github(uid).path("requires").asText());assertTrue(github(uid).path("lessons").get(0).path("locked").asBoolean());
        assertEquals("LESSON_LOCKED",assertThrows(lab.learning.LearningProblem.class,()->learning.activate(uid,"github",false,null,false)).code);
        api.perform(get("/api/git/commit/state").header("Authorization",bearer)).andExpect(status().isForbidden());
        api.perform(post("/api/git/commit/simulations").header("Authorization",bearer).contentType("application/json").content(body)).andExpect(status().isForbidden());
        assertEquals(0,db.queryForObject("SELECT count(*) FROM learning_enrollments WHERE user_id=?",Integer.class,uid));
        for(String id:List.of("logic-print-input","logic-variables","logic-operators","logic-conditionals","logic-loops","logic-structures","logic-functions","logic-objects")){watchedRun(uid,id);learning.submit(uid,id,UUID.randomUUID(),answers(id,true),false);}
        assertTrue(github(uid).path("requires").isNull());assertFalse(github(uid).path("lessons").get(0).path("locked").asBoolean());
        api.perform(post("/api/git/commit-first/simulations").header("Authorization",bearer).contentType("application/json").content("{\"target\":\"jogo.py\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.learning").doesNotExist());
        api.perform(post("/api/git/commit/simulations").header("Authorization",bearer).contentType("application/json").content(body)).andExpect(status().isOk()).andExpect(jsonPath("$.learning.runId").isNotEmpty());
        db.update("UPDATE learning_progress SET completed_at=NULL WHERE user_id=? AND lesson_id='logic-objects'",uid);
        learning.requireExecution(uid,"github-commit",false);
        String undo="{\"pattern\":\"senhas.txt\",\"commit\":\"b4ce1d7\"}";
        api.perform(post("/api/git/history/simulations").header("Authorization",bearer).contentType("application/json").content(undo)).andExpect(status().isForbidden());
        for(String id:List.of("github-commit","github-history")){watchedRun(uid,id);learning.submit(uid,id,UUID.randomUUID(),answers(id,true),false);}
        api.perform(post("/api/git/history/simulations").header("Authorization",bearer).contentType("application/json").content(undo)).andExpect(status().isOk()).andExpect(jsonPath("$.learning.runId").isNotEmpty());
        String send="{\"commits\":\"2\",\"command\":\"fetch\"}";
        api.perform(post("/api/git/remote-push/simulations").header("Authorization",bearer).contentType("application/json").content("{\"commits\":\"2\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.learning").doesNotExist());
        api.perform(post("/api/git/remote/simulations").header("Authorization",bearer).contentType("application/json").content(send)).andExpect(status().isOk()).andExpect(jsonPath("$.learning.runId").isNotEmpty());
        assertEquals("ACTIVE",github(uid).path("state").asText());watchedRun(uid,"github-remote");learning.submit(uid,"github-remote",UUID.randomUUID(),answers("github-remote",true),false);
        String join="{\"main\":\"other\",\"line\":\"both\"}";
        api.perform(post("/api/git/branches-merge/simulations").header("Authorization",bearer).contentType("application/json").content("{\"main\":\"other\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.learning").doesNotExist());
        api.perform(post("/api/git/branches/simulations").header("Authorization",bearer).contentType("application/json").content(join)).andExpect(status().isOk()).andExpect(jsonPath("$.learning.runId").isNotEmpty());
        assertEquals("ACTIVE",github(uid).path("state").asText());watchedRun(uid,"github-branches");learning.submit(uid,"github-branches",UUID.randomUUID(),answers("github-branches",true),false);
        String pull="{\"description\":\"closes\",\"fix\":\"same\"}";
        api.perform(post("/api/git/pull-open/simulations").header("Authorization",bearer).contentType("application/json").content("{\"description\":\"closes\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.learning").doesNotExist());
        api.perform(post("/api/git/pull/simulations").header("Authorization",bearer).contentType("application/json").content(pull)).andExpect(status().isOk()).andExpect(jsonPath("$.learning.runId").isNotEmpty());
        // FastAPI só espera as aulas de GitHub; a prática não é exigida.
        assertEquals("GitHub",module(uid,"fastapi").path("requires").asText());api.perform(get("/api/fastapi/first/state").header("Authorization",bearer)).andExpect(status().isForbidden());
        assertEquals("ACTIVE",github(uid).path("state").asText());watchedRun(uid,"github-pull");learning.submit(uid,"github-pull",UUID.randomUUID(),answers("github-pull",true),false);
        assertEquals("COMPLETED",github(uid).path("state").asText());assertEquals("AVAILABLE",github(uid).path("practice").asText());
        String ask="{\"route\":\"/livros\",\"address\":\"/autores\"}";assertTrue(module(uid,"fastapi").path("requires").isNull());
        api.perform(post("/api/fastapi/first-route/simulations").header("Authorization",bearer).contentType("application/json").content("{\"route\":\"/livros\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.learning").doesNotExist());
        api.perform(post("/api/fastapi/first/simulations").header("Authorization",bearer).contentType("application/json").content(ask)).andExpect(status().isOk()).andExpect(jsonPath("$.learning.runId").isNotEmpty());
        assertEquals("ACTIVE",module(uid,"fastapi").path("state").asText());watchedRun(uid,"fastapi-first");learning.submit(uid,"fastapi-first",UUID.randomUUID(),answers("fastapi-first",true),false);
        assertEquals("ACTIVE",module(uid,"fastapi").path("state").asText(),"Ainda falta a aula 2");
        api.perform(post("/api/fastapi/params-query/simulations").header("Authorization",bearer).contentType("application/json").content("{\"book\":2,\"author\":\"Machado\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.learning").doesNotExist());
        api.perform(post("/api/fastapi/params/simulations").header("Authorization",bearer).contentType("application/json").content("{\"book\":2,\"author\":\"Machado\",\"number\":\"dois\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.learning.runId").isNotEmpty());
        watchedRun(uid,"fastapi-params");learning.submit(uid,"fastapi-params",UUID.randomUUID(),answers("fastapi-params",true),false);
        assertEquals("ACTIVE",module(uid,"fastapi").path("state").asText(),"Ainda falta a aula 3");
        api.perform(post("/api/fastapi/body-check/simulations").header("Authorization",bearer).contentType("application/json").content("{\"title\":\"Vidas Secas\",\"problem\":\"ano mil\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.learning").doesNotExist());
        api.perform(post("/api/fastapi/body/simulations").header("Authorization",bearer).contentType("application/json").content("{\"title\":\"Vidas Secas\",\"problem\":\"ano mil\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.learning.runId").isNotEmpty());
        watchedRun(uid,"fastapi-body");learning.submit(uid,"fastapi-body",UUID.randomUUID(),answers("fastapi-body",true),false);
        assertEquals("COMPLETED",module(uid,"fastapi").path("state").asText());
    }
    private com.fasterxml.jackson.databind.JsonNode github(UUID uid){return module(uid,"github");}
    private com.fasterxml.jackson.databind.JsonNode module(UUID uid,String id){
        for(var m:json.valueToTree(learning.summary(uid,false)).path("modules"))if(m.path("id").asText().equals(id))return m;
        throw new AssertionError(id+" ausente do resumo.");
    }
    /** Quem terminou uma versão menor recebe as aulas novas em ordem, e a conquista sobrevive à versão seguinte. */
    @Test void lessonsAddedAfterCompletionOpenInOrderAndStayCompleted() throws Exception {
        var c=registered("grows@example.com");UUID uid=c.user().id();var original=learningCatalog.currentCourse("logic");int base=original.path("version").asInt();
        for(String id:List.of("logic-print-input","logic-variables","logic-operators","logic-conditionals","logic-loops","logic-structures","logic-functions","logic-objects")){watchedRun(uid,id);learning.submit(uid,id,UUID.randomUUID(),answers(id,true),false);}
        var module=(com.fasterxml.jackson.databind.node.ObjectNode)learningCatalog.module("logic");var lessons=((com.fasterxml.jackson.databind.node.ArrayNode)original.path("lessons").deepCopy());
        try {
            for(int extra=1;extra<=2;extra++){
                var lesson=(com.fasterxml.jackson.databind.node.ObjectNode)original.path("lessons").get(0).deepCopy();
                lessons.add(lesson.put("id","logic-extra-"+extra).put("endpoint","/api/logic/extra-"+extra+"/simulations").put("stateEndpoint","/api/logic/extra-"+extra+"/state").put("position",8+extra));
            }
            for(int version=base+1;version<=base+2;version++){
                var next=(com.fasterxml.jackson.databind.node.ObjectNode)original.deepCopy();next.put("version",version);next.set("lessons",lessons.deepCopy());
                db.update("INSERT INTO learning_courses(module_id,version,definition) VALUES ('logic',?,?::jsonb)",version,next.toString());
            }
            module.put("currentVersion",base+1);
            var added=additional(uid);assertEquals("NOT_STARTED",added.get(0).path("state").asText());assertFalse(added.get(0).path("locked").asBoolean());assertTrue(added.get(1).path("locked").asBoolean());
            assertEquals("LESSON_LOCKED",assertThrows(lab.learning.LearningProblem.class,()->learning.requireExecution(uid,"logic-extra-2",false)).code);
            watchedRun(uid,"logic-extra-1");learning.submit(uid,"logic-extra-1",UUID.randomUUID(),answers("logic-extra-1",true),false);
            module.put("currentVersion",base+2);
            added=additional(uid);assertEquals("COMPLETED",added.get(0).path("state").asText());assertFalse(added.get(1).path("locked").asBoolean());
            assertEquals(true,learning.lesson(uid,"logic-extra-1",false).get("completed"));
        } finally {module.put("currentVersion",base);for(String table:List.of("learning_enrollments","learning_attempts","learning_runs","learning_progress","learning_courses"))db.update("DELETE FROM "+table+" WHERE module_id='logic' AND version>?",base);}
    }
    private com.fasterxml.jackson.databind.JsonNode additional(UUID uid){
        for(var m:json.valueToTree(learning.summary(uid,false)).path("modules"))if(m.path("id").asText().equals("logic"))return m.path("additionalLessons");
        throw new AssertionError("Lógica ausente do resumo.");
    }
    /** O sorteio só sugere; a conta guarda a escolha, e a sugestão seguinte evita os já usados. */
    @Test void characterIsSuggestedChosenOncePerAccountAndCanBeChanged() throws Exception {
        db.update("DELETE FROM learning_characters");String path="/api/learning/character";
        var c=registered("character@example.com");UUID uid=c.user().id();String bearer="Bearer "+c.accessToken();
        api.perform(get(path)).andExpect(status().isUnauthorized());
        api.perform(get(path).header("Authorization",bearer)).andExpect(status().isOk()).andExpect(jsonPath("$.character").isEmpty()).andExpect(jsonPath("$.suggestion").isNotEmpty());
        assertEquals(0,db.queryForObject("SELECT count(*) FROM learning_characters",Integer.class));
        for(String invalid:List.of("{}","{\"characterId\":\"\"}","{\"characterId\":\"outro\"}"))
            api.perform(post(path).header("Authorization",bearer).contentType("application/json").content(invalid)).andExpect(status().isBadRequest());
        for(String chosen:List.of("andre","ana-elisa"))
            api.perform(post(path).header("Authorization",bearer).contentType("application/json").content("{\"characterId\":\""+chosen+"\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.character").value(chosen));
        assertEquals("ana-elisa",db.queryForObject("SELECT character_id FROM learning_characters WHERE user_id=?",String.class,uid));
        var other=registered("other-character@example.com").user().id();
        for(int i=0;i<40;i++)assertNotEquals("ana-elisa",characters.state(other,false).get("suggestion"));
        assertEquals("andre",characters.choose(other,"andre",true).get("character"));
        assertEquals(0,db.queryForObject("SELECT count(*) FROM learning_characters WHERE user_id=?",Integer.class,other),"ADMIN não grava");
    }
    @Test void moduleSwitchIsExplicitAtomicAndPreservesVersionedProgress() throws Exception {
        var definition=(com.fasterxml.jackson.databind.node.ObjectNode)learningCatalog.currentCourse("backend").deepCopy();definition.put("moduleId","frontend");
        var lessons=json.createArrayNode();var copy=(com.fasterxml.jackson.databind.node.ObjectNode)definition.path("lessons").get(0).deepCopy();copy.put("id","frontend-first");copy.put("path","/modulos/frontend/first");copy.put("endpoint","/api/frontend/simulations");lessons.add(copy);definition.set("lessons",lessons);
        db.update("INSERT INTO learning_courses(module_id,version,definition) VALUES ('frontend',1,?::jsonb)",definition.toString());
        var original=learningCatalog.modules.stream().filter(m->m.path("id").asText().equals("frontend")).findFirst().orElseThrow();
        learningCatalog.modules.remove(original);var published=json.createObjectNode().put("id","frontend").put("title","Frontend").put("status","tracked").put("currentVersion",1);learningCatalog.modules.add(published);
        try {
            var c=registered("switch@example.com");UUID uid=c.user().id();watchedRun(uid,"backend-api");
            learning.submit(uid,"backend-api",UUID.randomUUID(),answers("backend-api",true),false);
            UUID current=db.queryForObject("SELECT id FROM learning_enrollments WHERE user_id=? AND state='ACTIVE'",UUID.class,uid);
            assertEquals("ACTIVE_MODULE_EXISTS",assertThrows(lab.learning.LearningProblem.class,()->learning.activate(uid,"frontend",false,null,false)).code);
            assertEquals("ACTIVE_MODULE_CHANGED",assertThrows(lab.learning.LearningProblem.class,()->learning.activate(uid,"frontend",true,UUID.randomUUID(),false)).code);
            learning.activate(uid,"frontend",true,current,false);
            assertEquals("PAUSED",db.queryForObject("SELECT state FROM learning_enrollments WHERE user_id=? AND module_id='backend'",String.class,uid));
            assertEquals(true,learning.lesson(uid,"backend-api",false).get("completed"));
            assertThrows(lab.learning.LearningProblem.class,()->learning.lesson(uid,"backend-boot",false));
            UUID front=db.queryForObject("SELECT id FROM learning_enrollments WHERE user_id=? AND state='ACTIVE'",UUID.class,uid);
            learning.activate(uid,"backend",true,front,false);
            assertEquals(true,learning.lesson(uid,"backend-api",false).get("completed"));
            assertEquals(1,db.queryForObject("SELECT count(*) FROM learning_enrollments WHERE user_id=? AND state='ACTIVE'",Integer.class,uid));
            try(var executor=Executors.newFixedThreadPool(2)) {
                var gate=new CountDownLatch(1);
                var switchToFront=executor.submit(()->{gate.await();return learning.activate(uid,"frontend",true,current,false);});
                var staleBackend=executor.submit(()->{gate.await();try{learning.activate(uid,"backend",true,current,false);return "OK";}catch(lab.learning.LearningProblem e){return e.code;}});
                gate.countDown();switchToFront.get(15,TimeUnit.SECONDS);String outcome=staleBackend.get(15,TimeUnit.SECONDS);
                assertTrue(List.of("OK","ACTIVE_MODULE_CHANGED").contains(outcome));
                assertEquals(1,db.queryForObject("SELECT count(*) FROM learning_enrollments WHERE user_id=? AND state='ACTIVE'",Integer.class,uid));
                assertEquals(true,learning.lesson(uid,"backend-api",false).get("completed"));
            }
        } finally {learningCatalog.modules.remove(published);learningCatalog.modules.add(original);db.update("DELETE FROM learning_enrollments WHERE module_id='frontend'");db.update("DELETE FROM learning_courses WHERE module_id='frontend'");}
    }
    @Test void newCurriculumVersionPreservesOldCompletionAndAddsOptionalContent() {
        var c=registered("version@example.com");UUID uid=c.user().id();var original=learningCatalog.currentCourse("backend");
        for(var l:original.path("lessons")){String id=l.path("id").asText();watchedRun(uid,id);learning.submit(uid,id,UUID.randomUUID(),answers(id,true),false);}
        var next=(com.fasterxml.jackson.databind.node.ObjectNode)original.deepCopy();next.put("version",2);
        var extra=(com.fasterxml.jackson.databind.node.ObjectNode)next.path("lessons").get(0).deepCopy();extra.put("id","backend-extra");extra.put("position",11);extra.put("endpoint","/api/extra/simulations");extra.put("path","/modulos/backend/extra");
        ((com.fasterxml.jackson.databind.node.ArrayNode)next.path("lessons")).add(extra);
        db.update("INSERT INTO learning_courses(module_id,version,definition) VALUES ('backend',2,?::jsonb)",next.toString());
        var module=(com.fasterxml.jackson.databind.node.ObjectNode)learningCatalog.modules.getFirst();module.put("currentVersion",2);
        try {
            var summary=json.valueToTree(learning.summary(uid,false)).path("modules").get(0);
            assertEquals(1,summary.path("version").asInt());assertEquals(100,summary.path("percentage").asInt());assertEquals(1,summary.path("additionalLessons").size());
            assertEquals(true,learning.lesson(uid,"backend-extra",false).get("additional"));
            watchedRun(uid,"backend-extra");learning.submit(uid,"backend-extra",UUID.randomUUID(),answers("backend-extra",true),false);
            assertEquals("COMPLETED",db.queryForObject("SELECT state FROM learning_enrollments WHERE user_id=?",String.class,uid));
            var newer=registered("new-version@example.com");learning.activate(newer.user().id(),"backend",false,null,false);
            assertEquals(2,db.queryForObject("SELECT version FROM learning_enrollments WHERE user_id=?",Integer.class,newer.user().id()));
        } finally {module.put("currentVersion",1);for(String table:List.of("learning_enrollments","learning_attempts","learning_runs","learning_progress","learning_courses"))db.update("DELETE FROM "+table+" WHERE module_id='backend' AND version=2");}
    }
    @Test void existingCurriculumSnapshotCannotBeSilentlyOverwritten() {
        var original=learningCatalog.currentCourse("backend");var changed=(com.fasterxml.jackson.databind.node.ObjectNode)original.deepCopy();changed.put("title","Alteração sem nova versão");
        db.update("UPDATE learning_courses SET definition=?::jsonb WHERE module_id='backend' AND version=1",changed.toString());
        try {assertThrows(IllegalStateException.class,()->new lab.learning.LearningCatalog(json,db));}
        finally {db.update("UPDATE learning_courses SET definition=?::jsonb WHERE module_id='backend' AND version=1",original.toString());}
    }
    @Test void internalBoundaryRequiresBffAndBearerAndExposesNoErrorsOrElevatedSignupRole() throws Exception {
        api.perform(get("/v3/api-docs"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.paths['/internal/auth/register'].post.responses['202']").exists())
            .andExpect(jsonPath("$.paths['/api/learning'].get.security[0]['account-jwt']").exists())
            .andExpect(jsonPath("$.paths['/api/learning'].get.responses['200']").exists())
            .andExpect(jsonPath("$.paths['/internal/auth/me'].get.security[0]['bff-internal']").exists())
            .andExpect(jsonPath("$.paths['/internal/auth/me'].get.security[0]['account-jwt']").exists());
        api.perform(get("/internal/auth/me")).andExpect(status().isUnauthorized());
        api.perform(get("/internal/auth/me").header("X-Nara-Bff",INTERNAL)).andExpect(status().isUnauthorized());
        api.perform(post("/internal/auth/register").header("X-Nara-Bff",INTERNAL).contentType("application/json")
            .content("{\"name\":\"Teste\",\"email\":\"api@example.com\",\"password\":\"Senha123!\",\"role\":\"ADMIN\"}"))
            .andExpect(status().isAccepted()).andExpect(header().string("Cache-Control","no-store")).andExpect(jsonPath("$.password").doesNotExist());
        assertEquals(List.of("LEARNER"),db.queryForList("SELECT role FROM user_roles",String.class));
        service.verify("api@example.com",code); var login=signIn("api@example.com","Senha123!");
        api.perform(get("/internal/auth/me").header("X-Nara-Bff",INTERNAL).header("Authorization","Bearer "+login.accessToken())).andExpect(status().isOk()).andExpect(jsonPath("$.email").value("api@example.com"));
        api.perform(post("/internal/auth/login").header("X-Nara-Bff",INTERNAL).contentType("application/json").content("{\"email\":null}"))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.stackTrace").doesNotExist());
    }
}
