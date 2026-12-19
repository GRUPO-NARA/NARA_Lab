package lab.auth;

import java.nio.file.Files;
import java.nio.file.Path;
import org.springframework.core.env.Environment;

/** Lê configuração de execução; segredos podem vir de arquivos montados pelo Docker/Coolify. */
public record AuthSettings(String issuer, String audience, String bffSecret, String challengeSecret,
                           String privateKey, String publicKey, String databaseUrl, String databaseUser,
                           String databasePassword, String smtpHost, int smtpPort, String smtpUser,
                           String smtpPassword, String mailFrom, boolean smtpTls, boolean allowInsecureSmtp) {
    @Override public String toString() { return "AuthSettings[REDACTED]"; }
    public static AuthSettings read(Environment env) {
        return new AuthSettings(env.getProperty("JWT_ISSUER", "nara-lab"), "nara-lab-api",
            secret(env,"BFF_INTERNAL_SECRET"), secret(env,"EMAIL_CHALLENGE_SECRET"),
            required(env,"JWT_PRIVATE_KEY_FILE"), required(env,"JWT_PUBLIC_KEY_FILE"),
            required(env,"DATABASE_URL"), required(env,"DATABASE_USER"), secret(env,"DATABASE_PASSWORD"),
            required(env,"SMTP_HOST"), Integer.parseInt(env.getProperty("SMTP_PORT", "587")),
            env.getProperty("SMTP_USER", ""), optionalSecret(env,"SMTP_PASSWORD"),
            required(env,"MAIL_FROM"), env.getProperty("SMTP_STARTTLS", Boolean.class, true),
            env.getProperty("SMTP_ALLOW_INSECURE_LOCAL", Boolean.class, false));
    }
    private static String required(Environment e,String key) {
        String value=e.getProperty(key); if(value==null || value.isBlank()) throw new IllegalStateException("Configure "+key);
        return value;
    }
    static String optionalSecret(Environment e,String key) {
        try { String file=e.getProperty(key+"_FILE"); return file==null ? e.getProperty(key, "") : Files.readString(Path.of(file)).strip(); }
        catch(java.io.IOException ex) { throw new IllegalStateException("Não foi possível ler "+key+"_FILE"); }
    }
    private static String secret(Environment e,String key) {
        String v=optionalSecret(e,key); if(v.isBlank()) throw new IllegalStateException("Configure "+key+" ou "+key+"_FILE");
        if(!key.equals("DATABASE_PASSWORD") && v.length()<32) throw new IllegalStateException(key+" exige ao menos 32 caracteres aleatórios.");
        return v;
    }
}
