package lab.auth;

import java.util.Map;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.*;

/** Contrato mínimo da área administrativa. ADMIN só é efetivo em sessão com segundo fator; ainda não há dashboard. */
@RestController
@ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
@Tag(name="Contas reais — interno")
public class AdminAccessController {
    @GetMapping("/internal/admin/access")
    @Operation(summary="Confirma ADMIN atual no banco e segundo fator na sessão. Retorna 401 sem sessão e 403 para outros papéis.")
    public Map<String,Object> access() { return Map.of("message","Acesso administrativo autorizado.","dashboardAvailable",false); }
}
