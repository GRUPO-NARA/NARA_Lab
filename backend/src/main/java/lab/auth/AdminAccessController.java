package lab.auth;

import java.util.Map;
import lab.learning.AdminDashboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.*;

/** Área administrativa. ADMIN só é efetivo em sessão com segundo fator. */
@RestController
@ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
@Tag(name="Contas reais — interno")
public class AdminAccessController {
    private final AdminDashboardService dashboard;
    public AdminAccessController(AdminDashboardService dashboard){this.dashboard=dashboard;}
    @GetMapping("/internal/admin/access")
    @Operation(summary="Confirma ADMIN atual no banco e segundo fator na sessão. Retorna 401 sem sessão e 403 para outros papéis.")
    public Map<String,Object> access() { return Map.of("message","Acesso administrativo autorizado.","dashboardAvailable",true); }
    @GetMapping("/internal/admin/dashboard")
    @Operation(summary="Indicadores agregados por semestre de cadastro (period=2026-1) ou de todos os períodos. Não retorna dados pessoais; 400 para período inválido.")
    public AdminDashboardService.Dashboard dashboard(@RequestParam(required=false) String period) { return dashboard.dashboard(period); }
}
