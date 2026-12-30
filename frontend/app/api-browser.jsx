function Page({ kind, body, address }) {
  if (kind === 'LOADING') return <p className="api-loading">Esperando a resposta…</p>;
  if (kind === 'OFFLINE') return <div className="api-offline"><strong>Não é possível acessar este site</strong><p>A conexão com {address.split(':')[0]} foi recusada.</p><code>{body}</code></div>;
  if (kind === 'DOCS') { const [method, route, ...name] = body.split(' '); return <div className="api-docs"><strong>FastAPI <small>0.1.0</small></strong><p><b>{method}</b> <code>{route}</code> <span>{name.join(' ')}</span></p></div>; }
  return <pre>{body}</pre>;
}

/** Navegador com o endereço, o código da resposta e o que apareceu na página. Serve à simulação e à Teoria; children é a pergunta sobre o endereço, e value, o que o aluno já escolheu. */
export default function ApiBrowser({ state, children, value }) {
  const page = state?.browser, status = page?.status, address = children ? `127.0.0.1:8000${value?.address || '/…'}` : page?.address || 'nenhum endereço aberto';
  return <div className="api-browser">
    <p className="api-address"><span aria-hidden="true">●</span><code>{address}</code>{!children && status && <b className={status < 400 ? 'is-good' : 'is-bad'}>{status} {page.reason}</b>}</p>
    <div className="api-page">{children || (page ? <Page key={`${page.kind}-${page.address}-${status}`} {...page} /> : <p className="api-loading">{state?.open ? 'O servidor está ligado. Falta pedir uma página.' : 'A resposta da API vai aparecer aqui.'}</p>)}</div>
  </div>;
}
