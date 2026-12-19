package lab.learning;

/** Negativa de negócio da trilha; separada do resultado HTTP didático de uma simulação. */
public class LearningProblem extends RuntimeException {
    public final int status;
    public final String code;
    public final Object details;
    public LearningProblem(int status,String code,String message) { this(status,code,message,java.util.Map.of()); }
    public LearningProblem(int status,String code,String message,Object details) { super(message);this.status=status;this.code=code;this.details=details; }
}
