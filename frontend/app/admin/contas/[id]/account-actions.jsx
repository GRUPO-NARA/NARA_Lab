'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

/** Suspender e reativar pedem senha e motivo; encerrar sessões pede apenas confirmação. */
export default function AccountActions({ id, name, suspended, isProtected, sessions }) {
  const router = useRouter();
  const dialog = useRef(null);
  const [action, setAction] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [feedback, setFeedback] = useState('');
  useEffect(() => { if (action) dialog.current?.showModal(); else if (dialog.current?.open) dialog.current.close(); }, [action]);
  const open = value => { setError(''); setFeedback(''); setAction(value); };
  async function submit(event) {
    event.preventDefault(); const body = action.confirm ? Object.fromEntries(new FormData(event.currentTarget)) : {};
    setBusy(true); setError('');
    try {
      const prepared = await fetch('/api/auth/csrf', { cache: 'no-store' });
      const { csrfToken, message } = await prepared.json();
      if (!prepared.ok) throw new Error(message);
      const response = await fetch(`/api/admin/accounts/${id}/${action.path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken }, body: JSON.stringify(body) });
      if (response.status === 401) { window.location.assign('/conta?next=%2Fadmin%2Fcontas'); return; }
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setAction(null); setFeedback(data.message); router.refresh();
    } catch (e) { setError(e.message || 'Não foi possível concluir. Tente novamente.'); }
    finally { setBusy(false); }
  }
  const suspend = { path: 'suspend', confirm: true, title: `Suspender ${name}?`, text: 'As sessões abertas serão encerradas agora. O progresso e as notas serão mantidos.', button: 'Suspender conta' };
  const reactivate = { path: 'reactivate', confirm: true, title: `Reativar ${name}?`, text: 'A pessoa poderá entrar novamente e continuar de onde parou.', button: 'Reativar conta' };
  return <>
    {feedback && <p className="admin-feedback" role="status">{feedback}</p>}
    {isProtected ? <p className="admin-empty">Contas administrativas são apenas exibidas: não podem ser alteradas por esta área.</p>
      : <button className={suspended ? 'admin-primary' : 'admin-danger'} onClick={() => open(suspended ? reactivate : suspend)}>{suspended ? 'Reativar conta' : 'Suspender conta'}</button>}
    <section className="admin-block" aria-labelledby="sessions-title">
      <div className="admin-block-top"><h2 id="sessions-title">Sessões abertas</h2>
        {!isProtected && sessions.length > 1 && <button className="admin-secondary" onClick={() => open({ path: 'sessions/end-all', title: 'Encerrar todas as sessões?', text: 'A pessoa precisará entrar novamente em todos os dispositivos.', button: 'Encerrar todas' })}>Encerrar todas</button>}</div>
      {sessions.length === 0 ? <p className="admin-empty">Nenhuma sessão aberta.</p> : <ul className="admin-sessions">{sessions.map(s => <li key={s.id}>
        <span>Iniciada em {s.started}<small>Válida até {s.expires}</small></span>
        {!isProtected && <button className="admin-secondary" aria-label={`Encerrar sessão iniciada em ${s.started}`} onClick={() => open({ path: `sessions/${s.id}/end`, title: 'Encerrar esta sessão?', text: `Sessão iniciada em ${s.started}. A pessoa precisará entrar novamente nesse dispositivo.`, button: 'Encerrar sessão' })}>Encerrar</button>}
      </li>)}</ul>}
    </section>
    <dialog ref={dialog} className="admin-dialog" aria-labelledby="action-title" onCancel={event => { event.preventDefault(); if (!busy) setAction(null); }}>
      {action && <form onSubmit={submit}><fieldset disabled={busy}>
        <h2 id="action-title">{action.title}</h2><p>{action.text}</p>
        {action.confirm && <>
          <label>Motivo<textarea name="reason" required maxLength={500} rows={3} aria-describedby="reason-hint" /></label><small id="reason-hint">Anotação interna. Não é enviada ao estudante.</small>
          <label>Sua senha de administrador<input name="password" type="password" autoComplete="current-password" required maxLength={128} /></label>
        </>}
        {error && <p className="admin-error" role="alert">{error}</p>}
        <div><button type="button" className="admin-secondary" onClick={() => setAction(null)}>Cancelar</button><button type="submit" className={action.path === 'reactivate' ? 'admin-primary' : 'admin-danger'}>{busy ? 'Aguarde…' : action.button}</button></div>
      </fieldset></form>}
    </dialog>
  </>;
}
