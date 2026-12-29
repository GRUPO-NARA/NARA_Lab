package lab.learning;

import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.CopyOnWriteArrayList;

/** GitHub de mentira nos testes: responde só aos endereços cadastrados, no formato da API pública. */
public class FakeGitHub implements AutoCloseable {
    public record Answer(int status,String body,Map<String,String> headers) {}
    private final HttpServer server;
    private final Map<String,Answer> answers=new HashMap<>();
    /** Caminhos pedidos, em ordem, para conferir quantas consultas cada entrega gasta. */
    public final List<String> asked=new CopyOnWriteArrayList<>();
    public final List<String> tokens=new CopyOnWriteArrayList<>();
    public volatile Answer everything;
    public volatile int refuseToken;

    public FakeGitHub() {
        try { server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0); } catch(java.io.IOException e) { throw new IllegalStateException(e); }
        server.createContext("/",exchange->{
            String path=exchange.getRequestURI().toString(), token=exchange.getRequestHeaders().getFirst("Authorization");
            asked.add(path); if(token!=null)tokens.add(token);
            var answer=token!=null&&refuseToken>0?new Answer(401,"{}",Map.of()):everything!=null?everything:answers.getOrDefault(path,new Answer(404,"{\"message\":\"Not Found\"}",Map.of()));
            if(exchange.getRequestHeaders().getFirst("User-Agent")==null)answer=new Answer(403,"{}",Map.of());
            answer.headers().forEach((name,value)->exchange.getResponseHeaders().add(name,value));
            byte[] body=answer.body().getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(answer.status(),body.length==0?-1:body.length); try(var out=exchange.getResponseBody()) { out.write(body); }
        });
        server.start();
    }
    public String url() { return "http://127.0.0.1:"+server.getAddress().getPort(); }
    public FakeGitHub on(String path,int status,String body) { answers.put(path,new Answer(status,body,Map.of())); return this; }
    public void reset() { answers.clear(); asked.clear(); tokens.clear(); everything=null; refuseToken=0; }

    /** Repositório que cumpre todos os itens; cada teste troca só o que quer ver falhar. */
    public FakeGitHub complete(String name,long id,String code) {
        String repo="/repos/"+name;
        return on(repo,200,"{\"id\":"+id+",\"full_name\":\""+name+"\",\"private\":false,\"fork\":false,\"default_branch\":\"main\"}")
            .commits(name,3).files(name,"README.md",".gitignore","jogo.py").readme(name,"# Jogo\n\nCódigo: "+code+"\n")
            .closed(name,"{\"number\":2,\"pull_request\":{\"merged_at\":\"2026-12-28T12:00:00Z\"}},{\"number\":1}");
    }
    public FakeGitHub commits(String name,int count) {
        var list=new StringJoiner(",","[","]"); for(int i=0;i<count;i++)list.add("{\"sha\":\"c"+i+"\"}");
        return on("/repos/"+name+"/commits?per_page=3",200,list.toString());
    }
    public FakeGitHub files(String name,String... files) {
        var list=new StringJoiner(",","{\"tree\":[","]}"); for(String file:files)list.add("{\"path\":\""+file+"\",\"type\":\"blob\"}");
        return on("/repos/"+name+"/git/trees/c0?recursive=1",200,list.toString());
    }
    public FakeGitHub readme(String name,String text) { return on("/repos/"+name+"/contents/README.md?ref=c0",200,text); }
    public FakeGitHub closed(String name,String items) { return on("/repos/"+name+"/issues?state=closed&per_page=50",200,"["+items+"]"); }
    @Override public void close() { server.stop(0); }
}
