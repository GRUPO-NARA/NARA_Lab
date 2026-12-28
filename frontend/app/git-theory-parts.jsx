import GitTerminal from './git-terminal';

/** Exemplo de terminal nas Teorias de GitHub; more acrescenta outros comandos, cada um com sua resposta. */
export const Run = ({ command, output = [], error, more = [] }) => <GitTerminal label={`Exemplo no terminal: ${command}`} entries={[{ command, output, error }, ...more.map(([text, lines = []]) => ({ command: text, output: lines }))]} />;
/** Um comando por bloco: para que serve, um exemplo e o papel de cada parte. */
export const Command = ({ name, title, run, parts, children }) => <div className="git-command"><h3><code>{name}</code> {title}</h3><p>{children}</p>{run}{parts && <dl>{parts.map(([part, text]) => <div key={part}><dt><code>{part}</code></dt><dd>{text}</dd></div>)}</dl>}</div>;
