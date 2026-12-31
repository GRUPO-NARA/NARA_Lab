package lab;

import java.util.ArrayList;
import java.util.List;

import io.swagger.v3.oas.annotations.media.Schema;

/** Peças comuns das aulas de FastAPI: terminal, navegador e pessoas da biblioteca, no formato do FastAPI 0.170. */
final class LibraryOutput {
    static final String HOST = "127.0.0.1:8000";
    static final List<String> START = List.of(" ⚡️ Starting FastAPI in development mode", " 🌐 Server started at http://" + HOST, "    Documentation at http://" + HOST + "/docs", "INFO:     Application startup complete.");
    static final String RELOADING = "WARNING:  WatchFiles detected changes in 'main.py'. Reloading...", READY = "INFO:     Application startup complete.";

    private LibraryOutput() {}

    @Schema(description = "Um comando e as linhas que o servidor escreveu até esta etapa.")
    record ServerCommand(String command, List<String> output, boolean error) {}

    @Schema(description = "O que o navegador mostra. status nulo quer dizer que ainda não houve resposta; em OFFLINE, que não há servidor.")
    record BrowserView(@Schema(allowableValues = {"LOADING", "JSON", "DOCS", "OFFLINE"}) String kind, String address,
                       @Schema(types = {"integer", "null"}) Integer status, @Schema(types = {"string", "null"}) String reason, @Schema(types = {"string", "null"}) String body) {}

    @Schema(description = "visitor é quem pede; clerk é a API, e só existe com o servidor ligado.")
    record LibraryPerson(String person, String place, @Schema(types = {"string", "null"}) String carry) {}

    /** Linha que o servidor escreve a cada pedido; o número depois do endereço muda a cada conexão. */
    static String access(int port, String path, String status) { return access(port, "GET", path, status); }

    static String access(int port, String method, String path, String status) { return "INFO:     127.0.0.1:" + port + " - \"" + method + " " + path + " HTTP/1.1\" " + status; }

    static List<String> with(List<String> lines, String... more) {
        var all = new ArrayList<>(lines);
        all.addAll(List.of(more));
        return all;
    }

    static BrowserView loading(String path) { return new BrowserView("LOADING", HOST + path, null, null, null); }

    static BrowserView json(String path, int status, String reason, String body) { return new BrowserView("JSON", HOST + path, status, reason, body); }

    static LibraryPerson visitor(String place, String carry) { return new LibraryPerson("visitor", place, carry); }

    static LibraryPerson clerk(String place, String carry) { return new LibraryPerson("clerk", place, carry); }
}
