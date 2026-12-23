package lab.auth;

import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.http.converter.HttpMessageNotReadableException;

/** Erros previsíveis têm contrato estável, sem valores rejeitados, stack traces ou informações do banco. */
@RestControllerAdvice(assignableTypes={AuthController.class,AdminAccountController.class})
public class AuthErrorHandler {
    @ExceptionHandler(AuthFailure.class)
    ResponseEntity<?> expected(AuthFailure e){return ResponseEntity.status(e.status).header("Cache-Control","no-store").body(Map.of("code",e.code,"message",e.getMessage()));}
    @ExceptionHandler({MethodArgumentNotValidException.class,HttpMessageNotReadableException.class,org.springframework.web.method.annotation.MethodArgumentTypeMismatchException.class})
    ResponseEntity<?> invalid(Exception e){return ResponseEntity.badRequest().header("Cache-Control","no-store").body(Map.of("code","INVALID_INPUT","message","Confira os campos enviados e seus limites."));}
    @ExceptionHandler(Exception.class)
    ResponseEntity<?> unavailable(Exception e){return ResponseEntity.status(503).header("Cache-Control","no-store").body(Map.of("code","AUTH_UNAVAILABLE","message","Autenticação temporariamente indisponível. Tente novamente."));}
}
