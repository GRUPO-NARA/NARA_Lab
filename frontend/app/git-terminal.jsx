'use client';

import { useEffect, useRef } from 'react';

/** Separa o comando do Git e os textos entre aspas, como nos editores de código. */
const pieces = command => command.split(/("[^"]*"?|^git [\w-]+|^[\w-]+)/).filter(Boolean).map(text => ({ text, kind: text.startsWith('"') ? 'text' : /^\w/.test(text) ? 'command' : '' }));

/** Linhas que o Git pinta: verde para o que está preparado ou entrou, vermelho para o que não está ou saiu. */
function tones(output) {
  let tone = '';
  const diff = output.findIndex(line => line.startsWith('diff --git'));
  if (diff >= 0) return output.map((line, index) => index < diff ? '' : /^(diff|index|---|\+\+\+|@@)/.test(line) ? 'is-note' : line.startsWith('-') ? 'is-pending' : line.startsWith('+') ? 'is-staged' : '');
  return output.map(line => {
    if (/^Changes to be committed/.test(line)) tone = 'is-staged'; else if (/^(Changes not staged|Untracked files|Unmerged paths)/.test(line)) tone = 'is-pending';
    return /^ {8}\S/.test(line) ? tone : /^(fatal|error|CONFLICT|SyntaxError|ERROR|remote: (Invalid|Repository not)| ! \[rejected\]|\*\*\*|Author identity)/.test(line) ? 'is-fatal' : /HTTP\/1\.1" [45]/.test(line) ? 'is-pending' : /HTTP\/1\.1" 2/.test(line) ? 'is-staged' : '';
  });
}

/**
 * Terminal com os comandos já digitados e as respostas do Git, em inglês, como aparecem de verdade. Serve à simulação e à Teoria, e também ao servidor das aulas de FastAPI.
 * children é o que fica na linha atual; com follow, a rolagem acompanha o último comando.
 */
export default function GitTerminal({ entries, children, follow, label = 'Terminal' }) {
  const box = useRef(null), last = entries.length - 1;
  useEffect(() => { if (follow) box.current.scrollTop = box.current.scrollHeight; }, [follow, entries.length, last, children]);
  return <div ref={box} className={`git-terminal ${follow ? 'is-follow' : ''}`} role="region" aria-label={label} tabIndex={follow ? 0 : undefined}>
    {entries.map(({ command, output, error }, index) => { const colors = tones(output); return <div key={index} className={follow && index === last ? 'is-current' : ''}>
      <p><span aria-hidden="true">$ </span><code>{pieces(command).map((part, i) => part.kind ? <span key={i} className={`is-${part.kind}`}>{part.text}</span> : part.text)}</code></p>
      {output.length > 0 && <pre className={error ? 'has-error' : ''}>{output.map((line, i) => <span key={i} className={colors[i]}>{line}{'\n'}</span>)}</pre>}
    </div>; })}
    {children}
  </div>;
}
