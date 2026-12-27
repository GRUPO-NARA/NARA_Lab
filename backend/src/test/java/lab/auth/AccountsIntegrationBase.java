package lab.auth;

import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyPairGenerator;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;
import java.util.regex.Pattern;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.jdbc.core.JdbcTemplate;
import jakarta.mail.Multipart;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.test.web.servlet.MockMvc;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Contexto com PostgreSQL real compartilhado pelos testes de contas. O script cria e remove uma instância isolada. */
@SpringBootTest(properties="nara.auth.enabled=true")
@AutoConfigureMockMvc
abstract class AccountsIntegrationBase {
    static final String INTERNAL="test-only-internal-secret-at-least-32-characters";
    @Autowired AuthService service;
    @Autowired JdbcTemplate db;
    @Autowired PasswordEncoder passwords;
    @Autowired JwtDecoder decoder;
    @Autowired JwtEncoder encoder;
    @Autowired MockMvc api;
    @Autowired lab.learning.LearningService learning;
    @Autowired lab.learning.LearningCatalog learningCatalog;
    @Autowired lab.learning.CharacterService characters;
    @Autowired com.fasterxml.jackson.databind.ObjectMapper json;
    @MockitoBean JavaMailSender mail;
    String code;
    /** Última mensagem entregue ao SMTP simulado. */
    String subject, text, html;
    int sent;
    static Path directory;
    @DynamicPropertySource static void config(DynamicPropertyRegistry r) throws Exception {
        directory=Files.createTempDirectory("nara-auth-test-keys-");
        var gen=KeyPairGenerator.getInstance("RSA"); gen.initialize(2048); var keys=gen.generateKeyPair();
        var encoder=Base64.getMimeEncoder(64,new byte[]{'\n'});
        Files.writeString(directory.resolve("private.pem"),"-----BEGIN PRIVATE KEY-----\n"+encoder.encodeToString(keys.getPrivate().getEncoded())+"\n-----END PRIVATE KEY-----\n");
        Files.writeString(directory.resolve("public.pem"),"-----BEGIN PUBLIC KEY-----\n"+encoder.encodeToString(keys.getPublic().getEncoded())+"\n-----END PUBLIC KEY-----\n");
        r.add("JWT_PRIVATE_KEY_FILE",()->directory.resolve("private.pem").toString()); r.add("JWT_PUBLIC_KEY_FILE",()->directory.resolve("public.pem").toString());
        r.add("DATABASE_URL",()->System.getenv("NARA_AUTH_TEST_DATABASE_URL")); r.add("DATABASE_USER",()->"nara_test"); r.add("DATABASE_PASSWORD",()->"test-only-database-password");
        r.add("BFF_INTERNAL_SECRET",()->INTERNAL); r.add("EMAIL_CHALLENGE_SECRET",()->"test-only-email-secret-at-least-32-characters");
        r.add("SMTP_HOST",()->"127.0.0.1"); r.add("MAIL_FROM",()->"tests@nara.local");
    }
    @BeforeEach void clear() {
        db.execute("TRUNCATE users,web_sessions,auth_rate_limits CASCADE");
        sent=0; code=subject=text=html=null;
        when(mail.createMimeMessage()).thenAnswer(inv->new MimeMessage((Session)null));
        doAnswer(inv->{
            var message=(MimeMessage)inv.getArgument(0); message.saveChanges(); String plain=null,rich=null;
            var parts=(Multipart)message.getContent();
            for(int i=0;i<parts.getCount();i++) { var part=parts.getBodyPart(i); if(part.isMimeType("text/html")) rich=(String)part.getContent(); else plain=(String)part.getContent(); }
            delivered(message.getSubject(),plain,rich); return null;
        }).when(mail).send(any(MimeMessage.class));
    }
    @AfterAll static void cleanKeys() throws Exception {
        if(directory!=null) { Files.deleteIfExists(directory.resolve("private.pem")); Files.deleteIfExists(directory.resolve("public.pem")); Files.deleteIfExists(directory); }
    }
    private void delivered(String title,String plain,String rich) {
        sent++; subject=title; text=plain; html=rich;
        var matcher=Pattern.compile("\\b[0-9]{6}\\b").matcher(plain); code=matcher.find() ? matcher.group() : null; // Avisos não têm código.
    }
    AuthService.Credentials registered(String email) {
        service.register("Pessoa teste",email,"Senha123!"); service.verify(email,code); return signIn(email,"Senha123!");
    }
    /** Login de estudante, concluído somente com a senha. */
    AuthService.Credentials signIn(String email,String password) { return (AuthService.Credentials)service.login(email,password); }
    /** Login de administrador, concluído com o código recebido no SMTP simulado. */
    AuthService.Credentials signInAdmin(String email,String password) {
        var challenge=(AuthService.AdminChallenge)service.login(email,password); return service.verifyAdminLogin(challenge.ticket(),code);
    }
}
