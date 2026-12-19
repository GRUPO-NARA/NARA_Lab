package lab.auth;

/** Erro público controlado: nunca carrega senha, token ou detalhes de infraestrutura. */
public class AuthFailure extends RuntimeException {
    public final int status;
    public final String code;
    public AuthFailure(int status, String code, String message) {
        super(message); this.status = status; this.code = code;
    }
    public static AuthFailure denied() { return new AuthFailure(401, "INVALID_CREDENTIALS", "E-mail, senha ou sessão inválidos."); }
}
