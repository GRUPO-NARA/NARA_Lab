package lab.learning;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.util.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.*;
import static org.junit.jupiter.api.Assertions.*;

/** Regras da entrega contra um GitHub de mentira: o que passa, o que falta e quantas consultas são gastas. */
class GitHubPracticeCheckTest {
    static final String NAME="aluna/jogo", CODE="NARA-7K2P9";
    static FakeGitHub github;
    GitHubPracticeCheck check;

    @BeforeAll static void open() { github=new FakeGitHub(); }
    @AfterAll static void close() { github.close(); }
    @BeforeEach void complete() { github.reset(); github.complete(NAME,77,CODE); check=with(""); }
    private GitHubPracticeCheck with(String token) { return new GitHubPracticeCheck(new GitHubClient(github.url(),token),new ObjectMapper()); }
    private GitHubPracticeCheck.Outcome run() { return check.run(NAME,CODE); }
    private static GitHubPracticeCheck.Result item(GitHubPracticeCheck.Outcome outcome,String id) { return outcome.results().stream().filter(r->r.id().equals(id)).findFirst().orElseThrow(); }
    private static void onlyMissing(GitHubPracticeCheck.Outcome outcome,String... ids) {
        assertFalse(outcome.passed());
        assertEquals(List.of(ids),outcome.results().stream().filter(r->!r.state().equals("ok")).map(GitHubPracticeCheck.Result::id).toList());
    }

    @Test void acceptsACompleteRepositoryWithFiveQueries() {
        var outcome=run(); assertTrue(outcome.passed(),outcome.toString());
        assertEquals(List.of("repository","history","readme","code","gitignore","program","pull","issue"),outcome.results().stream().map(GitHubPracticeCheck.Result::id).toList());
        assertEquals(77L,outcome.repositoryId()); assertEquals("c0",outcome.commit()); assertEquals(5,github.asked.size());
    }
    @Test void stopsAtTheFirstQueryWhenTheRepositoryIsNotReachable() {
        github.on("/repos/"+NAME,404,"{}"); var outcome=run();
        assertEquals("missing",item(outcome,"repository").state()); assertTrue(item(outcome,"repository").message().contains("Public"));
        assertTrue(outcome.results().stream().skip(1).allMatch(r->r.state().equals("pending"))); assertEquals(1,github.asked.size());
    }
    @Test void refusesForksAndRenamedRepositories() {
        github.on("/repos/"+NAME,200,"{\"id\":1,\"full_name\":\"aluna/jogo\",\"private\":false,\"fork\":true}"); assertTrue(item(run(),"repository").message().contains("fork"));
        github.on("/repos/"+NAME,301,"{}"); assertTrue(item(run(),"repository").message().contains("mudou de endereço")); assertEquals(2,github.asked.size());
    }
    @Test void explainsAnEmptyRepository() {
        github.on("/repos/"+NAME+"/commits?per_page=3",409,"{\"message\":\"Git Repository is empty.\"}"); var outcome=run();
        assertEquals("ok",item(outcome,"repository").state()); assertTrue(item(outcome,"history").message().contains("vazio")); assertEquals("pending",item(outcome,"readme").state()); assertEquals(2,github.asked.size());
    }
    @Test void countsCommits() { github.commits(NAME,2); var outcome=run(); onlyMissing(outcome,"history"); assertTrue(item(outcome,"history").message().contains("2 commits")); }
    @Test void needsTheFilesAndDoesNotAskForAMissingReadme() {
        github.files(NAME,"docs/README.md","notas.txt"); onlyMissing(run(),"readme","code","gitignore","program"); assertEquals(4,github.asked.size());
    }
    @Test void findsTheReadmeInAnyCaseAndProgramsInFolders() {
        github.files(NAME,"readme.md",".gitignore","src/jogo.py").on("/repos/"+NAME+"/contents/readme.md?ref=c0",200,"meu codigo nara-7k2p9"); assertTrue(run().passed());
    }
    @Test void needsTheCodeOfThisAccount() { github.readme(NAME,"Código: NARA-AAAAA"); var outcome=run(); onlyMissing(outcome,"code"); assertTrue(item(outcome,"code").message().contains(CODE)); }
    @Test void tellsPullRequestsFromIssues() {
        github.closed(NAME,"{\"number\":2,\"pull_request\":{\"merged_at\":null}}"); var outcome=run(); onlyMissing(outcome,"pull","issue");
        github.closed(NAME,"{\"number\":1}"); onlyMissing(run(),"pull");
        github.closed(NAME,"{\"number\":2,\"pull_request\":{\"merged_at\":\"2026-12-28T12:00:00Z\"}}"); onlyMissing(run(),"issue");
    }
    @Test void waitsForTheHourlyLimitWithoutAskingAgain() {
        long reset=Instant.now().getEpochSecond()+900;
        github.everything=new FakeGitHub.Answer(403,"{}",Map.of("x-ratelimit-remaining","0","x-ratelimit-reset",""+reset));
        assertEquals(Instant.ofEpochSecond(reset),assertThrows(GitHubClient.Unavailable.class,this::run).retryAt);
        github.everything=null; assertEquals(Instant.ofEpochSecond(reset),assertThrows(GitHubClient.Unavailable.class,this::run).retryAt); assertEquals(1,github.asked.size());
    }
    @Test void obeysRetryAfter() {
        github.everything=new FakeGitHub.Answer(429,"{}",Map.of("retry-after","30"));
        var retry=assertThrows(GitHubClient.Unavailable.class,this::run).retryAt; assertTrue(retry.isAfter(Instant.now().plusSeconds(20))&&retry.isBefore(Instant.now().plusSeconds(40)));
    }
    @Test void aBrokenGitHubIsNotAStudentMistake() {
        github.on("/repos/"+NAME+"/issues?state=closed&per_page=50",502,""); assertNull(assertThrows(GitHubClient.Unavailable.class,this::run).retryAt);
        github.on("/repos/"+NAME,200,"<html>"); assertNull(assertThrows(GitHubClient.Unavailable.class,this::run).retryAt);
    }
    @Test void worksWithoutTokenAndSurvivesAnExpiredOne() {
        run(); assertTrue(github.tokens.isEmpty());
        check=with("vencido"); github.refuseToken=1; github.asked.clear(); assertTrue(run().passed()); assertEquals(1,github.tokens.size()); assertEquals(6,github.asked.size());
    }

    @ParameterizedTest @ValueSource(strings={"https://github.com/aluna/jogo","https://github.com/aluna/jogo/","https://github.com/aluna/jogo.git","github.com/aluna/jogo","  http://www.github.com/aluna/jogo  ","https://GitHub.com/aluna/jogo"})
    void readsTheAddress(String link) { assertEquals(NAME,GitHubPracticeCheck.repository(link)); }
    @ParameterizedTest @NullAndEmptySource @ValueSource(strings={"aluna/jogo","https://github.com/aluna","https://github.com/aluna/jogo/tree/main","https://github.com.evil.com/aluna/jogo","https://evil.com/github.com/aluna/jogo","https://github.com@evil.com/aluna/jogo","https://github.com/aluna/..","https://github.com/aluna/jogo?x=1","https://github.com/aluna/jogo#a","https://github.com/alu%6Ea/jogo","git@github.com:aluna/jogo.git","http://127.0.0.1/aluna/jogo","https://github.com/-aluna/jogo","https://github.com/aluna/jo go"})
    void refusesAnythingElse(String link) { assertEquals("INVALID_LINK",assertThrows(LearningProblem.class,()->GitHubPracticeCheck.repository(link)).code); }
}
