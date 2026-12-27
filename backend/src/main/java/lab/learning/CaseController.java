package lab.learning;

import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.*;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

/** Contrato do case final. A identidade vem do JWT; chances, pausa e gabarito ficam no servidor. */
@RestController
@RequestMapping("/api/learning/cases/{id}")
@Tag(name="Projeto final")
@SecurityRequirement(name="account-jwt")
@ApiResponses({
    @ApiResponse(responseCode="200",description="Situação da própria conta ou prévia administrativa."),
    @ApiResponse(responseCode="400",description="Resposta em formato inválido; não gasta chance."),
    @ApiResponse(responseCode="401",description="Sessão inválida ou ausente."),
    @ApiResponse(responseCode="403",description="Aulas do módulo ainda não concluídas."),
    @ApiResponse(responseCode="404",description="Case ou desafio não encontrado."),
    @ApiResponse(responseCode="409",description="Estágio em pausa, desafio fora de ordem ou resposta repetida; não gasta chance.")
})
@ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
public class CaseController {
    private final CaseService service;
    public CaseController(CaseService service){this.service=service;}
    public record Answer(@NotNull UUID requestId,@NotBlank @Size(max=16) String challengeId,@Min(1) int round,@NotEmpty @Size(max=12) List<@NotNull @Min(0) Integer> answer){}
    private static UUID uid(Jwt jwt){return UUID.fromString(jwt.getSubject());}
    private static boolean admin(Authentication a){return a.getAuthorities().stream().anyMatch(x->x.getAuthority().equals("ROLE_ADMIN"));}
    @GetMapping @Operation(summary="Situação, desafio atual sem gabarito, chances, pausa e arquivos montados.")
    public Map<String,Object> state(@AuthenticationPrincipal Jwt jwt,Authentication auth,@PathVariable String id){return service.state(uid(jwt),id,admin(auth));}
    @PostMapping("/start") @Operation(summary="Inicia o case; repetir a chamada não reinicia o progresso.")
    public Map<String,Object> start(@AuthenticationPrincipal Jwt jwt,Authentication auth,@PathVariable String id){return service.start(uid(jwt),id,admin(auth));}
    @PostMapping("/answers") @Operation(summary="Corrige uma resposta. O mesmo requestId devolve o mesmo resultado sem gastar outra chance.")
    public Map<String,Object> answer(@AuthenticationPrincipal Jwt jwt,Authentication auth,@PathVariable String id,@Valid @RequestBody Answer r){
        return service.answer(uid(jwt),id,r.requestId(),r.challengeId(),r.round(),r.answer(),admin(auth));
    }
}
