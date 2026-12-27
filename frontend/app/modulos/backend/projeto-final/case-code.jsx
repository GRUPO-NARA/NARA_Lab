const token = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("[^"\n]*")|(@\w+)|\b(class|record|interface|enum|public|private|protected|static|final|void|return|new|if|throw|throws|extends|this|super|int|boolean|true|false|null)\b/g;
const kinds = ['comment', 'string', 'annotation', 'keyword'];

/** Colore o Java com elementos React; o texto do código nunca é tratado como HTML. */
export function highlight(code) {
  const parts = []; let last = 0;
  for (const match of code.matchAll(token)) {
    if (match.index > last) parts.push(code.slice(last, match.index));
    parts.push(<span key={match.index} className={`case-${kinds[match.slice(1).findIndex(Boolean)]}`}>{match[0]}</span>);
    last = match.index + match[0].length;
  }
  parts.push(code.slice(last)); return parts;
}
export default function CaseCode({ code, label }) {
  return <pre className="case-code" tabIndex={0} role="group" aria-label={label || 'Código Java'}><code>{highlight(code)}</code></pre>;
}
