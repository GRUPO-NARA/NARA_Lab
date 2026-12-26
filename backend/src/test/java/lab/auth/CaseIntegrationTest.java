package lab.auth;

import java.util.*;
import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.test.web.servlet.ResultActions;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Regras do case final pelo contrato HTTP e sobre PostgreSQL real. */
@EnabledIfEnvironmentVariable(named="NARA_AUTH_TEST_DATABASE_URL",matches=".+")
class CaseIntegrationTest extends AccountsIntegrationBase {
    static final String URL="/api/learning/cases/backend";
    @Autowired lab.learning.CaseCatalog cases;
    @Autowired AuthSettings settings;
    UUID user; String token;

    @BeforeEach void graduate() {
        account("case@example.com","LEARNER"); enroll("COMPLETED");
    }
    /** Login e segundo fator têm testes próprios: aqui a sessão é aberta direto, com o mesmo formato de token. */
    private void account(String email,String role) {
        user=UUID.randomUUID(); var session=UUID.randomUUID(); var now=java.time.Instant.now();
        db.update("INSERT INTO users(id,name,email,password_hash,email_verified) VALUES (?,'Pessoa teste',?,'x',true)",user,email);
        db.update("INSERT INTO user_roles(user_id,role) VALUES (?,?)",user,role);
        db.update("INSERT INTO auth_sessions(id,user_id,expires_at,mfa_verified) VALUES (?,?,now()+interval '1 hour',?)",session,user,role.equals("ADMIN"));
        var claims=JwtClaimsSet.builder().issuer(settings.issuer()).audience(List.of(settings.audience())).subject(user.toString()).id(UUID.randomUUID().toString())
            .issuedAt(now).notBefore(now).expiresAt(now.plusSeconds(600)).claim("sid",session.toString()).build();
        token=encoder.encode(JwtEncoderParameters.from(JwsHeader.with(SignatureAlgorithm.RS256).keyId("nara-auth-v1").build(),claims)).getTokenValue();
    }
    private void enroll(String state) {
        db.update("DELETE FROM learning_enrollments WHERE user_id=?",user);
        db.update("INSERT INTO learning_enrollments(id,user_id,module_id,version,state,started_at,completed_at) VALUES (?,?,'backend',1,?,now(),CASE WHEN ?='COMPLETED' THEN now() END)",UUID.randomUUID(),user,state,state);
    }
    private JsonNode body(ResultActions r) throws Exception { return json.readTree(r.andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray()); }
    private ResultActions read() throws Exception { return api.perform(get(URL).header("Authorization","Bearer "+token)); }
    private JsonNode state() throws Exception { return body(read()); }
    private JsonNode start() throws Exception { return body(api.perform(post(URL+"/start").header("Authorization","Bearer "+token).contentType(MediaType.APPLICATION_JSON).content("{}"))); }
    private ResultActions send(UUID request,String challenge,int round,List<Integer> answer) throws Exception {
        return api.perform(post(URL+"/answers").header("Authorization","Bearer "+token).contentType(MediaType.APPLICATION_JSON)
            .content(json.writeValueAsString(Map.of("requestId",request,"challengeId",challenge,"round",round,"answer",answer))));
    }
    /** Traduz o gabarito do arquivo para as posições embaralhadas que o estudante recebeu. */
    private List<Integer> solution(JsonNode shown) {
        JsonNode source=null; for(var s:cases.current("backend").path("stages"))for(var c:s.path("challenges"))if(c.path("id").asText().equals(shown.path("id").asText()))source=c;
        var answer=new ArrayList<Integer>();
        switch(shown.path("type").asText()) {
            case "choice" -> { for(var o:source.path("options"))if(o.path("correct").asBoolean())answer.add(position(shown.path("options"),"code",o.path("code").asText())); }
            case "order" -> { for(var i:source.path("items"))answer.add(position(shown.path("items"),"text",i.path("text").asText())); }
            case "match" -> { for(var p:source.path("pairs"))answer.add(position(shown.path("rights"),null,p.path("right").asText())); }
            default -> answer.add(source.path("answer").asInt());
        }
        return answer;
    }
    private int position(JsonNode list,String field,String value) {
        for(int i=0;i<list.size();i++)if((field==null?list.get(i):list.get(i).path(field)).asText().equals(value))return i;
        return fail("Item ausente: "+value);
    }
    private List<Integer> wrong(JsonNode shown,int variant) {
        var right=solution(shown);
        switch(shown.path("type").asText()) {
            case "choice" -> { return List.of((right.getFirst()+1+variant)%3); }
            case "line" -> { return List.of(variant+1==right.getFirst()?shown.path("lines").size():variant+1); }
            default -> { var copy=new ArrayList<>(right); Collections.swap(copy,0,variant+1); return copy; }
        }
    }
    private JsonNode answer(boolean correct,int variant) throws Exception {
        var s=state(); var c=s.path("challenge");
        return body(send(UUID.randomUUID(),c.path("id").asText(),s.path("round").asInt(),correct?solution(c):wrong(c,variant)));
    }

