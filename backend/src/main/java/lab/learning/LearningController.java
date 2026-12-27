package lab.learning;

import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/** Contrato do aprendizado real. Não há campo userId ou nota recebida do navegador. */
@RestController
@RequestMapping("/api/learning")
@Tag(name="Aprendizado e progresso")
@io.swagger.v3.oas.annotations.security.SecurityRequirement(name="account-jwt")
@io.swagger.v3.oas.annotations.responses.ApiResponses({
    @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode="200",description="Operação concluída; dados da própria conta ou prévia administrativa."),
    @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode="404",description="Aula ou execução não encontrada para esta conta."),
    @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode="400",description="Entrada inválida."),
    @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode="401",description="Sessão inválida ou ausente."),
    @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode="403",description="Papel, pré-requisito ou visualização insuficiente."),
    @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode="409",description="Conflito de trilha, recibo ou tentativa.")
})
@ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
public class LearningController {
    private final LearningService service;private final CharacterService characters;
    public LearningController(LearningService service,CharacterService characters){this.service=service;this.characters=characters;}
    public record CharacterChoice(@NotBlank @Size(max=32) String characterId){}
    public record Activation(boolean confirmSwitch,UUID expectedActiveEnrollmentId){}
    public record Receipt(@Min(0) int index,@NotBlank @Size(max=120) String stepId){}
    public record Submission(@NotNull UUID requestId,@NotNull @Size(min=6,max=12) List<@NotNull @Min(0) Integer> answers){}
    private UUID uid(Jwt jwt){return UUID.fromString(jwt.getSubject());}
    private boolean admin(Authentication a){return a.getAuthorities().stream().anyMatch(x->x.getAuthority().equals("ROLE_ADMIN"));}
    @GetMapping @Operation(summary="Retorna trilhas, versão fixada, progresso próprio e próximo passo; ADMIN recebe prévia sem estatísticas.")
    public Map<String,Object> summary(@AuthenticationPrincipal Jwt jwt,Authentication auth){return service.summary(uid(jwt),admin(auth));}
    @GetMapping("/character") @Operation(summary="Personagem do mapa salvo na conta; sem escolha, character é nulo e suggestion traz um sorteio entre os menos usados.")
    public Map<String,Object> character(@AuthenticationPrincipal Jwt jwt,Authentication auth){return characters.state(uid(jwt),admin(auth));}
    @PostMapping("/character") @Operation(summary="Guarda ou troca o personagem do mapa. Não altera progresso; ADMIN não grava.")
    public Map<String,Object> chooseCharacter(@AuthenticationPrincipal Jwt jwt,Authentication auth,@Valid @RequestBody CharacterChoice r){return characters.choose(uid(jwt),r.characterId(),admin(auth));}
    @PostMapping("/modules/{module}/activate") @Operation(summary="Ativa/retoma trilha; troca concorrente exige confirmação do ID ativo. 409 em conflito.")
    public Map<String,Object> activate(@AuthenticationPrincipal Jwt jwt,Authentication auth,@PathVariable String module,@Valid @RequestBody Activation r){return service.activate(uid(jwt),module,r.confirmSwitch(),r.expectedActiveEnrollmentId(),admin(auth));}
    @GetMapping("/lessons/{lesson}") @Operation(summary="Verifica pré-requisitos e retorna questões sem gabarito. 403 se bloqueada; 409 se precisa retomar/trocar trilha.")
    public Map<String,Object> lesson(@AuthenticationPrincipal Jwt jwt,Authentication auth,@PathVariable String lesson){return service.lesson(uid(jwt),lesson,admin(auth));}
    @PostMapping("/runs/{run}/steps") @Operation(summary="Confirma etapa do run pertencente ao estudante. Recibos repetidos são idempotentes; saltos são recusados.")
    public Map<String,Object> receipt(@AuthenticationPrincipal Jwt jwt,@PathVariable UUID run,@Valid @RequestBody Receipt r){return service.acknowledge(uid(jwt),run,r.index(),r.stepId());}
    @PostMapping("/lessons/{lesson}/attempts") @Operation(summary="Corrige respostas no servidor e registra uma tentativa por requestId; aprovação exige 75% e visualização.")
    public Map<String,Object> submit(@AuthenticationPrincipal Jwt jwt,Authentication auth,@PathVariable String lesson,@Valid @RequestBody Submission r){return service.submit(uid(jwt),lesson,r.requestId(),r.answers(),admin(auth));}
}
