package lab.learning;

import java.util.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.*;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

/** Contrato da prática de GitHub. A identidade vem do JWT; o servidor confere o repositório público. */
@RestController
@RequestMapping("/api/learning/practices/github")
@Tag(name="Prática de GitHub")
@SecurityRequirement(name="account-jwt")
@ApiResponses({
    @ApiResponse(responseCode="200",description="Situação da própria conta, com cada item da conferência."),
    @ApiResponse(responseCode="400",description="O link não é o endereço de um repositório do GitHub."),
    @ApiResponse(responseCode="401",description="Sessão inválida ou ausente."),
    @ApiResponse(responseCode="403",description="Aulas de GitHub ainda não concluídas."),
    @ApiResponse(responseCode="409",description="Menos de um minuto desde a última conferência, ou conta administrativa."),
    @ApiResponse(responseCode="503",description="GitHub fora do ar ou no limite de consultas; details.retryAt traz a hora da liberação, quando há.")
})
@ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
public class GitHubPracticeController {
    private final GitHubPracticeService service;
    public GitHubPracticeController(GitHubPracticeService service) { this.service=service; }
    public record Delivery(@NotBlank @Size(max=300) String repository) {}
    private static boolean admin(Authentication a) { return a.getAuthorities().stream().anyMatch(x->x.getAuthority().equals("ROLE_ADMIN")); }
    @GetMapping @Operation(summary="Código da conta, último link e situação de cada item.")
    public Map<String,Object> state(@AuthenticationPrincipal Jwt jwt,Authentication auth) { return service.state(UUID.fromString(jwt.getSubject()),admin(auth)); }
    @PostMapping("/check") @Operation(summary="Confere o repositório no GitHub. A conclusão fica gravada mesmo que ele seja apagado depois.")
    public Map<String,Object> check(@AuthenticationPrincipal Jwt jwt,Authentication auth,@Valid @RequestBody Delivery delivery) { return service.check(UUID.fromString(jwt.getSubject()),delivery.repository(),admin(auth)); }
}
