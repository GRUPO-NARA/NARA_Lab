package lab.auth;

import java.util.*;
import com.fasterxml.jackson.databind.JsonNode;
import lab.learning.FakeGitHub;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.*;
import org.springframework.test.web.servlet.ResultActions;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Prática de GitHub pelo contrato HTTP, sobre PostgreSQL real e um GitHub de mentira. */
@EnabledIfEnvironmentVariable(named="NARA_AUTH_TEST_DATABASE_URL",matches=".+")
class GitHubPracticeIntegrationTest extends AccountsIntegrationBase {
    static final String URL="/api/learning/practices/github", LINK="https://github.com/aluna/jogo";
    static final FakeGitHub github=new FakeGitHub();
    @DynamicPropertySource static void fake(DynamicPropertyRegistry r) { r.add("nara.github.api",github::url); }
    @AfterAll static void close() { github.close(); }
    @Autowired AuthSettings settings;
    UUID user; String token;

    @BeforeEach void graduate() { github.reset(); account("pratica@example.com","LEARNER"); finish(5); }
    /** Sessão aberta direto, com o mesmo formato de token; login e segundo fator têm testes próprios. */
    private void account(String email,String role) {
        user=UUID.randomUUID(); var session=UUID.randomUUID(); var now=java.time.Instant.now();
        db.update("INSERT INTO users(id,name,email,password_hash,email_verified) VALUES (?,'Pessoa teste',?,'x',true)",user,email);
        db.update("INSERT INTO user_roles(user_id,role) VALUES (?,?)",user,role);
        db.update("INSERT INTO auth_sessions(id,user_id,expires_at,mfa_verified) VALUES (?,?,now()+interval '1 hour',?)",session,user,role.equals("ADMIN"));
        var claims=JwtClaimsSet.builder().issuer(settings.issuer()).audience(List.of(settings.audience())).subject(user.toString()).id(UUID.randomUUID().toString())
            .issuedAt(now).notBefore(now).expiresAt(now.plusSeconds(600)).claim("sid",session.toString()).build();
        token=encoder.encode(JwtEncoderParameters.from(JwsHeader.with(SignatureAlgorithm.RS256).keyId("nara-auth-v1").build(),claims)).getTokenValue();
    }
    private void finish(int lessons) {
        var course=learningCatalog.currentCourse("github"); int version=course.path("version").asInt();
        db.update("INSERT INTO learning_enrollments(id,user_id,module_id,version,state,started_at,completed_at) VALUES (?,?,'github',?,?,now(),CASE WHEN ? THEN now() END) ON CONFLICT DO NOTHING",UUID.randomUUID(),user,version,lessons==5?"COMPLETED":"ACTIVE",lessons==5);
        for(int i=0;i<lessons;i++)db.update("INSERT INTO learning_progress(user_id,module_id,version,lesson_id,viewed_at,completed_at,best_correct) VALUES (?,'github',?,?,now(),now(),6)",user,version,course.path("lessons").get(i).path("id").asText());
    }
    private JsonNode body(ResultActions r) throws Exception { return json.readTree(r.andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray()); }
    private ResultActions read() throws Exception { return api.perform(get(URL).header("Authorization","Bearer "+token)); }
    private ResultActions check(String link) throws Exception { return api.perform(post(URL+"/check").header("Authorization","Bearer "+token).contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(Map.of("repository",link)))); }
    private String myCode() throws Exception { return body(read()).path("code").asText(); }
    private void minuteLater() { db.update("UPDATE github_practice SET checked_at=now()-interval '2 minutes' WHERE user_id=?",user); }
    private String onMap() { for(var m:json.valueToTree(learning.summary(user,false)).path("modules"))if(m.path("id").asText().equals("github"))return m.path("practice").asText(); return fail("Sem GitHub no resumo"); }

    @Test void opensOnlyAfterTheFiveLessons() throws Exception {
        api.perform(get(URL)).andExpect(status().isUnauthorized());
        account("quatro@example.com","LEARNER"); finish(4); assertEquals("LOCKED",onMap());
        read().andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("PRACTICE_LOCKED")); check(LINK).andExpect(status().isForbidden()); assertTrue(github.asked.isEmpty());
        api.perform(get("/api/learning/practices/outra").header("Authorization","Bearer "+token)).andExpect(status().isNotFound());
    }
    @Test void showsTheItemsAndAStableCodeBeforeTheFirstCheck() throws Exception {
        var state=body(read()); assertTrue(state.path("code").asText().matches("NARA-[2-9A-HJ-NP-Z]{5}")); assertEquals(state,body(read())); assertEquals("AVAILABLE",onMap());
        assertEquals(8,state.path("items").size()); for(var item:state.path("items")) { assertEquals("pending",item.path("state").asText()); assertTrue(item.path("lesson").path("path").asText().startsWith("/modulos/github/")); }
        assertEquals(0,db.queryForObject("SELECT count(*) FROM github_practice",Integer.class),"Abrir a página não grava nada");
        String first=state.path("code").asText(); account("outra@example.com","LEARNER"); finish(5); assertNotEquals(first,myCode());
    }
    @Test void savesWhatIsMissingAndCompletesAfterTheFix() throws Exception {
        String code=myCode(); github.complete("aluna/jogo",77,code).commits("aluna/jogo",2);
        var state=body(check(LINK)); assertFalse(state.path("completed").asBoolean()); assertEquals("missing",state.path("items").get(1).path("state").asText());
        assertEquals(LINK,state.path("repository").asText()); assertTrue(state.path("waitSeconds").asInt()>50); assertEquals(state.path("items"),body(read()).path("items"));
        int asked=github.asked.size(); check(LINK).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("PRACTICE_WAIT")).andExpect(jsonPath("$.details.waitSeconds").isNumber()); assertEquals(asked,github.asked.size());
        minuteLater(); github.commits("aluna/jogo",3); state=body(check(LINK+".git"));
        assertTrue(state.path("completed").asBoolean()); assertEquals("c0",state.path("commit").asText()); assertEquals("COMPLETED",onMap());
        // Concluída fica concluída: apagar o repositório depois não desfaz, e não há nova consulta.
        github.reset(); minuteLater(); assertTrue(body(check(LINK)).path("completed").asBoolean()); assertTrue(github.asked.isEmpty());
    }
    @Test void oneRepositoryDoesNotCompleteTwoAccounts() throws Exception {
        String first=myCode(); github.complete("aluna/jogo",77,first); assertTrue(body(check(LINK)).path("completed").asBoolean());
        account("colega@example.com","LEARNER"); finish(5); github.readme("aluna/jogo",first+" "+myCode());
        var state=body(check(LINK)); assertFalse(state.path("completed").asBoolean()); assertEquals("missing",state.path("items").get(0).path("state").asText()); assertTrue(state.path("items").get(0).path("message").asText().contains("outra conta"));
    }
    @Test void refusesLinksWithoutSpendingTheAttempt() throws Exception {
        for(String link:List.of("https://evil.com/aluna/jogo","","x".repeat(400)))check(link).andExpect(status().isBadRequest());
        assertTrue(github.asked.isEmpty()); github.complete("aluna/jogo",77,myCode()); assertTrue(body(check(LINK)).path("completed").asBoolean());
    }
    @Test void aBrokenGitHubKeepsTheLinkAndEarlierResults() throws Exception {
        github.complete("aluna/jogo",77,myCode()).commits("aluna/jogo",1); var before=body(check(LINK)).path("items"); minuteLater();
        github.on("/repos/aluna/jogo",502,""); check(LINK).andExpect(status().isServiceUnavailable()).andExpect(jsonPath("$.code").value("GITHUB_UNAVAILABLE"));
        var state=body(read()); assertEquals(LINK,state.path("repository").asText()); assertEquals(before,state.path("items"));
    }
    /** O aviso de limite vale para todas as contas até a hora informada; por isso usa um cliente só deste teste. */
    @Test @DirtiesContext(methodMode=DirtiesContext.MethodMode.AFTER_METHOD) void tellsWhenTheHourlyLimitEnds() throws Exception {
        long reset=java.time.Instant.now().getEpochSecond()+900; github.everything=new FakeGitHub.Answer(403,"{}",Map.of("x-ratelimit-remaining","0","x-ratelimit-reset",""+reset));
        check(LINK).andExpect(status().isServiceUnavailable()).andExpect(jsonPath("$.code").value("GITHUB_LIMIT")).andExpect(jsonPath("$.details.retryAt").value(java.time.Instant.ofEpochSecond(reset).toString()));
        assertEquals(LINK,body(read()).path("repository").asText()); assertEquals(1,github.asked.size());
    }
    @Test void administratorsOnlyPreview() throws Exception {
        account("admin@example.com","ADMIN"); assertTrue(body(read()).path("preview").asBoolean());
        check(LINK).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("PREVIEW_ONLY")); assertTrue(github.asked.isEmpty()); assertEquals(0,db.queryForObject("SELECT count(*) FROM github_practice",Integer.class));
    }
}
