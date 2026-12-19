package lab.learning;

import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/** Distingue negativas reais da trilha das falhas encenadas em simulatedResponse. */
@RestControllerAdvice
public class LearningErrorHandler {
    @ExceptionHandler(LearningProblem.class)
    ResponseEntity<?> learning(LearningProblem e){return ResponseEntity.status(e.status).header("Cache-Control","no-store").body(Map.of("code",e.code,"message",e.getMessage(),"details",e.details));}
}
