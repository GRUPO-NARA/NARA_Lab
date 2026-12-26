package selecao;

import java.util.Map;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.*;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.context.annotation.Bean;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.http.*;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/** A API montada no painel do estudante, exercitada por HTTP do início ao dia da seleção. */
@SpringBootTest(classes={SelecaoApplication.class,ApiFinalTest.Contas.class},webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT)
class ApiFinalTest {
    @TestConfiguration static class Contas {
        @Bean UserDetailsService contas() {
            return new InMemoryUserDetailsManager(conta("ana","CANDIDATO"),conta("luca","CANDIDATO"),conta("bruno","AVALIADOR"));
        }
        private static UserDetails conta(String nome,String perfil) { return User.withUsername(nome).password("{noop}teste").roles(perfil).build(); }
    }
    @Autowired TestRestTemplate http;
    @MockitoSpyBean InscricaoRepository inscricoes;

    @SuppressWarnings("rawtypes")
    private ResponseEntity<Map> chamar(String quem,HttpMethod metodo,String url,Object corpo) {
        var cliente=quem==null?http:http.withBasicAuth(quem,"teste");
        return cliente.exchange(url,metodo,new HttpEntity<>(corpo),Map.class);
    }
    private int codigo(String quem,HttpMethod metodo,String url,Object corpo) { return chamar(quem,metodo,url,corpo).getStatusCode().value(); }
    private long turma(int vagas) { return id(chamar("bruno",HttpMethod.POST,"/turmas",Map.of("nome","Nivelamento 2027.1","vagas",vagas))); }
    private long inscrever(String quem,long turma) {
        return id(chamar(quem,HttpMethod.POST,"/inscricoes",Map.of("nome",quem,"email",quem+"@exemplo.com","turmaId",turma)));
    }
    @SuppressWarnings("rawtypes")
    private static long id(ResponseEntity<Map> r) { assertEquals(201,r.getStatusCode().value()); return ((Number)r.getBody().get("id")).longValue(); }
    private Object vagas(long turma) { return chamar(null,HttpMethod.GET,"/turmas/"+turma,null).getBody().get("vagasLivres"); }

    @Test void organizaTurmas() {
        long id=turma(20);
        assertEquals(400,codigo("bruno",HttpMethod.POST,"/turmas",Map.of("nome","x","vagas",-5)));
        assertEquals(200,codigo("bruno",HttpMethod.PUT,"/turmas/"+id,Map.of("nome","Nivelamento 2027.2","vagas",25)));
        assertEquals("Nivelamento 2027.2",chamar(null,HttpMethod.GET,"/turmas/"+id,null).getBody().get("nome"));
        assertEquals(204,codigo("bruno",HttpMethod.DELETE,"/turmas/"+id,null));
        assertEquals(404,codigo(null,HttpMethod.GET,"/turmas/"+id,null));
        assertEquals(403,codigo("ana",HttpMethod.POST,"/turmas",Map.of("nome","x","vagas",5)));
    }
    @Test void diaDaSelecao() {
        long t=turma(1),ana=inscrever("ana",t),luca=inscrever("luca",t);
        assertEquals(401,codigo(null,HttpMethod.POST,"/inscricoes/"+ana+"/aprovar",null));
        assertEquals(200,codigo("bruno",HttpMethod.POST,"/inscricoes/"+ana+"/aprovar",null));
        assertEquals(409,codigo("bruno",HttpMethod.POST,"/inscricoes/"+luca+"/aprovar",null));
        assertEquals(403,codigo("luca",HttpMethod.POST,"/inscricoes/"+luca+"/aprovar",null));
        var invalida=chamar("ana",HttpMethod.POST,"/inscricoes",Map.of("nome","Ana","email","ana","turmaId",t));
        assertEquals(400,invalida.getStatusCode().value()); assertTrue(invalida.getBody().containsKey("fieldErrors"));
        assertEquals(409,codigo("ana",HttpMethod.POST,"/inscricoes",Map.of("nome","Ana","email","ana@exemplo.com","turmaId",t)));
        assertEquals("APROVADA",chamar("ana",HttpMethod.GET,"/inscricoes/"+ana,null).getBody().get("situacao"));
        assertEquals("PENDENTE",chamar("luca",HttpMethod.GET,"/inscricoes/"+luca,null).getBody().get("situacao"));
        assertEquals(0,vagas(t));
        assertEquals(409,codigo("bruno",HttpMethod.DELETE,"/turmas/"+t,null));
    }
    @Test void candidatoVeSoAPropriaFichaSemObservacaoInterna() {
        long t=turma(5),ana=inscrever("ana",t); inscrever("luca",t);
        assertEquals(404,codigo("luca",HttpMethod.GET,"/inscricoes/"+ana,null));
        var minhas=http.withBasicAuth("luca","teste").getForObject("/inscricoes/minha",String.class);
        assertFalse(minhas.contains("\"nome\":\"ana\"")); assertTrue(minhas.contains("\"nome\":\"luca\""));
        assertFalse(chamar("ana",HttpMethod.GET,"/inscricoes/"+ana,null).getBody().containsKey("observacaoInterna"));
    }
    @Test void cancelarSoDevolveVagaDeQuemFoiAprovado() {
        long t=turma(2),ana=inscrever("ana",t),luca=inscrever("luca",t);
        chamar("bruno",HttpMethod.POST,"/inscricoes/"+luca+"/cancelar",null); assertEquals(2,vagas(t));
        chamar("bruno",HttpMethod.POST,"/inscricoes/"+ana+"/aprovar",null); assertEquals(1,vagas(t));
        assertEquals(409,codigo("bruno",HttpMethod.POST,"/inscricoes/"+ana+"/aprovar",null)); assertEquals(1,vagas(t));
        chamar("bruno",HttpMethod.POST,"/inscricoes/"+ana+"/cancelar",null); assertEquals(2,vagas(t));
        assertEquals(404,codigo("bruno",HttpMethod.POST,"/inscricoes/9999/aprovar",null));
    }
    @Test void falhaDoBancoDesfazAVagaEResponde503() {
        long t=turma(5),ana=inscrever("ana",t);
        doThrow(new DataAccessResourceFailureException("teste")).when(inscricoes).save(any());
        assertEquals(503,codigo("bruno",HttpMethod.POST,"/inscricoes/"+ana+"/aprovar",null));
        reset(inscricoes);
        assertEquals(5,vagas(t));
        assertEquals("PENDENTE",chamar("ana",HttpMethod.GET,"/inscricoes/"+ana,null).getBody().get("situacao"));
    }
}
