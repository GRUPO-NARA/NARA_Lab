package lab.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.env.StandardEnvironment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.support.JdbcTransactionManager;

/**
 * CLI offline de provisionamento: recebe JSON pela entrada padrão, nunca por argumento
 * ou endpoint. Executa com o ambiente do container e não inicia servidor HTTP/SMTP.
 * Invocação pelo PropertiesLauncher permite reutilizar as bibliotecas do JAR executável.
 */
public final class AdminBootstrap {
    private AdminBootstrap() {}
    public static void main(String[] args) {
        int status=0;
        try {
            if(args.length!=0) throw new AuthFailure(400,"INVALID_INPUT","Envie as credenciais somente pela entrada padrão.");
            byte[] payload=System.in.readNBytes(16385);
            if(payload.length>16384) throw new AuthFailure(400,"INVALID_INPUT","Entrada excede o limite permitido.");
            var input=new ObjectMapper().readValue(payload,AuthController.Register.class);
            if(input==null) throw new AuthFailure(400,"INVALID_INPUT","Credenciais não fornecidas.");
            var env=new StandardEnvironment();
            String url=env.getRequiredProperty("DATABASE_URL"); String user=env.getRequiredProperty("DATABASE_USER");
            String password=AuthSettings.optionalSecret(env,"DATABASE_PASSWORD");
            var source=new DriverManagerDataSource(url,user,password);
            java.sql.DriverManager.setLoginTimeout(10);
            var provisioning=new AdminProvisioning(new JdbcTemplate(source),new AuthConfiguration().passwordEncoder(),new JdbcTransactionManager(source));
            boolean created=provisioning.create(input);
            System.out.println(created ? "Conta administrativa criada. Faça login em /conta." : "Conta administrativa já existe e as credenciais conferem. Nenhuma alteração necessária.");
        } catch(AuthFailure error) {
            System.err.println(error.getMessage()); status=1;
        } catch(Exception error) {
            // Exceções de JSON/SQL podem conter entrada sensível: não imprimir detalhes nem stack trace.
            System.err.println("Não foi possível provisionar o administrador. Confira a entrada, o banco e as migrações."); status=1;
        }
        if(status!=0) System.exit(status);
    }
}
