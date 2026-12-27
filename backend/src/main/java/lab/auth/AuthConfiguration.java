package lab.auth;

import java.nio.file.Files;
import java.nio.file.Path;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.time.Clock;
import java.util.List;
import javax.sql.DataSource;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import com.zaxxer.hikari.HikariDataSource;
import org.flywaydb.core.Flyway;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.JdbcTransactionManager;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.security.converter.RsaKeyConverters;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.security.crypto.password.DelegatingPasswordEncoder;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.transaction.annotation.EnableTransactionManagement;

/** Infraestrutura de contas é opt-in; o catálogo inicia sem banco, mas as aulas exigem autenticação. */
@Configuration
@EnableTransactionManagement
@ConditionalOnProperty(name="nara.auth.enabled", havingValue="true")
public class AuthConfiguration {
    @Bean AuthSettings authSettings(Environment e) { return AuthSettings.read(e); }
    @Bean Clock authClock() { return Clock.systemUTC(); }
    @Bean(destroyMethod="close") DataSource dataSource(AuthSettings s) {
        var ds=new HikariDataSource(); ds.setJdbcUrl(s.databaseUrl()); ds.setUsername(s.databaseUser());
        ds.setPassword(s.databasePassword()); ds.setMaximumPoolSize(10); ds.setConnectionTimeout(10000); return ds;
    }
    @Bean(initMethod="migrate") Flyway flyway(DataSource ds) { return Flyway.configure().dataSource(ds).load(); }
    @Bean JdbcTemplate jdbcTemplate(DataSource ds, Flyway flyway) { return new JdbcTemplate(ds); }
    @Bean JdbcTransactionManager transactionManager(DataSource ds) { return new JdbcTransactionManager(ds); }
    /** PBKDF2-HMAC-SHA256 do Spring: salt de 16 bytes, 600 mil iterações, saída de 256 bits. */
    @Bean PasswordEncoder passwordEncoder() { return new DelegatingPasswordEncoder("pbkdf2-nara-v1",java.util.Map.of("pbkdf2-nara-v1", new Pbkdf2PasswordEncoder("",16,600000,256))); }
    @Bean RSAKey signingKey(AuthSettings s) throws java.io.IOException {
        RSAPrivateKey priv; RSAPublicKey pub;
        try(var in=Files.newInputStream(Path.of(s.privateKey()))) { priv=RsaKeyConverters.pkcs8().convert(in); }
        try(var in=Files.newInputStream(Path.of(s.publicKey()))) { pub=RsaKeyConverters.x509().convert(in); }
        if(pub.getModulus().bitLength()<2048 || !pub.getModulus().equals(priv.getModulus()))
            throw new IllegalStateException("Par RSA inválido: confira as chaves e utilize pelo menos 2048 bits.");
        return new RSAKey.Builder(pub).privateKey(priv).keyID("nara-auth-v1").build();
    }
    @Bean JwtEncoder jwtEncoder(RSAKey key) { return new NimbusJwtEncoder(new ImmutableJWKSet<>(new JWKSet(key))); }
    /** Consulta papéis atuais no banco; não aceita role em JSON, cookie ou claim fornecido pelo cliente. */
    @Bean org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter accountAuthorities(JdbcTemplate db) {
        var converter=new org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(jwt -> AuthService.effectiveRoles(db,java.util.UUID.fromString(jwt.getSubject()),java.util.UUID.fromString(jwt.getClaimAsString("sid")))
            .stream().map(role -> (org.springframework.security.core.GrantedAuthority)new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_"+role)).toList());
        return converter;
    }
    @Bean JwtDecoder jwtDecoder(RSAKey key, AuthSettings s, JdbcTemplate jdbc) throws com.nimbusds.jose.JOSEException {
        var decoder=NimbusJwtDecoder.withPublicKey(key.toRSAPublicKey()).signatureAlgorithm(SignatureAlgorithm.RS256).build();
        OAuth2TokenValidator<Jwt> audience=jwt -> jwt.getAudience()!=null && jwt.getAudience().contains(s.audience()) ? OAuth2TokenValidatorResult.success() : invalid();
        OAuth2TokenValidator<Jwt> session=jwt -> {
            if(jwt.getSubject()==null || jwt.getClaimAsString("sid")==null || jwt.getExpiresAt()==null || jwt.getIssuedAt()==null) return invalid();
            try {
                var sid=java.util.UUID.fromString(jwt.getClaimAsString("sid"));
                var uid=java.util.UUID.fromString(jwt.getSubject());
                boolean active=Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS(SELECT 1 FROM auth_sessions s JOIN users u ON u.id=s.user_id WHERE s.id=? AND s.user_id=? AND revoked_at IS NULL AND expires_at>now() AND u.email_verified AND u.suspended_at IS NULL)",Boolean.class,sid,uid));
                return active ? OAuth2TokenValidatorResult.success() : invalid();
            } catch(IllegalArgumentException ex) { return invalid(); }
        };
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(List.of(JwtValidators.createDefaultWithIssuer(s.issuer()),audience,session)));
        return decoder;
    }
    private static OAuth2TokenValidatorResult invalid() { return OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token","Credencial inválida.",null)); }
    /** OpenAPI expressa BFF E Bearer juntos nas rotas privadas, em vez de alternativas OR. */
    @Bean org.springdoc.core.customizers.OpenApiCustomizer accountSecurityContract() {
        return spec -> spec.getPaths().forEach((path,item) -> {
            if(!path.startsWith("/internal/auth/")) {
                boolean learning=path.equals("/api/simulations") || path.endsWith("/simulations") || path.endsWith("/state");
                if(learning || path.startsWith("/internal/admin/")) item.readOperations().forEach(op -> op.setSecurity(java.util.List.of(new io.swagger.v3.oas.models.security.SecurityRequirement().addList("account-jwt"))));
                return;
            }
            var protectedPaths=java.util.Set.of("/internal/auth/me","/internal/auth/logout","/internal/auth/logout-all","/internal/auth/change-password");
            item.readOperations().forEach(operation -> {
                var requirement=new io.swagger.v3.oas.models.security.SecurityRequirement().addList("bff-internal");
                if(protectedPaths.contains(path)) requirement.addList("account-jwt");
                operation.setSecurity(java.util.List.of(requirement));
            });
        });
    }
    @Bean JavaMailSender mailSender(AuthSettings s) {
        if(!s.smtpTls() && !s.allowInsecureSmtp()) throw new IllegalStateException("SMTP sem TLS só é permitido no ambiente local explicitamente configurado.");
        var mail=new JavaMailSenderImpl(); mail.setHost(s.smtpHost()); mail.setPort(s.smtpPort());
        mail.setUsername(s.smtpUser()); mail.setPassword(s.smtpPassword());
        var p=mail.getJavaMailProperties(); p.put("mail.smtp.auth", !s.smtpUser().isBlank());
        p.put("mail.smtp.starttls.enable",s.smtpTls()); p.put("mail.smtp.starttls.required",s.smtpTls());
        p.put("mail.smtp.ssl.checkserveridentity",true);
        p.put("mail.smtp.connectiontimeout",5000); p.put("mail.smtp.timeout",5000); p.put("mail.smtp.writetimeout",5000);
        return mail;
    }
}