    @Test void requiresCompletedModuleAndLogin() throws Exception {
        api.perform(get(URL)).andExpect(status().isUnauthorized());
        for(String value:List.of("ACTIVE","PAUSED")) { enroll(value); read().andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("CASE_LOCKED")); }
        send(UUID.randomUUID(),"1.1",1,List.of(0)).andExpect(status().isForbidden());
        enroll("COMPLETED"); assertFalse(state().path("started").asBoolean());
        send(UUID.randomUUID(),"1.1",1,List.of(0)).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("CASE_NOT_STARTED"));
        api.perform(get("/api/learning/cases/outro").header("Authorization","Bearer "+token)).andExpect(status().isNotFound());
    }
    @Test void neverRevealsTheAnswerBeforeSolving() throws Exception {
        start(); var s=state(); assertEquals(3,s.path("chances").asInt()); assertEquals("1.1",s.path("challenge").path("id").asText());
        String text=s.toString();
        for(String secret:List.of("correct","outcome","hint","explanation","early","\"answer\"","pieces","notes","wrong"))assertFalse(text.contains(secret),secret);
        assertFalse(text.contains("O servidor acende"));
        assertEquals(state().path("challenge"),s.path("challenge"),"Recarregar mantém a mesma ordem na rodada");
    }
    @Test void solvesAllStagesAndCompletesWithoutTouchingTheTrail() throws Exception {
        String before=json.writeValueAsString(learning.summary(user,false)); start(); int solved=0; JsonNode last=null;
        while(!state().path("completed").asBoolean()) {
            last=answer(true,0); assertTrue(last.path("correct").asBoolean(),last.toString()); assertFalse(last.path("explanation").asText().isBlank()); solved++; assertTrue(solved<=21);
        }
        assertEquals(21,solved); assertTrue(last.path("stageCompleted").asBoolean()); assertTrue(last.path("caseCompleted").asBoolean());
        var end=last.path("state"); assertEquals(6,end.path("completedStages").asInt()); assertTrue(end.path("challenge").isNull());
        var files=new HashSet<String>(); end.path("files").forEach(f->assertTrue(files.add(f.path("file").asText()),"Arquivo repetido"));
        assertTrue(files.containsAll(Set.of("TurmaController.java","AprovacaoService.java","SegurancaConfig.java")));
        assertEquals(3,end.path("stages").get(0).path("solutions").size());
        assertEquals(before,json.writeValueAsString(learning.summary(user,false)));
    }
    @Test void wrongAnswerShowsConsequenceAndSpendsOneChance() throws Exception {
        start(); var r=answer(false,0);
        assertFalse(r.path("correct").asBoolean()); assertFalse(r.path("outcome").asText().isBlank()); assertFalse(r.path("hint").asText().isBlank());
        assertFalse(r.has("explanation")); assertEquals(2,r.path("state").path("chances").asInt()); assertEquals("1.1",r.path("state").path("challenge").path("id").asText());
        assertEquals(1,r.path("state").path("tested").size());
    }
    @Test void repeatedRequestAndRepeatedAnswerDoNotSpendAnotherChance() throws Exception {
        start(); var s=state(); var c=s.path("challenge"); var bad=wrong(c,0); UUID request=UUID.randomUUID();
        var first=body(send(request,"1.1",1,bad)); assertEquals(first,body(send(request,"1.1",1,bad)));
        send(request,"1.1",1,wrong(c,1)).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ANSWER_CONFLICT"));
        send(UUID.randomUUID(),"1.1",1,bad).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ALREADY_TESTED"));
        assertEquals(2,state().path("chances").asInt());
    }
    @Test void thirdErrorPausesFifteenMinutesAndRestartsOnlyTheStage() throws Exception {
        start(); for(int i=0;i<3;i++)answer(true,0); // conclui o estágio 1
        answer(true,0); answer(false,0); answer(false,1); answer(true,0);
        var r=answer(false,0); assertTrue(r.path("paused").asBoolean());
        var p=r.path("state"); assertEquals(0,p.path("chances").asInt()); assertTrue(p.path("challenge").isNull()); assertFalse(p.path("review").isEmpty());
        long seconds=p.path("pauseSeconds").asLong(); assertTrue(seconds>880&&seconds<=900,"Pausa: "+seconds);
        send(UUID.randomUUID(),"2.3",1,List.of(0,1,2,3)).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("STAGE_PAUSED"));
        assertEquals("PAUSED",state().path("stages").get(1).path("state").asText());
        db.update("UPDATE case_stages SET paused_until=now()-interval '1 second' WHERE user_id=? AND paused_until IS NOT NULL",user);
        var back=state(); assertEquals(3,back.path("chances").asInt()); assertEquals(2,back.path("round").asInt()); assertEquals("2.1",back.path("challenge").path("id").asText());
        assertEquals("COMPLETED",back.path("stages").get(0).path("state").asText()); assertEquals(0,back.path("tested").size());
        send(UUID.randomUUID(),"2.1",1,List.of(0)).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ROUND_CHANGED"));
    }
    @Test void chancesReturnToThreeOnTheNextStage() throws Exception {
        start(); answer(false,0); for(int i=0;i<3;i++)answer(true,0); assertEquals(3,state().path("chances").asInt()); assertEquals("organizar-as-turmas",state().path("currentStage").asText());
    }
    @Test void rejectsJumpsAndMalformedAnswers() throws Exception {
        start(); send(UUID.randomUUID(),"4.1",1,List.of(0)).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("CHALLENGE_NOT_CURRENT"));
        for(var bad:List.of(List.<Integer>of(),List.of(9),List.of(-1),List.of(0,1)))send(UUID.randomUUID(),"1.1",1,bad).andExpect(status().isBadRequest());
        answer(true,0); answer(true,0); send(UUID.randomUUID(),"1.3",1,List.of(0,0,1,2,3)).andExpect(status().isBadRequest());
        assertEquals(3,state().path("chances").asInt());
    }
    @Test void simultaneousWrongAnswersNeverGoBelowZero() throws Exception {
        start(); var c=state().path("challenge"); var a=wrong(c,0); var b=wrong(c,1);
        try(var pool=java.util.concurrent.Executors.newFixedThreadPool(4)) {
            var jobs=new ArrayList<java.util.concurrent.Future<Integer>>();
            for(int i=0;i<4;i++){var x=i%2==0?a:b;jobs.add(pool.submit(()->send(UUID.randomUUID(),"1.1",1,x).andReturn().getResponse().getStatus()));}
            int accepted=0; for(var j:jobs)if(j.get()==200)accepted++; assertEquals(2,accepted);
        }
        assertEquals(1,state().path("chances").asInt());
    }
    @Test void progressBelongsToTheAccount() throws Exception {
        start(); answer(true,0); String mine=token;
        account("other-case@example.com","LEARNER"); enroll("COMPLETED"); assertFalse(state().path("started").asBoolean());
        token=mine; assertEquals("1.2",state().path("challenge").path("id").asText());
    }
    @Test void administratorExploresEverythingWithoutProgress() throws Exception {
        account("adm@example.com","ADMIN");
        var s=state(); assertTrue(s.path("preview").asBoolean()); assertEquals(21,s.path("challenges").size()); assertFalse(s.toString().contains("\"correct\""));
        var c=s.path("challenges").get(11); for(int i=0;i<2;i++)for(int v=0;v<2;v++)assertFalse(body(send(UUID.randomUUID(),c.path("id").asText(),1,wrong(c,v))).path("correct").asBoolean());
        var good=body(send(UUID.randomUUID(),c.path("id").asText(),1,solution(c))); assertTrue(good.path("correct").asBoolean()); assertFalse(good.path("files").isEmpty());
        assertEquals(0,db.queryForObject("SELECT count(*) FROM case_progress WHERE user_id=?",Integer.class,user)); assertEquals(0,db.queryForObject("SELECT count(*) FROM case_answers WHERE user_id=?",Integer.class,user));
    }
    @Test void everyWrongAnswerHasItsOwnExplanation() {
        int total=0;
        for(var s:cases.current("backend").path("stages"))for(var c:s.path("challenges")) { total++;
            for(var o:c.path("options"))assertFalse(o.path("outcome").asText().isBlank()); for(var p:c.path("pairs"))assertFalse(p.path("wrong").asText().isBlank());
            for(int i=1;i<c.path("items").size();i++)assertFalse(c.path("items").get(i).path("early").asText().isBlank()); }
        assertEquals(21,total); assertEquals(6,cases.current("backend").path("stages").size());
    }
}
