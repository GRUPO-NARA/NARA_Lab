'use client';

import { simulationFetch } from './lib/simulation-fetch.mjs';

import { useEffect, useState } from 'react';
import MotionReveal from './motion-reveal';
import BackendSimulationHeading from './backend-simulation-heading';
import BackendLearningContext from './backend-learning-context';
import BackendTheory from './backend-theory';
import useBackendQuizAccess from './use-backend-quiz-access';
import useSimulationPlayback from './use-simulation-playback';
import ApiBridgeRoom from './api-bridge-room';
import { chooseBridgePerson, bridgeDuration } from './api-bridge-scene.mjs';

const defaults = { studentId: '1', failure: 'none', speed: '1', level: 'basic' };
const choices = { studentId: ['1', '2', '3', '99'], failure: ['none', 'wrong-route', 'service-unavailable'], speed: ['0.5', '1', '1.5', '2'], level: ['basic', 'technical'] };
const storageKey = 'nara-lab.backend.api-bridge.settings.v1';
const pretty = value => JSON.stringify(value, null, 2);
const sample = `// Trecho didático do Controller do CCT. Imports e serviço omitidos.
@GetMapping("/api/horarios")
public ResponseEntity<HorarioSaida> consultar(@RequestParam long alunoId) {
    // O serviço busca o horário; o tratamento de erros define 404 ou 503.
    return ResponseEntity.ok(service.buscarHorario(alunoId));
}

record HorarioSaida(long alunoId, String disciplina,
                   String sala, String horario) {}`;

