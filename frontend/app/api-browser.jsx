function Page({ kind, body, address }) {
  if (kind === 'LOADING') return <p className="api-loading">Esperando a resposta…</p>;
  if (kind === 'OFFLINE') return <div className="api-offline"><strong>Não é possível acessar este site</strong><p>A conexão com {address.split(':')[0]} foi recusada.</p><code>{body}</code></div>;
  if (kind === 'DOCS') { return <div className="api-docs"><strong>FastAPI <small>0.1.0</small></strong>{body.split('\n').map(line => { const [method, route, ...name] = line.split(' '); return <p key={line} className={method === 'POST' ? 'is-post' : undefined}><b>{method}</b> <code>{route}</code> <span>{name.join(' ')}</span></p>; })}</div>; }
  return <pre>{body}</pre>;
}

/** Pedido com corpo, como na página /docs: a ficha enviada, com o trecho errado marcado, e a resposta. problem fora do corpo é o que falta nele. */
function Sent({ request: { method, path, body, problem }, page }) {
  const at = problem ? body.lastIndexOf(problem) : -1;
  return <div className="api-sent">
    <div className="api-docs"><p className="is-post"><b>{method}</b> <code>{path}</code> <span>Cadastrar Livro</span></p></div>
    <small>Corpo do pedido</small><pre>{at < 0 ? body : <>{body.slice(0, at)}<mark>{problem}</mark>{body.slice(at + problem.length)}</>}{problem && at < 0 && <> <mark>{problem}</mark></>}</pre>
    {page && <><small>Resposta {page.status && <Status {...page} />}</small><Page key={`${page.kind}-${page.status}`} {...page} /></>}
  </div>;
}
const Status = ({ status, reason }) => <b className={status < 400 ? 'is-good' : 'is-bad'}>{status} {reason}</b>;

/** Navegador com o endereço, o código da resposta e o que apareceu na página. Serve à simulação e à Teoria; children é a pergunta sobre o endereço, e value, o que o aluno já escolheu. */
export default function ApiBrowser({ state, children, value }) {
  const page = state?.browser, status = page?.status, sent = state?.request?.body ? state.request : null, address = sent && !children && page && !page.address.endsWith('/docs') ? 'pedido de um aplicativo' : children ? `127.0.0.1:8000${value?.address || '/…'}` : page?.address || 'nenhum endereço aberto';
  return <div className="api-browser">
    <p className="api-address"><span aria-hidden="true">●</span><code>{address}</code>{!children && !sent && status && <Status {...page} />}</p>
    <div className="api-page">{children || (sent ? <Sent request={sent} page={page} /> : page ? <Page key={`${page.kind}-${page.address}-${status}`} {...page} /> : <p className="api-loading">{state?.open ? 'O servidor está ligado. Falta pedir uma página.' : 'A resposta da API vai aparecer aqui.'}</p>)}</div>
  </div>;
}
