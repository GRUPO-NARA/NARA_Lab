package lab.auth;

import java.time.Clock;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import jakarta.mail.Message;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeBodyPart;
import jakarta.mail.internet.MimeMultipart;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

/**
 * Mensagens de conta em texto e HTML. Não usa links nem imagens remotas: o usuário digita o código
 * na página em que fez o pedido, e o assunto nunca contém o código.
 */
@Component
@ConditionalOnProperty(name="nara.auth.enabled",havingValue="true")
public class AccountMail {
    /** O cadastro ainda não confirmado não recebe saudação nominal: o nome foi digitado por um desconhecido. */
    enum Kind {
        VERIFY("NARA Lab: confirme seu e-mail","Confirme seu e-mail",false,
            "Recebemos um cadastro no NARA Lab com este endereço. Digite o código abaixo na página de confirmação para ativar a conta.",
            List.of(),
            "Ignore este e-mail. Sem o código, a conta não será ativada."),
        RESET("NARA Lab: redefinição de senha","Redefina sua senha",true,
            "Recebemos um pedido para redefinir a senha da sua conta no NARA Lab. Volte à página em que você fez o pedido e digite o código abaixo junto com a nova senha.",
            List.of("Todos os dispositivos conectados à sua conta serão desconectados.","Seu progresso e suas notas serão mantidos.","Você entrará novamente usando a nova senha."),
            "Ignore este e-mail: sua senha continua a mesma. Não compartilhe o código com ninguém."),
        ADMIN_LOGIN("NARA Lab: código de acesso administrativo","Confirme seu acesso",true,
            "Recebemos um pedido de acesso à área administrativa do NARA Lab. Use o código abaixo para concluir a entrada.",
            List.of(),
            "Não compartilhe este código. Alguém pode saber sua senha: acesse o NARA Lab e troque-a agora."),
        /** Avisos da gestão de contas: sem código e sem o motivo, que é anotação interna. */
        SUSPENDED("NARA Lab: sua conta foi suspensa","Sua conta foi suspensa",true,
            "O acesso à sua conta no NARA Lab foi suspenso e os dispositivos conectados foram desconectados. Seu progresso e suas notas foram mantidos.",
            List.of(),
            "Fale com a equipe responsável pelo NARA Lab para entender a suspensão ou pedir a reativação."),
        REACTIVATED("NARA Lab: sua conta foi reativada","Sua conta foi reativada",true,
            "O acesso à sua conta no NARA Lab foi liberado. Entre com seu e-mail e senha para continuar de onde parou: seu progresso e suas notas foram mantidos.",
            List.of(),
            "Se você não consegue entrar, use a opção “Esqueci minha senha” na página de acesso.");
        final String subject,title,intro,warning; final boolean named; final List<String> after;
        Kind(String subject,String title,boolean named,String intro,List<String> after,String warning) {
            this.subject=subject;this.title=title;this.named=named;this.intro=intro;this.after=after;this.warning=warning;
        }
    }
    private static final String VALIDITY="Ele vale por 10 minutos e só pode ser usado uma vez.";
    private static final String AFTER="Depois de salvar a nova senha:";
    private static final String FOOTER="Mensagem automática. Nunca pediremos este código por telefone, mensagem ou e-mail.";
    private static final String NOTICE_FOOTER="Mensagem automática. Nunca pedimos sua senha por telefone, mensagem ou e-mail.";
    private static final DateTimeFormatter WHEN=DateTimeFormatter.ofPattern("dd/MM/yyyy 'às' HH'h'mm").withZone(ZoneId.of("America/Sao_Paulo"));
    private final JavaMailSender sender; private final AuthSettings settings; private final Clock clock;
    public AccountMail(JavaMailSender sender,AuthSettings settings,Clock clock){this.sender=sender;this.settings=settings;this.clock=clock;}

