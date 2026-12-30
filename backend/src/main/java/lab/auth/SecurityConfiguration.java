package lab.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.filter.OncePerRequestFilter;

/** Autoriza contas reais; escolhas didáticas de perfil nunca são credenciais ou permissões. */
@Configuration
public class SecurityConfiguration {
    @Bean @Order(1)
    @ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
    SecurityFilterChain accounts(HttpSecurity http, AuthSettings settings, JwtDecoder decoder, JwtAuthenticationConverter converter) throws Exception {
        var bff=new OncePerRequestFilter() {
            protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain) throws java.io.IOException,ServletException {
                var supplied=req.getHeader("X-Nara-Bff");
                if(supplied==null || !MessageDigest.isEqual(supplied.getBytes(StandardCharsets.UTF_8),settings.bffSecret().getBytes(StandardCharsets.UTF_8))) {
                    json(res,401,"UNAUTHORIZED","Autenticação necessária."); return;
                }
                res.setHeader("Cache-Control","no-store"); chain.doFilter(req,res);
            }
        };
        return http.securityMatcher("/internal/auth/**").csrf(c->c.disable())
            // Somente Bearer e credencial interna; cookies e CSRF são tratados pelo BFF.
            .sessionManagement(s->s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(a->a
                .requestMatchers("/internal/auth/me","/internal/auth/logout","/internal/auth/logout-all","/internal/auth/change-password").authenticated()
                .requestMatchers(HttpMethod.POST,"/internal/auth/register","/internal/auth/verify-email","/internal/auth/resend-verification","/internal/auth/login","/internal/auth/verify-admin-login","/internal/auth/resend-admin-code","/internal/auth/refresh","/internal/auth/forgot-password","/internal/auth/reset-password").permitAll()
                .anyRequest().denyAll())
            .oauth2ResourceServer(o->o.jwt(j->j.decoder(decoder).jwtAuthenticationConverter(converter))
                .authenticationEntryPoint((q,r,e)->json(r,401,"UNAUTHORIZED","Sessão inválida ou expirada.")))
            .addFilterBefore(bff,UsernamePasswordAuthenticationFilter.class)
            .exceptionHandling(e->e.authenticationEntryPoint((q,r,x)->json(r,401,"UNAUTHORIZED","Autenticação necessária."))
                .accessDeniedHandler((q,r,x)->json(r,403,"FORBIDDEN","Acesso não permitido.")))
            .build();
    }
    /** A API continua protegida mesmo quando a infraestrutura de contas está desabilitada. */
    @Bean @Order(2)
    SecurityFilterChain learning(HttpSecurity http, org.springframework.beans.factory.ObjectProvider<JwtDecoder> decoders,
                                 org.springframework.beans.factory.ObjectProvider<JwtAuthenticationConverter> converters) throws Exception {
        http.csrf(c->c.disable()) // Não aceita autenticação por cookie: apenas Bearer encaminhado pelo BFF.
            .sessionManagement(s->s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(a->a
                .requestMatchers(HttpMethod.GET,"/api/scenarios","/api/*/scenarios","/swagger-ui/**","/v3/api-docs/**","/health").permitAll()
                .requestMatchers("/internal/admin/**").hasRole("ADMIN")
                .requestMatchers("/api/learning", "/api/learning/**").hasAnyRole("LEARNER","ADMIN")
                .requestMatchers(HttpMethod.GET,"/api/school/relationships/state","/api/school/transactions/state","/api/logic/*/state","/api/git/*/state","/api/fastapi/*/state").hasAnyRole("LEARNER","ADMIN")
                .requestMatchers(HttpMethod.POST,"/api/simulations","/api/*/simulations","/api/school/*/simulations","/api/logic/*/simulations","/api/git/*/simulations","/api/fastapi/*/simulations").hasAnyRole("LEARNER","ADMIN")
                .anyRequest().denyAll())
            .exceptionHandling(e->e.authenticationEntryPoint((q,r,x)->json(r,401,"UNAUTHORIZED","Entre na sua conta para acessar as simulações."))
                .accessDeniedHandler((q,r,x)->json(r,403,"FORBIDDEN","Sua conta não tem permissão para esta operação.")));
        var decoder=decoders.getIfAvailable();
        if(decoder!=null) http.oauth2ResourceServer(o->o.jwt(j->j.decoder(decoder).jwtAuthenticationConverter(converters.getObject()))
            .authenticationEntryPoint((q,r,e)->json(r,401,"UNAUTHORIZED","Sessão inválida ou expirada.")));
        return http.build();
    }
    static void json(HttpServletResponse res,int status,String code,String message) throws java.io.IOException {
        res.setStatus(status); res.setContentType("application/json;charset=UTF-8"); res.setHeader("Cache-Control","no-store");
        res.getWriter().write("{\"code\":\""+code+"\",\"message\":\""+message+"\"}");
    }
}
