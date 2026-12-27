package lab.learning;

import java.util.*;
import com.fasterxml.jackson.databind.JsonNode;

/**
 * Um desafio na ordem em que esta pessoa o vê. O embaralhamento é estável dentro da rodada
 * e o navegador só conhece posições exibidas; a tradução para o gabarito acontece aqui.
 */
final class CaseChallenge {
    final JsonNode source;final String id,type;
    private final List<Integer> shown;
    CaseChallenge(JsonNode source,UUID user,int round) {
        this.source=source;id=source.path("id").asText();type=source.path("type").asText();
        int size=switch(type){case "choice"->source.path("options").size();case "order"->source.path("items").size();case "match"->source.path("pairs").size();default->0;};
        var order=new ArrayList<Integer>();for(int i=0;i<size;i++)order.add(i);
        var random=new Random(Objects.hash(user,id,round)*31L+round);Collections.shuffle(order,random);
        // Uma sequência entregue já resolvida não seria um desafio.
        if(type.equals("order")&&order.getFirst()==0)Collections.rotate(order,1);
        shown=List.copyOf(order);
    }
    /** Conteúdo público: nenhum campo do gabarito, das consequências ou da dica. */
    Map<String,Object> view() {
        var v=new LinkedHashMap<String,Object>();
        for(String k:List.of("id","type","question","note","start"))if(source.has(k))v.put(k,source.get(k));
        switch(type) {
            case "choice" -> v.put("options",shown.stream().map(i->Map.of("code",source.path("options").get(i).path("code"))).toList());
            case "order" -> v.put("items",shown.stream().map(i->Map.of("text",source.path("items").get(i).path("text"))).toList());
            case "match" -> {var left=new ArrayList<JsonNode>();source.path("pairs").forEach(p->left.add(p.path("left")));v.put("lefts",left);v.put("rights",shown.stream().map(i->source.path("pairs").get(i).path("right")).toList());}
            default -> v.put("lines",source.path("lines"));
        }
        return v;
    }
    /** Converte posições exibidas nas originais; recusa tamanho, repetição ou posição inválida. */
    List<Integer> original(List<Integer> answer) {
        int expected=type.equals("order")||type.equals("match")?shown.size():1;
        boolean line=type.equals("line");int max=line?source.path("lines").size():shown.size()-1;
        if(answer.size()!=expected||new HashSet<>(answer).size()!=expected||answer.stream().anyMatch(i->i==null||i<(line?1:0)||i>max))
            throw new LearningProblem(400,"INVALID_ANSWER","Resposta inválida para este desafio.");
        return line?List.copyOf(answer):answer.stream().map(shown::get).toList();
    }
    List<Integer> displayed(List<Integer> original) {return type.equals("line")?original:original.stream().map(shown::indexOf).toList();}
    boolean correct(List<Integer> original) {
        if(type.equals("line"))return original.getFirst()==source.path("answer").asInt();
        if(type.equals("choice"))return source.path("options").get(original.getFirst()).path("correct").asBoolean();
        for(int i=0;i<original.size();i++)if(original.get(i)!=i)return false;
        return true;
    }
    /** Resultado mostrado na cena. A solução só acompanha uma resposta certa. */
    Map<String,Object> feedback(List<Integer> original) {
        boolean right=correct(original);var r=new LinkedHashMap<String,Object>();r.put("correct",right);
        if(type.equals("choice")) {var o=source.path("options").get(original.getFirst());r.put("outcome",o.path("outcome"));r.put("scene",o.path("scene"));}
        else if(right) {r.put("outcome",source.path("success").path("outcome"));r.put("scene",source.path("success").path("scene"));}
        else {
            int at=0;while(!type.equals("line")&&original.get(at)==at)at++;
            r.put("outcome",switch(type) {
                case "order" -> source.path("items").get(original.get(at)).path("early");
                case "match" -> source.path("pairs").get(at).path("wrong");
                default -> {var note=source.path("notes").path(original.getFirst().toString());yield note.isMissingNode()?source.path("otherLine"):note;}
            });
            r.put("scene",source.path("failScene"));
        }
        r.put(right?"explanation":"hint",source.path(right?"explanation":"hint"));
        return r;
    }
    /** Revisão de um desafio já resolvido. */
    Map<String,Object> solution() {
        var s=new LinkedHashMap<String,Object>();s.put("id",id);s.put("question",source.path("question"));s.put("type",type);s.put("explanation",source.path("explanation"));
        switch(type) {
            case "choice" -> source.path("options").forEach(o->{if(o.path("correct").asBoolean())s.put("code",o.path("code"));});
            case "order" -> {var steps=new ArrayList<JsonNode>();source.path("items").forEach(i->steps.add(i.path("text")));s.put("steps",steps);}
            case "match" -> {var pairs=new ArrayList<Object>();source.path("pairs").forEach(p->pairs.add(List.of(p.path("left"),p.path("right"))));s.put("pairs",pairs);}
            default -> {s.put("lines",source.path("lines"));s.put("line",source.path("answer"));}
        }
        return s;
    }
}
