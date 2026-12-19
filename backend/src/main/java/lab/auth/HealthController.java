package lab.auth;
import org.springframework.web.bind.annotation.*;
/** Sonda de processo sem configuração, credenciais ou detalhes do banco. */
@RestController
public class HealthController {
    @GetMapping("/health") public java.util.Map<String,String> health() { return java.util.Map.of("status","UP"); }
}
