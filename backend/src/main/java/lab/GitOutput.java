package lab;

import java.util.ArrayList;
import java.util.List;

import io.swagger.v3.oas.annotations.media.Schema;

/** Respostas do terminal comuns às aulas de GitHub, montadas no formato do Git 2.43. Nenhum comando é executado. */
final class GitOutput {
    private GitOutput() {}

    @Schema(description = "Um comando e a resposta do Git. A resposta vazia é normal: vários comandos não dizem nada quando dão certo.")
    record Entry(String command, List<String> output, boolean error) {}

    static Entry entry(String command, String... output) { return new Entry(command, List.of(output), false); }

    static Entry failure(String command, String... output) { return new Entry(command, List.of(output), true); }

    /** Resposta do git status para os arquivos preparados, mudados e novos; committed diz se já existe algum commit. */
    static Entry status(boolean committed, List<String> staged, List<String> changed, List<String> fresh) {
        var output = new ArrayList<>(List.of("On branch main"));
        if (!committed) output.addAll(List.of("", "No commits yet", ""));
        if (!staged.isEmpty()) section(output, "Changes to be committed:", List.of(committed ? "(use \"git restore --staged <file>...\" to unstage)" : "(use \"git rm --cached <file>...\" to unstage)"), committed ? "modified:   " : "new file:   ", staged);
        if (!changed.isEmpty()) section(output, "Changes not staged for commit:", List.of("(use \"git add <file>...\" to update what will be committed)", "(use \"git restore <file>...\" to discard changes in working directory)"), "modified:   ", changed);
        if (!fresh.isEmpty()) section(output, "Untracked files:", List.of("(use \"git add <file>...\" to include in what will be committed)"), "", fresh);
        if (staged.isEmpty()) output.add(!changed.isEmpty() ? "no changes added to commit (use \"git add\" and/or \"git commit -a\")"
            : fresh.isEmpty() ? "nothing to commit, working tree clean" : "nothing added to commit but untracked files present (use \"git add\" to track)");
        return new Entry("git status", output, false);
    }

    private static void section(List<String> output, String title, List<String> hints, String prefix, List<String> names) {
        output.add(title);
        for (String hint : hints) output.add("  " + hint);
        for (String name : names) output.add("        " + prefix + name); // o Git usa uma tabulação, que ocupa oito colunas
        output.add("");
    }
}
