package alternativas;

import jakarta.persistence.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.*;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.context.annotation.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.http.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import static org.junit.jupiter.api.Assertions.*;

/** As consequências mostradas nas respostas erradas acontecem de verdade no Spring. */
@SpringBootTest(classes=AlternativasErradasTest.App.class,webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT)
class AlternativasErradasTest {
    @Configuration @EnableAutoConfiguration
    @EntityScan(basePackageClasses=AlternativasErradasTest.class)
    @EnableJpaRepositories(basePackageClasses=AlternativasErradasTest.class,considerNestedRepositories=true,
        includeFilters=@ComponentScan.Filter(type=FilterType.ASSIGNABLE_TYPE,classes={Turmas.class,Fichas.class,Unicas.class}))
    @Import({Rotas.class,SemAnotacao.class,Erradas.class})
    static class App {
        @Bean SecurityFilterChain livre(HttpSecurity http) throws Exception { return http.csrf(c->c.disable()).authorizeHttpRequests(r->r.anyRequest().permitAll()).build(); }
    }
    @Entity(name="TurmaErrada") static class Turma { @Id @GeneratedValue Long id; String nome; int vagas; int ocupadas; protected Turma(){} Turma(String n,int v){nome=n;vagas=v;} int livres(){return vagas-ocupadas;} }
    @Entity(name="FichaErrada") static class Ficha { @Id @GeneratedValue Long id; boolean aprovada; String observacaoInterna="nota"; @ManyToOne Turma turma; protected Ficha(){} Ficha(Turma t){turma=t;} public String getObservacaoInterna(){return observacaoInterna;} }
    @Entity(name="FichaUnica") static class Unica { @Id @GeneratedValue Long id; @OneToOne @JoinColumn(name="turma_id") Turma turma; protected Unica(){} Unica(Turma t){turma=t;} }
    interface Turmas extends JpaRepository<Turma,Long> {}
    interface Fichas extends JpaRepository<Ficha,Long> {}
    interface Unicas extends JpaRepository<Unica,Long> {}
    record Nova(@NotBlank String nome,@NotBlank @Email String email,@NotNull Long turmaId) {}
    @RestController static class Rotas {
        @PostMapping("/so-post") List<String> listar(){return List.of("x");}
        @PostMapping("/sem-valid") @ResponseStatus(HttpStatus.CREATED) void semValid(@RequestBody Nova dados){}
        @PostMapping("/sem-body") @ResponseStatus(HttpStatus.CREATED) void semBody(@Valid Nova dados){}
        @GetMapping("/entidade") Ficha entidade(){return new Ficha(null);}
    }
    static class SemAnotacao { @GetMapping("/sem-rest") public List<String> listar(){return List.of("x");} }
    @Service static class Erradas {
        final Turmas turmas; final Fichas fichas;
        Erradas(Turmas turmas,Fichas fichas){this.turmas=turmas;this.fichas=fichas;}
        void falhar(){throw new IllegalStateException("falha do banco");}
        public Turma conferirTarde(String nome,int vagas){var t=turmas.save(new Turma(nome,vagas));if(vagas<1)throw new IllegalArgumentException();return t;}
        public Turma semSalvar(String nome,int vagas){return new Turma(nome,vagas);}
        @Transactional public Turma editarOutra(Long id,String nome,int vagas){var t=new Turma();t.nome=nome;t.vagas=vagas;return turmas.save(t);}
        @Transactional public void semLimite(Long id){var f=fichas.findById(id).orElseThrow();f.turma.ocupadas++;f.aprovada=true;}
        @Transactional public Ficha silencioso(Long id){var f=fichas.findById(id).orElseThrow();if(f.turma.livres()<=0)return f;f.turma.ocupadas++;f.aprovada=true;return f;}
        public void semTransacao(Long id){var f=fichas.findById(id).orElseThrow();var t=turmas.findById(f.turma.id).orElseThrow();t.ocupadas++;turmas.save(t);falhar();}
        @Transactional public void ocupar(Long turma){turmas.findById(turma).orElseThrow().ocupadas++;}
        @Transactional public void marcar(Long id){fichas.findById(id).orElseThrow().aprovada=true;falhar();}
        @Transactional public void cancelarSempreLibera(Long id){fichas.findById(id).orElseThrow().turma.ocupadas--;}
    }
    @SpringBootApplication static class RegraForaDeOrdem {
        @Bean SecurityFilterChain regras(HttpSecurity http) throws Exception { return http.authorizeHttpRequests(r->r.anyRequest().authenticated().requestMatchers("/x").hasRole("AVALIADOR")).build(); }
    }
    static class SemEntity { @Id @GeneratedValue Long id; }
    interface SemEntities extends JpaRepository<SemEntity,Long> {}
    @Configuration @EnableAutoConfiguration
    @EnableJpaRepositories(considerNestedRepositories=true,includeFilters=@ComponentScan.Filter(type=FilterType.ASSIGNABLE_TYPE,classes=SemEntities.class),excludeFilters=@ComponentScan.Filter(type=FilterType.ASSIGNABLE_TYPE,classes={Turmas.class,Fichas.class,Unicas.class}))
    static class ClasseSemEntity {}

