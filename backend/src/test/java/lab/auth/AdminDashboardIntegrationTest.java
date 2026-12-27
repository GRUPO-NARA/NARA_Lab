package lab.auth;

import java.util.List;
import java.util.UUID;
import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Regras dos indicadores administrativos, pelo contrato HTTP e sobre PostgreSQL real. */
@EnabledIfEnvironmentVariable(named="NARA_AUTH_TEST_DATABASE_URL",matches=".+")
class AdminDashboardIntegrationTest extends AccountsIntegrationBase {
    static final String FIRST="2026-03-10T12:00:00Z", SECOND="2026-09-10T12:00:00Z";
    String token;

    @BeforeEach void admin() {
        UUID id=account("admin@example.com",FIRST,true,"ADMIN");
        db.update("UPDATE users SET password_hash=? WHERE id=?",passwords.encode("SenhaAdmin123!"),id);
        token=signInAdmin("admin@example.com","SenhaAdmin123!").accessToken();
    }
    private UUID account(String email,String created,boolean confirmed,String... roles) {
        UUID id=UUID.randomUUID();
        db.update("INSERT INTO users(id,name,email,password_hash,email_verified,created_at) VALUES (?,?,?,'x',?,?::timestamptz)",id,"Pessoa",email,confirmed,created);
        for(String role:roles) db.update("INSERT INTO user_roles(user_id,role) VALUES (?,?)",id,role);
        return id;
    }
    private UUID student(String email,String created) { return account(email,created,true,"LEARNER"); }
    private void enroll(UUID user,String state,boolean started) {
        db.update("INSERT INTO learning_enrollments(id,user_id,module_id,version,state,started_at,completed_at) VALUES (?,?,'backend',1,?,CASE WHEN ? THEN now() END,CASE WHEN ?='COMPLETED' THEN now() END)",
            UUID.randomUUID(),user,state,started,state);
    }
    private void lesson(UUID user,String lesson,boolean viewed,boolean passed) {
        db.update("INSERT INTO learning_progress(user_id,module_id,version,lesson_id,viewed_at,completed_at) VALUES (?,'backend',1,?,CASE WHEN ? THEN now() END,CASE WHEN ? THEN now() END)",user,lesson,viewed,passed);
    }
    private JsonNode dashboard(String query) throws Exception {
        return json.readTree(api.perform(get("/internal/admin/dashboard"+query).header("Authorization","Bearer "+token))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray());
    }
    private static JsonNode module(JsonNode data,String id) {
        for(var m:data.path("modules")) if(m.path("id").asText().equals(id)) return m;
        return fail("Módulo ausente: "+id);
    }
    private static void counts(JsonNode node,Object... pairs) {
        for(int i=0;i<pairs.length;i+=2) assertEquals(pairs[i+1],node.path((String)pairs[i]).asInt(-1),(String)pairs[i]);
    }

    @Test void onlyAdminWithSecondFactorReadsIndicators() throws Exception {
        api.perform(get("/internal/admin/dashboard")).andExpect(status().isUnauthorized());
        var learner=registered("learner@example.com");
        api.perform(get("/internal/admin/dashboard").header("Authorization","Bearer "+learner.accessToken())).andExpect(status().isForbidden());
        db.update("INSERT INTO user_roles(user_id,role) VALUES (?,'ADMIN')",learner.user().id());
        api.perform(get("/internal/admin/dashboard").header("Authorization","Bearer "+learner.accessToken())).andExpect(status().isForbidden());
    }
    @Test void separatesPendingAndExcludesAdminsAndInstructors() throws Exception {
        student("a@example.com",FIRST); account("b@example.com",FIRST,false,"LEARNER"); account("c@example.com",FIRST,true,"INSTRUCTOR");
        UUID both=account("d@example.com",FIRST,true,"LEARNER","ADMIN"); enroll(both,"COMPLETED",true); lesson(both,"backend-api",true,true);
        var data=dashboard("");
        counts(data.path("students"),"registered",2,"confirmed",1,"pending",1,"started",0);
        counts(module(data,"backend"),"started",0,"completed",0); counts(module(data,"backend").path("lessons").path(0),"viewed",0,"passed",0);
    }
    @Test void startRequiresExecutionAndPausedStudentsRemainInProgress() throws Exception {
        enroll(student("chosen@example.com",FIRST),"ACTIVE",false); enroll(student("active@example.com",FIRST),"ACTIVE",true);
        enroll(student("paused@example.com",FIRST),"PAUSED",true); enroll(student("done@example.com",FIRST),"COMPLETED",true);
        var data=dashboard(""); counts(data.path("students"),"registered",4,"started",3);
        counts(module(data,"backend"),"started",3,"inProgress",2,"completed",1,"completionRate",33);
    }
    @Test void rateIsAbsentWhenNobodyStarted() throws Exception {
        assertTrue(module(dashboard(""),"backend").path("completionRate").isNull());
    }
    @Test void lessonsFollowTrailOrderAndRepetitionsCountOnce() throws Exception {
        UUID a=student("a@example.com",FIRST),b=student("b@example.com",FIRST); enroll(a,"ACTIVE",true); enroll(b,"ACTIVE",true);
        lesson(a,"backend-api",true,true); lesson(b,"backend-api",true,false); lesson(a,"backend-boot",false,false);
        for(int i=0;i<3;i++) db.update("INSERT INTO learning_runs(id,user_id,module_id,version,lesson_id,step_ids) VALUES (?,?,'backend',1,'backend-api','[]')",UUID.randomUUID(),a);
        var lessons=module(dashboard(""),"backend").path("lessons"); assertEquals(10,lessons.size());
        assertEquals("backend-api",lessons.path(0).path("id").asText()); counts(lessons.path(0),"position",1,"viewed",2,"passed",1);
        assertEquals("backend-boot",lessons.path(1).path("id").asText()); counts(lessons.path(1),"viewed",0,"passed",0);
    }
    @Test void periodFollowsRegistrationInBrasiliaEvenWhenActivityIsLater() throws Exception {
        UUID first=student("june@example.com","2026-07-01T02:59:59Z"); student("july@example.com","2026-07-01T03:00:00Z"); enroll(first,"COMPLETED",true);
        var one=dashboard("?period=2026-1"); counts(one.path("students"),"registered",1,"started",1); counts(module(one,"backend"),"completed",1);
        assertEquals("2026-1",one.path("period").asText());
        var two=dashboard("?period=2026-2"); counts(two.path("students"),"registered",1,"started",0); counts(module(two,"backend"),"started",0,"completed",0);
        var all=dashboard(""); assertTrue(all.path("period").isNull()); counts(all.path("students"),"registered",2);
        assertEquals(List.of("2026-2","2026-1"),json.convertValue(all.path("periods"),List.class));
        assertEquals(all.path("periods"),one.path("periods"));
    }
    @Test void invalidPeriodIsRejected() throws Exception {
        for(String value:List.of("2026-3","2026","abc","2026-1 OR 1=1"))
            api.perform(get("/internal/admin/dashboard").param("period",value).header("Authorization","Bearer "+token))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_PERIOD"));
    }
    @Test void untrackedModulesHaveNoNumbersAndResponseHasNoPersonalData() throws Exception {
        student("private-person@example.com",SECOND); var data=dashboard("");
        assertEquals("preview",module(data,"ia").path("availability").asText()); assertFalse(module(data,"ia").has("started"));
        assertFalse(data.toString().contains("private-person")); assertFalse(data.toString().contains("Pessoa"));
    }
}
