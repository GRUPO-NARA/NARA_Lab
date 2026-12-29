package lab.learning;

import com.fasterxml.jackson.databind.*;
import java.time.Instant;
import java.util.*;
import java.util.regex.Pattern;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** Confere o repositório da prática de GitHub em até cinco leituras. Não baixa nem executa o programa do estudante. */
@Component
@ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
public class GitHubPracticeCheck {
    /** Itens na ordem da tela; lesson é a aula de GitHub que ensina aquilo. */
    public enum Item {
        REPOSITORY("Repositório público","github-remote"), HISTORY("Pelo menos 3 commits","github-commit"), README("Arquivo README.md","github-commit"),
        CODE("Seu código no README.md","github-commit"), GITIGNORE("Arquivo .gitignore","github-history"), PROGRAM("Programa em Python","github-commit"),
        PULL("Pull request unido","github-pull"), ISSUE("Issue fechada","github-pull");
        public final String title, lesson;
        Item(String title,String lesson) { this.title=title; this.lesson=lesson; }
        public String id() { return name().toLowerCase(Locale.ROOT); }
    }
    /** state é ok, missing ou pending (não chegou a ser conferido). */
    public record Result(String id,String state,String message) {}
    public record Outcome(List<Result> results,Long repositoryId,String commit) {
        public boolean passed() { return results.stream().allMatch(r->r.state().equals("ok")); }
    }

    static final int COMMITS=3;
    private static final String JSON="application/vnd.github+json", RAW="application/vnd.github.raw+json";
    private static final Pattern LINK=Pattern.compile("(?:https?://)?(?:www\\.)?github\\.com/([a-z0-9](?:[a-z0-9-]{0,38}))/([a-z0-9._-]{1,100}?)(?:\\.git)?/?",Pattern.CASE_INSENSITIVE);
    private final GitHubClient github; private final ObjectMapper json;
    public GitHubPracticeCheck(GitHubClient github,ObjectMapper json) { this.github=github; this.json=json; }

    /** Só o endereço de um repositório vira "usuario/repositorio"; qualquer outra coisa é recusada antes de consultar o GitHub. */
    public static String repository(String link) {
        var match=LINK.matcher(link==null?"":link.strip());
        if(!match.matches()||match.group(2).matches("\\.{1,2}"))throw new LearningProblem(400,"INVALID_LINK","Cole o endereço da página do repositório, como https://github.com/seu-usuario/jogo.");
        return match.group(1)+"/"+match.group(2);
    }
    public static List<Result> pending() { return new Board().results(); }

    public Outcome run(String name,String code) {
        var deadline=Instant.now().plusSeconds(11); var board=new Board(); String repo="/repos/"+name;
        var page=github.get(repo,JSON,deadline);
        if(page.status()==301||page.status()==307||page.status()==308)return board.miss(Item.REPOSITORY,"Este repositório mudou de endereço. Abra-o no GitHub e copie o endereço novo.").outcome(null,null);
        if(page.status()==404||page.status()==451)return board.miss(Item.REPOSITORY,"Não encontramos este repositório. Confira o endereço e veja se ele está como Public em Settings.").outcome(null,null);
        var info=read(page); long id=info.path("id").asLong();
        if(info.path("private").asBoolean(true)||id==0)return board.miss(Item.REPOSITORY,"O repositório precisa estar como Public em Settings.").outcome(null,null);
        if(info.path("fork").asBoolean())return board.miss(Item.REPOSITORY,"Este é um fork, a cópia do repositório de outra pessoa. Entregue um que você criou.").outcome(id,null);
        board.ok(Item.REPOSITORY,"Encontramos "+name+".");

        var history=github.get(repo+"/commits?per_page="+COMMITS,JSON,deadline);
        if(history.status()==409)return board.miss(Item.HISTORY,"O repositório está vazio. Envie seus commits com git push.").outcome(id,null);
        var commits=read(history); int count=commits.size(); String commit=commits.path(0).path("sha").asText();
        if(!commit.matches("[0-9a-zA-Z]{1,64}"))throw new GitHubClient.Unavailable(null);
        if(count<COMMITS)board.miss(Item.HISTORY,"Encontramos "+(count==1?"1 commit":count+" commits")+" na main. São necessários "+COMMITS+".");
        else board.ok(Item.HISTORY,"A main tem "+COMMITS+" commits ou mais.");

        // Tudo é lido no mesmo commit, para a conferência não misturar duas versões.
        var files=new ArrayList<String>();
        for(var file:read(github.get(repo+"/git/trees/"+commit+"?recursive=1",JSON,deadline)).path("tree"))if(file.path("type").asText().equals("blob"))files.add(file.path("path").asText());
        String readme=files.stream().filter("README.md"::equalsIgnoreCase).findFirst().orElse(null);
        if(readme==null)board.miss(Item.README,"Crie o README.md na pasta principal do projeto.").miss(Item.CODE,"Escreva "+code+" no README.md.");
        else {
            var text=github.get(repo+"/contents/"+readme+"?ref="+commit,RAW,deadline); if(text.status()!=200)throw new GitHubClient.Unavailable(null);
            board.ok(Item.README,"Encontramos o "+readme+".");
            if(text.body().toUpperCase(Locale.ROOT).contains(code))board.ok(Item.CODE,"O código "+code+" está no arquivo.");
            else board.miss(Item.CODE,"Não encontramos "+code+" no README.md da main.");
        }
        if(files.contains(".gitignore"))board.ok(Item.GITIGNORE,"Encontramos o .gitignore."); else board.miss(Item.GITIGNORE,"Crie o .gitignore na pasta principal do projeto.");
        files.stream().filter(f->f.toLowerCase(Locale.ROOT).endsWith(".py")).findFirst().ifPresentOrElse(f->board.ok(Item.PROGRAM,"Encontramos "+f+"."),()->board.miss(Item.PROGRAM,"Envie um arquivo que termine em .py."));

        // Para o GitHub, um pull request também aparece na lista de issues; pull_request diz qual é qual.
        boolean merged=false,closed=false;
        for(var item:read(github.get(repo+"/issues?state=closed&per_page=50",JSON,deadline))) {
            if(!item.has("pull_request"))closed=true;
            else if(item.path("pull_request").path("merged_at").isTextual())merged=true;
        }
        if(merged)board.ok(Item.PULL,"Há um pull request unido."); else board.miss(Item.PULL,"Abra um pull request da sua branch para a main e faça o merge.");
        if(closed)board.ok(Item.ISSUE,"Há uma issue fechada."); else board.miss(Item.ISSUE,"Crie uma issue e feche-a com Closes #1 na descrição do pull request.");
        return board.outcome(id,commit);
    }
    private JsonNode read(GitHubClient.Reply reply) {
        if(reply.status()!=200)throw new GitHubClient.Unavailable(null);
        try { return json.readTree(reply.body()); } catch(com.fasterxml.jackson.core.JsonProcessingException e) { throw new GitHubClient.Unavailable(null); }
    }

    private static class Board {
        private final Map<Item,Result> results=new EnumMap<>(Item.class);
        Board ok(Item item,String message) { return put(item,"ok",message); }
        Board miss(Item item,String message) { return put(item,"missing",message); }
        private Board put(Item item,String state,String message) { results.put(item,new Result(item.id(),state,message)); return this; }
        List<Result> results() { return Arrays.stream(Item.values()).map(i->results.getOrDefault(i,new Result(i.id(),"pending",""))).toList(); }
        Outcome outcome(Long id,String commit) { return new Outcome(results(),id,commit); }
    }
}
