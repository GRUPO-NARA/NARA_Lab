package lab.auth;

import java.util.Map;
import java.util.UUID;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

/** Gestão de contas. O administrador vem sempre do JWT, nunca do corpo da requisição. */
@RestController
@RequestMapping("/internal/admin/accounts")
@ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
@Tag(name="Contas reais — interno")
public class AdminAccountController {
    public record Confirmation(@NotBlank @Size(max=128) String password,@NotBlank @Size(max=500) String reason) {
        @Override public String toString(){return "Confirmation[REDACTED]";}
    }
    /** notice informa o aviso por e-mail: SENT, FAILED ou SKIPPED quando o endereço nunca foi confirmado. */
    public record Result(String message,String notice) {}
    private final AdminAccountService accounts; private final AccountMail mail;
    public AdminAccountController(AdminAccountService accounts,AccountMail mail){this.accounts=accounts;this.mail=mail;}

    @GetMapping @Operation(summary="Lista contas, vinte por página, com busca por nome/e-mail e filtro PENDING, ACTIVE ou SUSPENDED.")
    public AdminAccountService.Page list(@RequestParam(required=false) String search,@RequestParam(required=false) String status,@RequestParam(defaultValue="1") int page){return accounts.list(search,status,page);}
    @GetMapping("/{id}") @Operation(summary="Dados da conta, sessões abertas e últimas cinquenta ações administrativas.")
    public AdminAccountService.Detail detail(@PathVariable UUID id){return accounts.detail(id);}
    @PostMapping("/{id}/suspend") @Operation(summary="Suspende e encerra as sessões. Exige senha do administrador e motivo; 403 para senha errada ou conta administrativa.")
    public Result suspend(@AuthenticationPrincipal Jwt jwt,@PathVariable UUID id,@Valid @RequestBody Confirmation r) {
        return notify(AccountMail.Kind.SUSPENDED,accounts.suspend(uid(jwt),id,r.password(),r.reason()),"Conta suspensa e sessões encerradas.");
    }
    @PostMapping("/{id}/reactivate") @Operation(summary="Reativa a conta. Exige senha do administrador e motivo; sessões antigas continuam encerradas.")
    public Result reactivate(@AuthenticationPrincipal Jwt jwt,@PathVariable UUID id,@Valid @RequestBody Confirmation r) {
        return notify(AccountMail.Kind.REACTIVATED,accounts.reactivate(uid(jwt),id,r.password(),r.reason()),"Conta reativada.");
    }
    @PostMapping("/{id}/sessions/{session}/end") @Operation(summary="Encerra uma sessão aberta desta conta.")
    public Map<String,String> end(@AuthenticationPrincipal Jwt jwt,@PathVariable UUID id,@PathVariable UUID session){accounts.endSession(uid(jwt),id,session);return Map.of("message","Sessão encerrada.");}
    @PostMapping("/{id}/sessions/end-all") @Operation(summary="Encerra todas as sessões abertas desta conta.")
    public Map<String,String> endAll(@AuthenticationPrincipal Jwt jwt,@PathVariable UUID id){accounts.endAllSessions(uid(jwt),id);return Map.of("message","Todas as sessões foram encerradas.");}

    /** Enviado depois da confirmação no banco: falha de SMTP não desfaz a ação nem mantém a conta bloqueada durante o envio. */
    private Result notify(AccountMail.Kind kind,AdminAccountService.Summary account,String done) {
        if(!accounts.confirmedAddress(account.id())) return new Result(done+" O e-mail nunca foi confirmado, então nenhum aviso foi enviado.","SKIPPED");
        try { mail.send(kind,account.name(),account.email(),null); return new Result(done+" O estudante foi avisado por e-mail.","SENT"); }
        catch(AuthFailure e) { return new Result(done+" Não foi possível enviar o aviso por e-mail.","FAILED"); }
    }
    private static UUID uid(Jwt jwt){return UUID.fromString(jwt.getSubject());}
}
