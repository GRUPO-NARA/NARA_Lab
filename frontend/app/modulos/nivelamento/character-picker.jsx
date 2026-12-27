'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { people } from '../../room-motion.mjs';
import { drawAnother } from './journey-model.mjs';

const art = id => `/scenarios/people/${id}.webp`;
/** Escolha do personagem; existe só enquanto está aberta. Fechar sem confirmar mantém o atual (ou a sugestão, na primeira visita). */
export default function CharacterPicker({ mode, current, onChoose, onClose }) {
  const dialog = useRef(null), title = useRef(null);
  const [choice, setChoice] = useState(current), [busy, setBusy] = useState(false), [error, setError] = useState('');
  // Fechar antes de sair da página devolve o foco ao botão que abriu a janela.
  useLayoutEffect(() => { const element = dialog.current; element.showModal(); title.current.focus(); return () => element.close(); }, []);
  async function confirm(event) {
    event.preventDefault(); if (busy) return; setBusy(true); setError('');
    try { await onChoose(choice); } catch (e) { setError(e instanceof TypeError ? 'Não foi possível salvar. Confira sua conexão e tente novamente.' : e.message); setBusy(false); }
  }
  const person = people.find(item => item.id === choice);
  return <dialog ref={dialog} className="nivel-picker" aria-labelledby="picker-title" onClose={() => { if (!dialog.current?.open) onClose(); }} onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
    <form onSubmit={confirm}>
      <h2 id="picker-title" ref={title} tabIndex={-1}>Quem vai percorrer o mapa com você?</h2>
      <p>{mode === 'first' ? 'Sorteamos um personagem. Fique com ele ou escolha outro.' : 'Trocar de personagem não muda seu progresso.'}</p>
      <div className="nivel-chosen" aria-hidden="true"><Image key={choice} src={art(choice)} width={300} height={300} alt="" unoptimized /><strong>{person.name}</strong></div>
      <fieldset><legend className="nivel-sr">Personagens</legend>{people.map(item => <label key={item.id}>
        <input type="radio" name="character" value={item.id} checked={choice === item.id} onChange={() => setChoice(item.id)} />
        <Image src={art(item.id)} width={300} height={300} alt="" unoptimized /><span>{item.name}</span></label>)}</fieldset>
      {error && <p className="nivel-notice" role="alert">{error}</p>}
      <footer>{mode === 'change' && <button type="button" disabled={busy} onClick={onClose}>Cancelar</button>}
        <button type="button" disabled={busy} onClick={() => setChoice(drawAnother(people, choice))}>Sortear outro</button>
        <button className="is-primary" disabled={busy}>{busy ? 'Salvando…' : mode === 'first' ? 'Começar' : 'Salvar'}</button></footer>
    </form>
  </dialog>;
}
