'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, CircleDashed, Copy, X } from 'lucide-react';
import { learningRequest } from '../../../lib/learning-client.mjs';
import PracticeSteps from './practice-steps';

const states = { ok: ['Certo', Check], missing: ['Falta', X], pending: ['Ainda não conferido', CircleDashed] };
const clock = iso => new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

/** Lista da conferência; o texto de cada item vem do servidor, e o que falta aponta a aula que ensina. */
function Checklist({ items }) {
  return <ul className="practice-items">{items.map(({ id, title, state, message, lesson }) => { const [label, Icon] = states[state]; return <li key={id} className={`is-${state}`}>
    <span className="practice-mark"><Icon size={17} aria-hidden="true" /></span>
    <div><strong>{title}</strong><span className="logic-sr-only">: {label}.</span>{message && <p>{message}</p>}
      {state === 'missing' && <Link href={lesson.path}>Rever aula {lesson.position}: {lesson.title}</Link>}</div>
  </li>; })}</ul>;
}

/** Prática de GitHub: o passo a passo e a entrega. Quem confere o repositório é o servidor. */
export default function GitHubPractice() {
  const [data, setData] = useState(null), [failed, setFailed] = useState(false), [revision, setRevision] = useState(0);
  const [link, setLink] = useState(''), [busy, setBusy] = useState(false), [problem, setProblem] = useState(''), [wait, setWait] = useState(0), [checked, setChecked] = useState(false), [copied, setCopied] = useState(false);
  function receive(value) { setData(value); setWait(value.waitSeconds); if (value.repository) setLink(value.repository); }
  useEffect(() => {
    const controller = new AbortController(); setFailed(false);
    learningRequest('/practices/github', undefined, controller.signal).then(receive).catch(error => { if (error.name !== 'AbortError') setFailed(true); });
    return () => controller.abort();
  }, [revision]);
  useEffect(() => { if (wait <= 0) return; const timer = setTimeout(() => setWait(value => value - 1), 1000); return () => clearTimeout(timer); }, [wait]);

  async function check(event) {
    event.preventDefault();
    if (!link.trim()) { setProblem('Cole o endereço do seu repositório.'); return; }
    setBusy(true); setProblem(''); setChecked(false);
    try { receive(await learningRequest('/practices/github/check', { repository: link })); setChecked(true); }
    catch (error) {
      if (error.details?.waitSeconds) setWait(error.details.waitSeconds);
      setProblem(error.details?.retryAt ? `${error.message} Tente de novo às ${clock(error.details.retryAt)}.` : error.code ? error.message : 'Não foi possível conferir agora. Verifique sua internet e tente de novo.');
    } finally { setBusy(false); }
  }
  async function copy() { try { await navigator.clipboard.writeText(data.code); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { setProblem('Não foi possível copiar. Selecione o código e copie.'); } }

  if (!data) return <p className="practice-loading" role={failed ? 'alert' : 'status'}>{failed ? <>Não foi possível abrir a prática. <button type="button" onClick={() => setRevision(value => value + 1)}>Tentar novamente</button></> : 'Abrindo a prática…'}</p>;
  const right = data.items.filter(item => item.state === 'ok').length, total = data.items.length;
  return <div className="practice">
    <PracticeSteps code={data.code} />
    <section className="logic-card practice-delivery" aria-labelledby="practice-title">
      <header><h2 id="practice-title">Sua entrega</h2><span>{right} de {total} itens</span></header>
      <div className="practice-body">
        <div className="practice-code"><p>Seu código, para o README.md</p><div><code>{data.code}</code><button type="button" onClick={copy}><Copy size={16} aria-hidden="true" /> {copied ? 'Copiado' : 'Copiar'}</button></div></div>
        {data.completed ? <div className="practice-done" role="status"><strong>Prática concluída!</strong><p>Seu repositório passou em todos os itens: <a href={data.repository} target="_blank" rel="noreferrer">{data.repository.replace('https://', '')}</a></p>
          <Link className="practice-next" href="/modulos/nivelamento">Ver meu avanço no mapa <ArrowRight size={18} aria-hidden="true" /></Link></div>
          : <form onSubmit={check} noValidate>
            <label htmlFor="practice-link">Endereço do repositório</label>
            <input id="practice-link" type="url" inputMode="url" autoComplete="off" spellCheck="false" maxLength={300} placeholder="https://github.com/seu-usuario/jogo" value={link} disabled={data.preview} aria-describedby="practice-hint" onChange={event => setLink(event.target.value)} />
            <p id="practice-hint">{data.preview ? 'Administradores veem a prática, mas não fazem entregas.' : 'Tente quantas vezes precisar, com um minuto entre elas.'}</p>
            <button type="submit" disabled={data.preview || busy || wait > 0}>{busy ? 'Conferindo no GitHub…' : wait > 0 ? `Conferir de novo em ${wait} s` : 'Conferir'}</button>
          </form>}
        {problem && <p className="practice-problem" role="alert">{problem}</p>}
        {checked && !data.completed && <p className="practice-result" role="status">{right === total - 1 ? 'Falta 1 item.' : `Faltam ${total - right} itens.`} Corrija, envie com <code>git push</code> e confira de novo.</p>}
        <Checklist items={data.items} />
      </div>
    </section>
  </div>;
}
