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
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.test.web.servlet.MockMvc;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Integração com PostgreSQL real. O script de teste cria e remove uma instância isolada. */
@SpringBootTest(properties="nara.auth.enabled=true")
@AutoConfigureMockMvc
@EnabledIfEnvironmentVariable(named="NARA_AUTH_TEST_DATABASE_URL",matches=".+")
class AuthIntegrationTest {
    static final String INTERNAL="test-only-internal-secret-at-least-32-characters";
    @Autowired AuthService service;
    @Autowired JdbcTemplate db;
    @Autowired PasswordEncoder passwords;
    @Autowired JwtDecoder decoder;
    @Autowired JwtEncoder encoder;
    @Autowired MockMvc api;
    @MockitoBean JavaMailSender mail;
    String code;
    static Path directory;
    @DynamicPropertySource static void config(DynamicPropertyRegistry r) throws Exception {
        directory=Files.createTempDirectory("nara-auth-test-keys-");
        var gen=KeyPairGenerator.getInstance("RSA"); gen.initialize(2048); var keys=gen.generateKeyPair();
        var encoder=Base64.getMimeEncoder(64,new byte[]{'\n'});
        Files.writeString(directory.resolve("private.pem"),"-----BEGIN PRIVATE KEY-----\n"+encoder.encodeToString(keys.getPrivate().getEncoded())+"\n-----END PRIVATE KEY-----\n");
        Files.writeString(directory.resolve("public.pem"),"-----BEGIN PUBLIC KEY-----\n"+encoder.encodeToString(keys.getPublic().getEncoded())+"\n-----END PUBLIC KEY-----\n");
        r.add("JWT_PRIVATE_KEY_FILE",()->directory.resolve("private.pem").toString()); r.add("JWT_PUBLIC_KEY_FILE",()->directory.resolve("public.pem").toString());
        r.add("DATABASE_URL",()->System.getenv("NARA_AUTH_TEST_DATABASE_URL")); r.add("DATABASE_USER",()->"nara_test"); r.add("DATABASE_PASSWORD",()->"test-only-database-password");
        r.add("BFF_INTERNAL_SECRET",()->INTERNAL); r.add("EMAIL_CHALLENGE_SECRET",()->"test-only-email-secret-at-least-32-characters");
        r.add("SMTP_HOST",()->"127.0.0.1"); r.add("MAIL_FROM",()->"tests@nara.local");
    }
    @BeforeEach void clear() {
        db.execute("TRUNCATE users,web_sessions,auth_rate_limits CASCADE");
        doAnswer(inv->{ var message=(SimpleMailMessage)inv.getArgument(0); var matcher=Pattern.compile("[0-9]{6}").matcher(message.getText()); assertTrue(matcher.find()); code=matcher.group(); return null; }).when(mail).send(any(SimpleMailMessage.class));
    }
    @AfterAll static void cleanKeys() throws Exception {
        if(directory!=null) { Files.deleteIfExists(directory.resolve("private.pem")); Files.deleteIfExists(directory.resolve("public.pem")); Files.deleteIfExists(directory); }
    }
    AuthService.Credentials registered(String email) {
        service.register("Pessoa teste",email,"Senha123!"); service.verify(email,code); return service.login(email,"Senha123!");
    }
    @Test void requiresConfirmationAndStoresOnlyAdaptivePasswordHash() {
        service.register("Bruno"," BRUNO@EXAMPLE.COM ","Senha123!");
        assertThrows(AuthFailure.class,()->service.login("bruno@example.com","Senha123!"));
        var hash=db.queryForObject("SELECT password_hash FROM users",String.class);
        assertNotEquals("Senha123!",hash); assertTrue(passwords.matches("Senha123!",hash));
        service.verify("bruno@example.com",code);
        assertThrows(AuthFailure.class,()->service.verify("bruno@example.com",code));
        var login=service.login("BRUNO@example.com","Senha123!"); var jwt=decoder.decode(login.accessToken());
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
        var a=registered("a@example.com"); var b=service.login("a@example.com","Senha123!"); var other=registered("other@example.com");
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
        var b=service.login("reset@example.com","OutraSenha123!");
        assertThrows(AuthFailure.class,()->service.changePassword(b.user().id(),"errada","NovaSenha456!"));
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
            "/api/school/transactions/simulations","/api/boot/simulations","/api/security/simulations","/api/http-bridge/simulations");
        for(String path:paths) api.perform(post(path).contentType("application/json").content("{}").header("X-Role","ADMIN"))
            .andExpect(status().isUnauthorized());
        for(String path:List.of("/api/school/relationships/state","/api/school/transactions/state"))
            api.perform(get(path)).andExpect(status().isUnauthorized());
        api.perform(get("/api/scenarios")).andExpect(status().isOk());
        service.register("Pendente","pending@example.com","Senha123!");
        assertThrows(AuthFailure.class,()->service.login("pending@example.com","Senha123!"));
        var c=registered("learning@example.com");
        api.perform(get("/api/school/relationships/state").header("Authorization","Bearer "+c.accessToken())).andExpect(status().isOk());
        api.perform(post("/api/simulations").header("Authorization","Bearer "+c.accessToken()).contentType("application/json")
            .content("{\"scenario\":\"create-product\",\"inputs\":{\"name\":\"Teste\",\"price\":10},\"failure\":\"none\"}"))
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
        api.perform(get("/internal/admin/access").header("Authorization","Bearer "+c.accessToken()))
            .andExpect(status().isOk()).andExpect(jsonPath("$.dashboardAvailable").value(false));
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
        var c=service.login(input.email(),input.password()); assertEquals(List.of("ADMIN"),c.user().roles());
        api.perform(get("/internal/admin/access").header("Authorization","Bearer "+c.accessToken())).andExpect(status().isOk());
        api.perform(get("/api/school/relationships/state").header("Authorization","Bearer "+c.accessToken())).andExpect(status().isOk());
        String stored=db.queryForObject("SELECT password_hash FROM users WHERE id=?",String.class,c.user().id());
        assertTrue(stored.startsWith("{pbkdf2-nara-v1}")); assertTrue(passwords.matches(input.password(),stored));
        assertThrows(AuthFailure.class,()->provisioning.create(new AuthController.Register("Outro","other-admin@example.com","SenhaAdmin123!")));
        assertThrows(AuthFailure.class,()->provisioning.create(new AuthController.Register("Alterar",input.email(),"OutraSenha123!")));
        assertEquals(stored,db.queryForObject("SELECT password_hash FROM users WHERE id=?",String.class,c.user().id()));
        var learner=registered("preserve@example.com");
        assertThrows(AuthFailure.class,()->provisioning.create(new AuthController.Register("Alterar","preserve@example.com","Senha123!")));
        assertEquals(List.of("LEARNER"),service.me(learner.user().id()).roles());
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
            assertEquals(List.of("ADMIN"),service.login(input.email(),input.password()).user().roles());
        } finally { if(child.isAlive()) child.destroyForcibly(); }
    }
    @Test void internalBoundaryRequiresBffAndBearerAndExposesNoErrorsOrElevatedSignupRole() throws Exception {
        api.perform(get("/v3/api-docs"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.paths['/internal/auth/register'].post.responses['202']").exists())
            .andExpect(jsonPath("$.paths['/internal/auth/me'].get.security[0]['bff-internal']").exists())
            .andExpect(jsonPath("$.paths['/internal/auth/me'].get.security[0]['account-jwt']").exists());
        api.perform(get("/internal/auth/me")).andExpect(status().isUnauthorized());
        api.perform(get("/internal/auth/me").header("X-Nara-Bff",INTERNAL)).andExpect(status().isUnauthorized());
        api.perform(post("/internal/auth/register").header("X-Nara-Bff",INTERNAL).contentType("application/json")
            .content("{\"name\":\"Teste\",\"email\":\"api@example.com\",\"password\":\"Senha123!\",\"role\":\"ADMIN\"}"))
            .andExpect(status().isAccepted()).andExpect(header().string("Cache-Control","no-store")).andExpect(jsonPath("$.password").doesNotExist());
        assertEquals(List.of("LEARNER"),db.queryForList("SELECT role FROM user_roles",String.class));
        service.verify("api@example.com",code); var login=service.login("api@example.com","Senha123!");
        api.perform(get("/internal/auth/me").header("X-Nara-Bff",INTERNAL).header("Authorization","Bearer "+login.accessToken())).andExpect(status().isOk()).andExpect(jsonPath("$.email").value("api@example.com"));
        api.perform(post("/internal/auth/login").header("X-Nara-Bff",INTERNAL).contentType("application/json").content("{\"email\":null}"))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.stackTrace").doesNotExist());
    }
}