    /** Avisos usam código nulo e omitem as partes que só fazem sentido para quem precisa digitá-lo. */
    void send(Kind kind,String name,String email,String code) {
        String greeting=kind.named ? "Olá, "+name.replaceAll("\\s+"," ").strip()+"." : "Olá.";
        String when=(code==null ? "Alteração feita em " : "Pedido feito em ")+WHEN.format(clock.instant())+" (horário de Brasília).";
        try {
            var body=new MimeMultipart("alternative");
            body.addBodyPart(part(text(kind,greeting,when,code),"plain")); body.addBodyPart(part(html(kind,greeting,when,code),"html"));
            var message=sender.createMimeMessage();
            message.setFrom(new InternetAddress(settings.mailFrom())); message.setRecipient(Message.RecipientType.TO,new InternetAddress(email));
            message.setSubject(kind.subject,"UTF-8"); message.setSentDate(java.util.Date.from(clock.instant())); message.setContent(body);
            sender.send(message);
        } catch(MessagingException | org.springframework.mail.MailException ex) {
            throw new AuthFailure(503,"EMAIL_UNAVAILABLE","Não foi possível enviar o código. Aguarde e solicite o reenvio.");
        }
    }
    private static MimeBodyPart part(String content,String subtype) throws MessagingException {
        var part=new MimeBodyPart(); part.setText(content,"UTF-8",subtype); return part;
    }
    private static String text(Kind kind,String greeting,String when,String code) {
        var after=kind.after.isEmpty() ? "" : AFTER+"\n- "+String.join("\n- ",kind.after)+"\n\n";
        String block=code==null ? "" : code+"\n\n"+VALIDITY+"\n\n";
        return greeting+"\n\n"+kind.intro+"\n\n"+block+after+when+"\n\n"+question(code)+" "+kind.warning+"\n\nEquipe NARA Lab\n"+footer(code)+"\n";
    }
    private static String question(String code) { return code==null ? "Dúvidas?" : "Não foi você?"; }
    private static String footer(String code) { return code==null ? NOTICE_FOOTER : FOOTER; }
    /** Tabelas e estilos embutidos: leitores de e-mail não aplicam folhas de estilo de forma confiável. */
    private static String html(Kind kind,String greeting,String when,String code) {
        String after=kind.after.isEmpty() ? "" : "<p style=\"margin:0 0 6px;font-weight:700\">"+AFTER+"</p><ul style=\"margin:0 0 22px;padding-left:20px;color:#605548\"><li>"
            +String.join("</li><li>",kind.after)+"</li></ul>";
        String block=code==null ? "" : "<p style=\"margin:0 0 12px;padding:18px;background:#fff6e0;border:1px solid #f3a400;text-align:center;font-family:'Courier New',monospace;font-size:32px;font-weight:700;letter-spacing:8px\">"
            +code+"</p><p style=\"margin:0 0 22px;color:#605548\">"+VALIDITY+"</p>";
        String preview=code==null ? "Abra a mensagem para ver os detalhes." : "Abra a mensagem para ver o código e as orientações de segurança. Ele vale por 10 minutos.";
        return """
            <!doctype html>
            <html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>{title}</title></head>
            <body style="margin:0;background:#f6f1e8;color:#211b14;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6">
            <div style="display:none;max-height:0;overflow:hidden">{preview}</div>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 14px">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e1d8ca">
            <tr><td style="padding:18px 28px;background:#211b14;color:#ffffff;border-bottom:4px solid #f3a400;font-weight:700;letter-spacing:2px">NARA LAB</td></tr>
            <tr><td style="padding:28px">
            <h1 style="margin:0 0 18px;font-size:24px;line-height:1.25">{title}</h1>
            <p style="margin:0 0 12px">{greeting}</p>
            <p style="margin:0 0 22px">{intro}</p>
            {block}{after}<p style="margin:0 0 22px;color:#605548;font-size:14px">{when}</p>
            <p style="margin:0;padding:14px 16px;background:#f6f1e8;border-left:4px solid #995600"><strong>{question}</strong> {warning}</p>
            </td></tr>
            <tr><td style="padding:18px 28px;border-top:1px solid #e1d8ca;color:#605548;font-size:13px">Equipe NARA Lab<br>{footer}</td></tr>
            </table></td></tr></table></body></html>
            """.replace("{title}",kind.title).replace("{intro}",kind.intro).replace("{block}",block).replace("{preview}",preview).replace("{question}",question(code)).replace("{after}",after)
            .replace("{when}",when).replace("{warning}",kind.warning).replace("{footer}",footer(code))
            .replace("{greeting}",HtmlUtils.htmlEscape(greeting,"UTF-8"));
    }
}
