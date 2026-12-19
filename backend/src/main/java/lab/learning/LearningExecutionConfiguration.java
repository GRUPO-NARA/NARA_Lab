package lab.learning;

import java.util.UUID;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageConverter;
import org.springframework.http.server.*;
import org.springframework.core.MethodParameter;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.ResponseBodyAdvice;
import org.springframework.web.bind.annotation.ControllerAdvice;
import jakarta.servlet.http.*;

/** Aplica a política a todos os endpoints registrados no catálogo, sem duplicá-la em cada simulador. */
@Configuration
@ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
public class LearningExecutionConfiguration implements WebMvcConfigurer {
    private final LearningService service;private final LearningCatalog catalog;
    public LearningExecutionConfiguration(LearningService service,LearningCatalog catalog){this.service=service;this.catalog=catalog;}
    static UUID user(){return UUID.fromString(((Jwt)SecurityContextHolder.getContext().getAuthentication().getPrincipal()).getSubject());}
    static boolean admin(){return SecurityContextHolder.getContext().getAuthentication().getAuthorities().stream().anyMatch(a->a.getAuthority().equals("ROLE_ADMIN"));}
    @Override public void addInterceptors(InterceptorRegistry registry){registry.addInterceptor(new HandlerInterceptor(){
        @Override public boolean preHandle(HttpServletRequest req,HttpServletResponse res,Object handler){
            String lesson=catalog.lessonAtEndpoint(req.getRequestURI());
            if(lesson!=null)service.requireExecution(user(),lesson,admin());
            return true;
        }
    }).addPathPatterns("/api/**");}
    /** Só registra uma execução após existir uma sequência calculada com sucesso. */
    @ControllerAdvice
    @ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
    public static class ExecutionAdvice implements ResponseBodyAdvice<Object> {
        private final LearningService service;private final LearningCatalog catalog;private final ObjectMapper json;
        public ExecutionAdvice(LearningService service,LearningCatalog catalog,ObjectMapper json){this.service=service;this.catalog=catalog;this.json=json;}
        @Override public boolean supports(MethodParameter type,Class<? extends HttpMessageConverter<?>> converter){return true;}
        @Override public Object beforeBodyWrite(Object body,MethodParameter type,MediaType media,Class<? extends HttpMessageConverter<?>> converter,ServerHttpRequest request,ServerHttpResponse response){
            if(!request.getMethod().equals(HttpMethod.POST))return body;
            String lesson=catalog.lessonAtEndpoint(request.getURI().getPath());if(lesson==null)return body;
            if(response instanceof ServletServerHttpResponse r&&r.getServletResponse().getStatus()>=400)return body;
            var tree=json.valueToTree(body);if(!(tree instanceof ObjectNode root)||!root.path("steps").isArray()||root.path("steps").isEmpty())return body;
            root.set("learning",json.valueToTree(service.registerRun(user(),lesson,root.get("steps"),admin())));return root;
        }
    }
}
