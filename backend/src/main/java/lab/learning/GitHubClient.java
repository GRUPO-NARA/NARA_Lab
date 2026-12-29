package lab.learning;

import java.net.URI;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.util.concurrent.*;
import org.slf4j.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * Leitura da API pública do GitHub. O endereço do servidor vem da configuração, nunca do estudante, e
 * redirecionamentos não são seguidos. O token é opcional: só aumenta o limite de consultas por hora.
 */
@Component
@ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
public class GitHubClient {
    /** O GitHub não respondeu como esperado. retryAt só existe quando ele informa a hora da liberação. */
    public static class Unavailable extends RuntimeException {
        public final Instant retryAt;
        Unavailable(Instant retryAt) { super("GitHub indisponível"); this.retryAt=retryAt; }
    }
    public record Reply(int status,String body) {}

    private static final Logger log=LoggerFactory.getLogger(GitHubClient.class);
    private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).followRedirects(HttpClient.Redirect.NEVER).build();
    private final String api;
    private volatile String token;
    /** Limite atingido: até esta hora, ninguém consulta de novo. */
    private volatile Instant blockedUntil=Instant.EPOCH;

    public GitHubClient(@Value("${nara.github.api}") String api,@Value("${nara.github.token}") String token) { this.api=api; this.token=token.strip(); }

    /** Toda a conferência divide o mesmo prazo, menor que o de quem espera a resposta no site. */
    public Reply get(String path,String accept,Instant deadline) {
        if(Instant.now().isBefore(blockedUntil))throw new Unavailable(blockedUntil);
        String used=token; var response=send(path,accept,used,deadline);
        if(response.statusCode()==401&&!used.isEmpty()) {
            log.warn("O GitHub recusou o GITHUB_TOKEN (vencido ou cancelado). A prática segue sem ele, com menos consultas por hora.");
            token=""; response=send(path,accept,"",deadline);
        }
        int status=response.statusCode();
        if(status==403||status==429) {
            var headers=response.headers(); var retry=headers.firstValueAsLong("retry-after"); var reset=headers.firstValueAsLong("x-ratelimit-reset");
            if(retry.isPresent())block(Instant.now().plusSeconds(retry.getAsLong()));
            if(headers.firstValue("x-ratelimit-remaining").orElse("").equals("0")&&reset.isPresent())block(Instant.ofEpochSecond(reset.getAsLong()));
            if(status==429)block(Instant.now().plusSeconds(60));
        }
        return new Reply(status,new String(response.body(),StandardCharsets.UTF_8));
    }
    private void block(Instant until) { blockedUntil=until; throw new Unavailable(until); }
    private HttpResponse<byte[]> send(String path,String accept,String token,Instant deadline) {
        long millis=Duration.between(Instant.now(),deadline).toMillis(); if(millis<=0)throw new Unavailable(null);
        var request=HttpRequest.newBuilder(URI.create(api+path)).header("Accept",accept).header("User-Agent","nara-lab");
        if(!token.isEmpty())request.header("Authorization","Bearer "+token);
        var answer=http.sendAsync(request.build(),HttpResponse.BodyHandlers.ofByteArray());
        try { return answer.get(millis,TimeUnit.MILLISECONDS); }
        catch(InterruptedException e) { answer.cancel(true); Thread.currentThread().interrupt(); throw new Unavailable(null); }
        catch(ExecutionException|TimeoutException e) { answer.cancel(true); throw new Unavailable(null); }
    }
}