export default function ApiBridgeSimulator() {
  const [settings, setSettings] = useState(defaults), [execution, setExecution] = useState(null);
  const [person, setPerson] = useState({ id: 'bruno-raphael', name: 'Bruno Raphael' });
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [configTab, setConfigTab] = useState('Entrada'), [detail, setDetail] = useState('HTTP');
  const steps = execution?.steps || [];
  const playback = useSimulationPlayback(steps, settings.speed, undefined, bridgeDuration);
  const { step, cursor, playing, last, jump, reset, pause, toggle } = playback;
  const unlocked = useBackendQuizAccess(playback.completed);
  const state = step?.state;
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (saved && typeof saved === 'object') setSettings(Object.fromEntries(Object.entries(choices).map(([key, values]) => [key, values.includes(saved[key]) ? saved[key] : defaults[key]])));
    } catch { /* Preferências inválidas não impedem a aula. */ }
  }, []);
  function update(key, value) { setSettings(current => ({ ...current, [key]: value })); setNotice(''); }
  async function run(event) {
    event.preventDefault(); if (busy) return;
    pause(); setBusy(true); setError(''); setNotice('');
    try {
      const response = await simulationFetch('/api/http-bridge/simulations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ studentId: Number(settings.studentId), failure: settings.failure }) });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw Error(`A API do simulador recusou a configuração (HTTP ${response.status}). Esse erro não é a resposta do CCT ilustrado.`);
      if (!data?.steps?.length || !data.simulatedResponse) throw Error('O simulador retornou uma sequência inválida.');
      setPerson(current => chooseBridgePerson(current.id)); setExecution(data); reset(true);
    } catch (problem) { setError(problem instanceof TypeError ? 'Não foi possível acessar o backend do simulador. Verifique o servidor; isso não é a falha de serviço ilustrada na aula.' : problem.message); }
    finally { setBusy(false); }
  }
  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(settings)); setNotice('Preferências salvas. O personagem, a execução e o quiz não são salvos.'); }
    catch { setNotice('Não foi possível salvar neste navegador.'); }
  }
  return <>
    <BackendSimulationHeading scenario="api" title="API e comunicação HTTP" eyebrow="Backend · Uma ponte até o CCT" description="Prepare o contrato da API e acompanhe a consulta de sala e horário, da casa ao CCT e de volta." unlocked={unlocked} onOpen={pause} />
    <div className="school-simulation-grid api-bridge-grid">
      <MotionReveal as="section" className="school-stage" aria-labelledby="api-bridge-stage-title">
        <div className="school-panel-bar"><h2 id="api-bridge-stage-title">Casa → API → CCT</h2><span className="school-run-status">{playing ? 'Reproduzindo' : execution ? 'Em revisão' : 'Antes da consulta'}</span></div>
        <ApiBridgeRoom person={person} step={step} playback={playback} />
        <div className="api-bridge-contract" aria-label="Preparação do contrato">{['Rota', 'Método e parâmetro', 'Formato JSON'].map((label, i) => <span key={label} className={(state?.bridgeSegments || 0) > i ? 'is-ready' : ''}>{(state?.bridgeSegments || 0) > i ? '✓ ' : ''}{label}</span>)}</div>
        <div className="school-caption" aria-live="polite"><small>{settings.level === 'basic' ? 'Iniciante' : 'Técnico'}</small><p>{step?.caption[settings.level] || 'A casa representa a aplicação cliente. Primeiro apresentamos o contrato; depois uma mensagem consulta o sistema do CCT. Nenhuma consulta real de aluno é realizada.'}</p></div>
        <div className="school-playbar" aria-label="Controles de reprodução">
          <button aria-label="Reiniciar reprodução" disabled={!execution || busy} onClick={() => jump(0)}>↺</button>
          <button aria-label="Etapa anterior" disabled={!execution || !cursor.index || busy} onClick={() => jump(cursor.index - 1)}>◀</button>
          <button className="school-play" aria-label={playing ? 'Pausar reprodução' : 'Reproduzir simulação'} disabled={!execution || busy} onClick={toggle}>{playing ? 'Ⅱ' : '▶'}</button>
          <button aria-label="Próxima etapa" disabled={!execution || last || busy} onClick={() => jump(cursor.index + 1)}>▶</button>
          <span className="school-step-counter">{execution ? cursor.index + 1 : 0} / {steps.length}</span>
          <label>Velocidade<select value={settings.speed} onChange={e => update('speed', e.target.value)}>{choices.speed.map(value => <option key={value} value={value}>{value}×</option>)}</select></label>
        </div>
      </MotionReveal>
      <MotionReveal as="aside" className="school-config" aria-labelledby="api-bridge-config-title">
        <div className="school-panel-bar"><h2 id="api-bridge-config-title">Configure a consulta</h2></div>
        <form onSubmit={run}>
          <div className="school-tabs">{['Entrada', 'Falhas'].map(tab => <button type="button" key={tab} aria-pressed={configTab === tab} onClick={() => setConfigTab(tab)}>{tab}</button>)}</div>
          {configTab === 'Entrada' ? <><label>Aluno consultado<select value={settings.studentId} onChange={e => update('studentId', e.target.value)}>{choices.studentId.map(id => <option key={id} value={id}>{id === '99' ? 'ID 99 · Sem horário cadastrado' : `ID ${id} · Horário disponível`}</option>)}</select></label><p className="school-config-note">O ID pertence ao exemplo fictício. O sprite representa quem usa a aplicação e é sorteado a cada execução; sua aparência não muda o resultado.</p></> : <label>Condição do atendimento<select value={settings.failure} onChange={e => update('failure', e.target.value)}><option value="none">Funcionamento normal</option><option value="wrong-route">Endereço da rota incorreto · 404</option><option value="service-unavailable">Serviço de horários indisponível · 503</option></select></label>}
          <label>Nível da legenda<select value={settings.level} onChange={e => update('level', e.target.value)}><option value="basic">Iniciante</option><option value="technical">Técnico</option></select></label>
          <button className="school-primary" disabled={busy}>{busy ? 'Preparando…' : '▶ Executar simulação'}</button>
          <button type="button" className="school-save" onClick={save}>Salvar configuração</button>
          <button type="button" className="school-save" disabled={busy} onClick={() => { pause(); reset(); setExecution(null); setError(''); }}>Reiniciar exemplo</button>
          {error && <p className="school-message school-error" role="alert">{error}</p>}{notice && <p className="school-message" role="status">{notice}</p>}
        </form>
      </MotionReveal>
    </div>
    <MotionReveal as="section" className="school-inspector" aria-labelledby="api-bridge-inspector-title">
      <div className="school-panel-bar school-inspector-bar"><h2 id="api-bridge-inspector-title">Inspecione a comunicação</h2><div className="school-tabs">{['HTTP', 'Código', 'Estado', 'Histórico', 'Contexto/Objetivo', 'Teoria'].map(tab => <button key={tab} type="button" aria-pressed={detail === tab} onClick={() => setDetail(tab)}>{tab}</button>)}</div></div>
      <div className="school-inspector-content">
        {detail === 'Teoria' ? <BackendTheory scenario="api" /> : detail === 'Contexto/Objetivo' ? <BackendLearningContext scenario="api" /> : detail === 'Código' ? <><p>Exemplo de API HTTP com Spring MVC. A API real desta aula usa POST /api/http-bridge/simulations; GET /api/horarios é apenas ilustrativo.</p><pre>{sample}</pre></> : detail === 'Estado' ? <pre>{state ? pretty(state) : 'Execute para acompanhar a preparação e as mensagens.'}</pre> : detail === 'Histórico' ? <><p>Cada entrada explica o acontecimento, seu motivo e seus efeitos. Revisar não refaz a consulta.</p><ol className="school-history">{steps.slice(0, cursor.index + 1).map((item, i) => <li key={item.id}><button onClick={() => jump(i)} aria-current={i === cursor.index ? 'step' : undefined}><span>Etapa {i + 1}</span><strong>{item.dialogue}</strong></button><p>{item.history[settings.level]}</p></li>)}</ol></> : <>
          <p className="school-http-note">HTTP didático da consulta ao CCT. A API que calcula a aula responde 200 mesmo quando a consulta representada retorna 404 ou 503.</p>
          <div className="school-http-grid"><div><h3>Requisição ilustrativa</h3><pre>{state ? pretty(state.request) : 'GET /api/horarios?alunoId=1\nAccept: application/json\nSem corpo nesta consulta.'}</pre></div><div><h3>{state?.response ? `Resposta · HTTP ${state.response.status}` : 'Resposta'}</h3><pre>{state?.response ? pretty(state.response) : 'A resposta aparece quando o CCT envia o envelope de retorno.'}</pre></div></div>
        </>}
      </div>
    </MotionReveal>
  </>;
}