    @Autowired TestRestTemplate http; @Autowired Turmas turmas; @Autowired Fichas fichas; @Autowired Unicas unicas; @Autowired Erradas erradas;
    private int enviar(String url,String corpo){var h=new HttpHeaders();h.setContentType(MediaType.APPLICATION_JSON);return http.postForEntity(url,new HttpEntity<>(corpo,h),String.class).getStatusCode().value();}
    private int obter(String url){return http.getForEntity(url,String.class).getStatusCode().value();}
    private Ficha ficha(int vagas){return fichas.save(new Ficha(turmas.save(new Turma("t",vagas))));}
    private int livres(Ficha f){return turmas.findById(f.turma.id).orElseThrow().livres();}
    private String falha(Class<?> app){
        try(var c=SpringApplication.run(app,"--server.port=0","--spring.datasource.url=jdbc:h2:mem:"+app.getSimpleName())){return "INICIOU";}
        catch(Throwable e){while(e.getCause()!=null)e=e.getCause();return e.getMessage();}
    }

    @Test void rotas(){
        assertEquals(405,obter("/so-post")); assertEquals(404,obter("/sem-rest"));
        assertTrue(http.getForObject("/entidade",String.class).contains("observacaoInterna"));
    }
    @Test void validacao(){
        String certa="{\"nome\":\"Ana\",\"email\":\"ana@exemplo.com\",\"turmaId\":1}";
        assertEquals(201,enviar("/sem-valid",certa.replace("ana@exemplo.com","ana"))); assertEquals(400,enviar("/sem-body",certa));
    }
    @Test void naoInicia(){
        assertTrue(falha(ClasseSemEntity.class).contains("Not a managed type"));
        assertTrue(falha(RegraForaDeOrdem.class).contains("after anyRequest"));
        var erro=assertThrows(RuntimeException.class,()->new org.hibernate.cfg.Configuration().addAnnotatedClass(quebradas.SemId.class)
            .setProperty("hibernate.dialect","org.hibernate.dialect.H2Dialect").buildSessionFactory());
        assertTrue(erro.getMessage().contains("has no identifier"));
    }
    @Test void turmaDuplicadaOuPerdida(){
        long antes=turmas.count(); assertThrows(IllegalArgumentException.class,()->erradas.conferirTarde("x",-5)); assertEquals(antes+1,turmas.count());
        erradas.semSalvar("y",20); assertEquals(antes+1,turmas.count());
        var t=turmas.save(new Turma("a",20)); erradas.editarOutra(t.id,"b",25); assertEquals(antes+3,turmas.count()); assertEquals("a",turmas.findById(t.id).orElseThrow().nome);
    }
    @Test void umParaUmRecusaOSegundo(){
        var t=turmas.save(new Turma("a",20)); unicas.save(new Unica(t));
        assertThrows(org.springframework.dao.DataIntegrityViolationException.class,()->unicas.save(new Unica(t)));
    }
    @Test void vagas(){
        var f=ficha(0); erradas.semLimite(f.id); assertEquals(-1,livres(f));
        var g=ficha(0); assertFalse(erradas.silencioso(g.id).aprovada);
        var h=ficha(20); erradas.cancelarSempreLibera(h.id); assertEquals(21,livres(h));
    }
    @Test void operacaoPelaMetade(){
        var f=ficha(5); assertThrows(IllegalStateException.class,()->erradas.semTransacao(f.id)); assertEquals(4,livres(f));
        var g=ficha(5); erradas.ocupar(g.turma.id); assertThrows(IllegalStateException.class,()->erradas.marcar(g.id));
        assertEquals(4,livres(g)); assertFalse(fichas.findById(g.id).orElseThrow().aprovada);
    }
}
