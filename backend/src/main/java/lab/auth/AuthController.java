package lab.auth;

import java.util.Map;
import java.util.UUID;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeIn;
import io.swagger.v3.oas.annotations.security.*;
import io.swagger.v3.oas.annotations.responses.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

/** Contrato INTERNO: somente o BFF recebe credenciais. Não publicar esta porta na internet. */
@SecurityScheme(name="bff-internal",type=SecuritySchemeType.APIKEY,in=SecuritySchemeIn.HEADER,paramName="X-Nara-Bff")
@SecurityScheme(name="account-jwt",type=SecuritySchemeType.HTTP,scheme="bearer",bearerFormat="JWT")
@SecurityRequirement(name="bff-internal")
@ApiResponses({
    @ApiResponse(responseCode="400",description="Campos ou código inválidos."),
    @ApiResponse(responseCode="401",description="BFF, credenciais ou sessão inválidos."),
    @ApiResponse(responseCode="429",description="Limite de tentativas atingido."),
    @ApiResponse(responseCode="503",description="Autenticação/SMTP indisponíveis.")
})
@RestController
@RequestMapping("/internal/auth")
@ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
@Tag(name="Contas reais — interno",description="Uso exclusivo do BFF com X-Nara-Bff. JWT/refresh nunca são encaminhados ao navegador. Bearer obrigatório nas operações autenticadas.")
public class AuthController {
    public record Register(@NotBlank @Size(max=120) String name,@NotBlank @Email @Size(max=254) String email,@NotNull @Size(min=8,max=128) String password) {
        @Override public String toString(){return "Register[REDACTED]";}
    }
    public record Login(@NotBlank @Email @Size(max=254) String email,@NotNull @Size(min=1,max=128) String password) {
        @Override public String toString(){return "Login[REDACTED]";}
    }
    public record EmailRequest(@NotBlank @Email @Size(max=254) String email) {}
    public record Verify(@NotBlank @Email @Size(max=254) String email,@NotNull @Pattern(regexp="[0-9]{6}") String code) {
        @Override public String toString(){return "Verify[REDACTED]";}
    }
    public record Reset(@NotBlank @Email @Size(max=254) String email,@NotNull @Pattern(regexp="[0-9]{6}") String code,@NotNull @Size(min=8,max=128) String password) {
        @Override public String toString(){return "Reset[REDACTED]";}
    }
    public record Change(@NotNull @Size(min=1,max=128) String currentPassword,@NotNull @Size(min=8,max=128) String password) {
        @Override public String toString(){return "Change[REDACTED]";}
    }
    public record Refresh(@NotNull @Pattern(regexp="[A-Za-z0-9_-]{43}") String refreshToken) {
        @Override public String toString(){return "Refresh[REDACTED]";}
    }
    public record AdminTicket(@NotNull @Pattern(regexp="[A-Za-z0-9_-]{43}") String ticket) {
        @Override public String toString(){return "AdminTicket[REDACTED]";}
    }
    public record AdminCode(@NotNull @Pattern(regexp="[A-Za-z0-9_-]{43}") String ticket,@NotNull @Pattern(regexp="[0-9]{6}") String code) {
        @Override public String toString(){return "AdminCode[REDACTED]";}
    }
    private final AuthService service;
    public AuthController(AuthService service){this.service=service;}
    private Map<String,String> sent(){return Map.of("message","Se os dados permitirem, você receberá um código por e-mail.");}
    @ApiResponse(responseCode="202",description="Solicitação recebida; mensagem genérica, sem confirmar existência da conta.")
    @PostMapping("/register") @Operation(summary="Cadastra estudante pendente e envia código; resposta genérica 202.")
    public ResponseEntity<?> register(@Valid @RequestBody Register r){service.register(r.name(),r.email(),r.password());return ResponseEntity.accepted().body(sent());}
    @PostMapping("/verify-email") @Operation(summary="Confirma código de seis dígitos, válido por dez minutos e até cinco tentativas.")
    public Map<String,String> verify(@Valid @RequestBody Verify r){service.verify(r.email(),r.code());return Map.of("message","E-mail confirmado. Você já pode entrar.");}
    @ApiResponse(responseCode="202",description="Solicitação recebida; mensagem genérica, sem confirmar existência da conta.")
    @PostMapping("/resend-verification") @Operation(summary="Reenvia confirmação; no máximo três solicitações por quinze minutos por e-mail.")
    public ResponseEntity<?> resend(@Valid @RequestBody EmailRequest r){service.resend(r.email());return ResponseEntity.accepted().body(sent());}
    @PostMapping("/login") @Operation(summary="Confere conta confirmada e senha. Estudante recebe credenciais; administrador recebe mfaRequired e um ticket, sem sessão.")
    public AuthService.LoginResult login(@Valid @RequestBody Login r){return service.login(r.email(),r.password());}
    @PostMapping("/verify-admin-login") @Operation(summary="Conclui o login administrativo com o ticket e o código enviado por e-mail.")
    public AuthService.Credentials verifyAdmin(@Valid @RequestBody AdminCode r){return service.verifyAdminLogin(r.ticket(),r.code());}
    @ApiResponse(responseCode="202",description="Novo código enviado; o anterior deixa de valer.")
    @PostMapping("/resend-admin-code") @Operation(summary="Reenvia o código administrativo; no máximo cinco envios por quinze minutos.")
    public ResponseEntity<?> resendAdmin(@Valid @RequestBody AdminTicket r){service.resendAdminCode(r.ticket());return ResponseEntity.accepted().body(Map.of("message","Enviamos um novo código. O anterior deixou de valer."));}
    @PostMapping("/refresh") @Operation(summary="Consome refresh uma vez; reutilização revoga a sessão, inclusive JWTs ainda válidos.")
    public AuthService.Credentials refresh(@Valid @RequestBody Refresh r){return service.refresh(r.refreshToken());}
    @SecurityRequirement(name="account-jwt")
    @GetMapping("/me") @Operation(summary="Retorna somente identidade pública e papéis reais da conta autenticada.")
    public AuthService.PublicUser me(@AuthenticationPrincipal Jwt jwt){return service.me(uid(jwt),UUID.fromString(jwt.getClaimAsString("sid")));}
    @SecurityRequirement(name="account-jwt")
    @PostMapping("/logout") @Operation(summary="Revoga a sessão atual imediatamente.")
    public Map<String,String> logout(@AuthenticationPrincipal Jwt jwt){service.logout(uid(jwt),UUID.fromString(jwt.getClaimAsString("sid")));return Map.of("message","Sessão encerrada.");}
    @SecurityRequirement(name="account-jwt")
    @PostMapping("/logout-all") @Operation(summary="Revoga todas as sessões da conta.")
    public Map<String,String> logoutAll(@AuthenticationPrincipal Jwt jwt){service.logoutAll(uid(jwt));return Map.of("message","Todas as sessões foram encerradas.");}
    @ApiResponse(responseCode="202",description="Solicitação recebida; mensagem genérica, sem confirmar existência da conta.")
    @PostMapping("/forgot-password") @Operation(summary="Solicita recuperação sem informar se o e-mail possui cadastro.")
    public ResponseEntity<?> forgot(@Valid @RequestBody EmailRequest r){service.forgot(r.email());return ResponseEntity.accepted().body(sent());}
    @PostMapping("/reset-password") @Operation(summary="Redefine senha com código de uso único e revoga todas as sessões.")
    public Map<String,String> reset(@Valid @RequestBody Reset r){service.resetPassword(r.email(),r.code(),r.password());return Map.of("message","Senha redefinida. Entre novamente.");}
    @SecurityRequirement(name="account-jwt")
    @PostMapping("/change-password") @Operation(summary="Exige senha atual e revoga todas as sessões após a troca.")
    public Map<String,String> change(@AuthenticationPrincipal Jwt jwt,@Valid @RequestBody Change r){service.changePassword(uid(jwt),r.currentPassword(),r.password());return Map.of("message","Senha alterada. Entre novamente.");}
    private UUID uid(Jwt jwt){return UUID.fromString(jwt.getSubject());}
}
