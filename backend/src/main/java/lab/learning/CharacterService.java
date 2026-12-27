package lab.learning;

import java.util.*;
import java.util.concurrent.ThreadLocalRandom;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Personagem do mapa. Não participa de progresso ou nota; administradores escolhem sem gravar. */
@Service
@ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
@Transactional
public class CharacterService {
    private final JdbcTemplate db;private final LearningCatalog catalog;
    public CharacterService(JdbcTemplate db,LearningCatalog catalog){this.db=db;this.catalog=catalog;}

    /** Sem escolha salva, character é nulo e suggestion traz um sorteio que nada grava. */
    public Map<String,Object> state(UUID user,boolean admin){
        var saved=admin?List.<String>of():db.queryForList("SELECT character_id FROM learning_characters WHERE user_id=?",String.class,user);
        // Um personagem retirado do catálogo volta a pedir escolha.
        return answer(saved.stream().filter(catalog.characters::contains).findFirst().orElse(null),admin);
    }

    public Map<String,Object> choose(UUID user,String character,boolean admin){
        if(!catalog.characters.contains(character))throw new LearningProblem(400,"INVALID_CHARACTER","Escolha um dos personagens da lista.");
        if(!admin)db.update("INSERT INTO learning_characters(user_id,character_id) VALUES (?,?) ON CONFLICT (user_id) DO UPDATE SET character_id=EXCLUDED.character_id,updated_at=now()",user,character);
        return answer(character,admin);
    }

    private Map<String,Object> answer(String character,boolean admin){
        var result=new LinkedHashMap<String,Object>();result.put("character",character);result.put("suggestion",character==null?draw():character);result.put("preview",admin);return result;
    }

    /** Sorteia entre os menos escolhidos, para a turma ficar variada; repetir continua permitido. */
    private String draw(){
        var uses=new HashMap<String,Long>();
        db.query("SELECT character_id,count(*) AS total FROM learning_characters GROUP BY character_id",row->{uses.put(row.getString("character_id"),row.getLong("total"));});
        long least=catalog.characters.stream().mapToLong(id->uses.getOrDefault(id,0L)).min().orElseThrow();
        var candidates=catalog.characters.stream().filter(id->uses.getOrDefault(id,0L)==least).toList();
        return candidates.get(ThreadLocalRandom.current().nextInt(candidates.size()));
    }
}
