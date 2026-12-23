'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { loginDestination, isAdmin } from '../lib/access-policy.mjs';

const titles = { login: 'Entrar na plataforma', register: 'Criar sua conta', verify: 'Confirmar e-mail', forgot: 'Recuperar acesso', reset: 'Definir nova senha', change: 'Alterar senha', admin: 'Confirmar acesso administrativo' };
const passwordHint = 'De 8 a 128 caracteres, com letras, números e um símbolo.';

/** Formulários acessíveis; nenhuma credencial é persistida no armazenamento do navegador. */
export default function AccountPanel({ next }) {
  const [mode, setMode] = useState('login');
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/auth/me', { cache: 'no-store', signal: controller.signal }).then(async response => {
      const data = await response.json();
      if (response.ok) setUser(data.user);
      else if (response.status !== 401) setFeedback({ error: true, message: data.message });
    }).catch(error => { if (error.name !== 'AbortError') setFeedback({ error: true, message: 'Não foi possível verificar sua sessão.' }); })
      .finally(() => { if (!controller.signal.aborted) setChecking(false); });
    return () => controller.abort();
  }, []);
  function navigate(next) { setMode(next); setFeedback(null); }
  /** O token CSRF é de proteção da requisição e não contém identidade nem JWT. */
  async function send(action, body) {
    const prepared = await fetch('/api/auth/csrf', { cache: 'no-store' });
    const csrf = await prepared.json();
    if (!prepared.ok) throw new Error(csrf.message);
    const response = await fetch(`/api/auth/${action}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf.csrfToken }, body: JSON.stringify(body)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Não foi possível concluir.');
    return data;
  }
  async function submit(event) {
    event.preventDefault(); const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    const actions = { login: 'login', register: 'register', verify: 'verify-email', forgot: 'forgot-password', reset: 'reset-password', change: 'change-password', admin: 'verify-admin-login' };
    setBusy(true); setFeedback(null);
    try {
      const data = await send(actions[mode], body);
      form.reset();
      if (data.mfaRequired) { setMode('admin'); return; }
      if (mode === 'login' || mode === 'admin') { window.location.assign(loginDestination(data.user, next)); return; }
      else {
        if (mode === 'register') setMode('verify');
        if (mode === 'forgot') setMode('reset');
        if (['verify', 'reset', 'change'].includes(mode)) { setMode('login'); if (mode === 'change') setUser(null); }
        setFeedback({ message: data.message });
      }
    } catch (error) { setFeedback({ error: true, message: error.message }); }
    finally { setBusy(false); }
  }
  async function signOut(all) {
    setBusy(true); setFeedback(null);
    try { const data = await send(all ? 'logout-all' : 'logout', {}); setUser(null); setMode('login'); setFeedback({ message: data.message }); }
    catch (error) { setFeedback({ error: true, message: error.message }); }
    finally { setBusy(false); }
  }
  async function resendAdmin() {
    setBusy(true); setFeedback(null);
    try { const data = await send('resend-admin-code', {}); setFeedback({ message: data.message }); }
    catch (error) { setFeedback({ error: true, message: error.message }); }
    finally { setBusy(false); }
  }
  async function resend(event) {
    const form = event.currentTarget.closest('form');
    const email = form.elements.email;
    if (!email.reportValidity()) return;
    setBusy(true); setFeedback(null);
    try { const data = await send('resend-verification', { email: email.value }); setFeedback({ message: data.message }); }
    catch (error) { setFeedback({ error: true, message: error.message }); }
    finally { setBusy(false); }
  }
  return <section className="account-card" aria-label="Acesso à conta" aria-busy={checking || busy}>
    {checking ? <p role="status">Verificando sua sessão…</p> : <>
      {user && mode !== 'change' ? <>
        <span className="account-kicker">SESSÃO ATIVA</span><h2>Olá, {user.name}.</h2><p>{user.email}</p>
        <Link className="account-primary" href={loginDestination(user, next)}>{next ? 'Continuar para o destino' : isAdmin(user) ? 'Acessar administração' : 'Explorar simulações'}</Link>
        <button className="account-secondary" disabled={busy} onClick={() => navigate('change')}>Alterar senha</button>
        <button className="account-secondary" disabled={busy} onClick={() => signOut(false)}>Sair desta sessão</button>
        <button className="account-link" disabled={busy} onClick={() => signOut(true)}>Sair de todos os dispositivos</button>
      </> : <>
        <span className="account-kicker">APRENDA NO SEU RITMO</span><h2>{titles[mode]}</h2>
        {['verify', 'reset', 'admin'].includes(mode) ? <p>Digite o código de seis dígitos enviado ao seu e-mail. Ele vale por dez minutos.</p> : null}
        <form key={mode} onSubmit={submit}>
          <fieldset disabled={busy}>
            {mode === 'register' ? <label>Nome<input name="name" autoComplete="name" required maxLength={120} /></label> : null}
            {!['change', 'admin'].includes(mode) ? <label>E-mail<input name="email" type="email" autoComplete="email" required maxLength={254} /></label> : null}
            {['verify', 'reset', 'admin'].includes(mode) ? <label>Código de confirmação<input name="code" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}" maxLength={6} /></label> : null}
            {mode === 'change' ? <label>Senha atual<input name="currentPassword" type="password" autoComplete="current-password" required maxLength={128} /></label> : null}
            {['login', 'register', 'reset', 'change'].includes(mode) ? <label>{mode === 'login' ? 'Senha' : 'Nova senha'}
              <input name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={mode === 'login' ? 1 : 8} maxLength={128} aria-describedby={mode !== 'login' ? 'password-hint' : undefined} />
            </label> : null}
            {['register', 'reset', 'change'].includes(mode) ? <small id="password-hint">{passwordHint}</small> : null}
            <button className="account-primary" type="submit">{busy ? 'Aguarde…' : { login: 'Entrar', register: 'Criar conta', verify: 'Confirmar e-mail', forgot: 'Enviar código', reset: 'Salvar nova senha', change: 'Alterar senha e sair', admin: 'Confirmar acesso' }[mode]}</button>
            {mode === 'verify' ? <button type="button" className="account-link" onClick={resend}>Reenviar código</button> : null}
            {mode === 'admin' ? <button type="button" className="account-link" onClick={resendAdmin}>Reenviar código</button> : null}
          </fieldset>
        </form>
        <div className="account-actions">
          {mode === 'login' ? <><button onClick={() => navigate('register')} disabled={busy}>Criar conta</button><button onClick={() => navigate('forgot')} disabled={busy}>Esqueci minha senha</button><button onClick={() => navigate('verify')} disabled={busy}>Já tenho um código de confirmação</button></> : <button disabled={busy} onClick={() => navigate('login')}>{user ? 'Voltar à conta' : 'Voltar para entrar'}</button>}
        </div>
      </>}
    </>}
    {feedback ? <p className={`account-feedback ${feedback.error ? 'is-error' : ''}`} role={feedback.error ? 'alert' : 'status'}>{feedback.message}</p> : null}
  </section>;
}
