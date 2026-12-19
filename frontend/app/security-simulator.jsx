'use client';

import { simulationFetch } from './lib/simulation-fetch.mjs';
import { useEffect, useState } from 'react';
import MotionReveal from './motion-reveal';
import BackendSimulationHeading from './backend-simulation-heading';
import BackendLearningContext from './backend-learning-context';
import BackendTheory from './backend-theory';
import useBackendQuizAccess from './use-backend-quiz-access';
import useSimulationPlayback from './use-simulation-playback';
import SecurityRoom from './security-room';
import { securityRooms, securityCast, securityDuration } from './security-scene.mjs';

const credentials = role => role === 'student' ? { registration: 'A001', password: 'aluno123' } : role === 'professor' ? { registration: 'P001', password: 'prof123' } : { registration: '', password: '' };
const defaults = { role: 'student', ...credentials('student'), target: 'general', professorLab: 'nara', studentAuthorized: false, operation: 'access', level: 'basic', speed: '1' };
const persisted = { role: ['student', 'professor', 'visitor'], target: Object.keys(securityRooms), professorLab: ['nara', 'cyber', 'automation'], operation: ['access', 'grant'], level: ['basic', 'technical'], speed: ['0.5', '1', '1.5', '2'] };
const storageKey = 'nara-lab.backend.security.settings.v1';
const pretty = value => JSON.stringify(value, null, 2);
const sample = `// Trechos de uma aplicação real; imports e beans auxiliares omitidos.
// Requer Spring Security; isto NÃO é a configuração do simulador.
@Bean
SecurityFilterChain security(HttpSecurity http) throws Exception {
    http.authorizeHttpRequests(auth -> auth
        .requestMatchers("/ambientes/**").authenticated()
        .anyRequest().authenticated());
    return http.build();
}

// Com @EnableMethodSecurity na configuração:
// A política deve conferir o perfil E a relação com o laboratório.
@PreAuthorize("@laboratoryAccess.canEnter(authentication, #lab)")
public Laboratorio entrar(String lab) { /* corpo omitido */ }

// Na verificação real de senha, use um PasswordEncoder configurado:
boolean confere = passwordEncoder.matches(senhaInformada, hashArmazenado);
// Nunca compare hashes calculados com salt como se fossem senhas em texto.`;

export default function SecuritySimulator() {
  const [settings, setSettings] = useState(defaults), [execution, setExecution] = useState(null);
  const [cast, setCast] = useState({ person: { id: 'bruno-raphael', name: 'Bruno Raphael' }, guard: { id: 'pedro-fernandes', name: 'Pedro Fernandes' } });
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [detail, setDetail] = useState('Acesso');
  const steps = execution?.steps || [], playback = useSimulationPlayback(steps, settings.speed, undefined, securityDuration);
  const { step, cursor, last, playing, jump, toggle, pause, reset } = playback;
  const unlocked = useBackendQuizAccess(playback.completed), state = step?.state;
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey)); if (!saved || typeof saved !== 'object') return;
      const safe = Object.fromEntries(Object.entries(persisted).map(([key, choices]) => [key, choices.includes(saved[key]) ? saved[key] : defaults[key]]));
      setSettings({ ...safe, ...credentials(safe.role), studentAuthorized: saved.studentAuthorized === true });
    } catch { /* Preferências antigas não bloqueiam a aula. */ }
  }, []);
  function update(key, value) { setSettings(current => ({ ...current, [key]: value, ...(key === 'role' ? { ...credentials(value), operation: 'access' } : {}) })); setNotice(''); }
  async function run(event) {
    event.preventDefault(); if (busy) return; pause(); setBusy(true); setError(''); setNotice('');
    try {
      const { role, registration, password, target, professorLab, studentAuthorized, operation } = settings;
      const response = await simulationFetch('/api/security/simulations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role, registration, password, target, professorLab, studentAuthorized, operation }) });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw Error(`A API do simulador recusou a configuração (HTTP ${response.status}). Não é a negativa didática de acesso ao CCT.`);
      if (!data?.steps?.length || !data.simulatedResponse) throw Error('Sequência inválida recebida do simulador.');
      setCast(current => securityCast(current)); setExecution(data); reset(true);
    } catch (problem) { setError(problem instanceof TypeError ? 'Não foi possível acessar o backend. Verifique o servidor; isso não representa uma falha de autenticação da aula.' : problem.message); }
    finally { setBusy(false); }
  }
  function save() {
    try { const { registration, password, ...safe } = settings; localStorage.setItem(storageKey, JSON.stringify(safe)); setNotice('Preferências salvas. Matrícula, senha, elenco e permissões da execução não são armazenados.'); }
    catch { setNotice('Não foi possível salvar a configuração.'); }
  }
  return <>
    <BackendSimulationHeading scenario="security" title="Spring Security no CCT" eyebrow="Backend · Identidade e permissão" description="Identifique alunos e professores na portaria e compare o acesso aos ambientes do CCT." unlocked={unlocked} onOpen={pause} />
    <div className="school-simulation-grid security-grid">
      <MotionReveal as="section" className="school-stage" aria-labelledby="security-stage-title">
        <div className="school-panel-bar"><h2 id="security-stage-title">Portaria e ambientes protegidos</h2><span className="school-run-status">{playing ? 'Reproduzindo' : execution ? 'Em revisão' : 'Antes do acesso'}</span></div>
        <SecurityRoom cast={cast} step={step} playback={playback} />
        <div className="security-checks"><span>Identidade: {state?.identity.authenticated ? 'confirmada' : 'não confirmada'}</span><span>Permissão: {state?.allowed == null ? 'a verificar' : state.allowed ? 'permitida' : 'negada'}</span></div>
        <div className="school-caption" aria-live="polite"><small>{settings.level === 'basic' ? 'Iniciante' : 'Técnico'}</small><p>{step?.caption[settings.level] || 'Primeiro o sistema confere a identidade; depois verifica se a pessoa pode realizar a ação naquele ambiente. Visitantes permanecem na portaria.'}</p></div>
        <div className="school-playbar" aria-label="Controles de reprodução">
          <button aria-label="Reiniciar reprodução" disabled={!execution || busy} onClick={() => jump(0)}>↺</button><button aria-label="Etapa anterior" disabled={!execution || !cursor.index || busy} onClick={() => jump(cursor.index - 1)}>◀</button>
          <button className="school-play" aria-label={playing ? 'Pausar reprodução' : 'Reproduzir simulação'} disabled={!execution || busy} onClick={toggle}>{playing ? 'Ⅱ' : '▶'}</button><button aria-label="Próxima etapa" disabled={!execution || last || busy} onClick={() => jump(cursor.index + 1)}>▶</button>
          <span className="school-step-counter">{execution ? cursor.index + 1 : 0} / {steps.length}</span><label>Velocidade<select value={settings.speed} onChange={e => update('speed', e.target.value)}>{persisted.speed.map(value => <option key={value} value={value}>{value}×</option>)}</select></label>
        </div>
      </MotionReveal>
      <MotionReveal as="aside" className="school-config" aria-labelledby="security-config-title"><div className="school-panel-bar"><h2 id="security-config-title">Configure o acesso</h2></div><form onSubmit={run}>
        <label>Perfil<select value={settings.role} onChange={e => update('role', e.target.value)}><option value="student">Aluno</option><option value="professor">Professor</option><option value="visitor">Visitante</option></select></label>
        <p className="school-config-note">Use apenas dados fictícios. Aluno: A001 / aluno123. Professor: P001 / prof123. Altere a senha para observar 401. Visitante não tem credenciais.</p>
        <label>Matrícula<input value={settings.registration} maxLength={50} disabled={settings.role === 'visitor'} autoComplete="off" onChange={e => update('registration', e.target.value)} /></label>
        <label>Senha fictícia<input type="password" value={settings.password} maxLength={100} disabled={settings.role === 'visitor'} autoComplete="new-password" onChange={e => update('password', e.target.value)} /></label>
        <label>Ambiente solicitado<select value={settings.target} onChange={e => update('target', e.target.value)}>{Object.entries(securityRooms).map(([key, room]) => <option key={key} value={key}>{room.label}</option>)}</select></label>
        {settings.role === 'professor' && <><label>Laboratório do professor<select value={settings.professorLab} onChange={e => update('professorLab', e.target.value)}>{persisted.professorLab.map(key => <option key={key} value={key}>{securityRooms[key].label}</option>)}</select></label><label>Operação<select value={settings.operation} onChange={e => update('operation', e.target.value)}><option value="access">Entrar / ministrar aula</option><option value="grant">Autorizar aluno A001 no laboratório</option></select></label></>}
        {settings.role === 'student' && <label>Autorização prévia do responsável<select value={String(settings.studentAuthorized)} onChange={e => update('studentAuthorized', e.target.value === 'true')}><option value="false">Sem autorização específica</option><option value="true">Autorizado para o laboratório solicitado</option></select></label>}
        <label>Nível da legenda<select value={settings.level} onChange={e => update('level', e.target.value)}><option value="basic">Iniciante</option><option value="technical">Técnico</option></select></label>
        <button className="school-primary" disabled={busy}>{busy ? 'Preparando…' : '▶ Executar simulação'}</button><button type="button" className="school-save" onClick={save}>Salvar configuração</button><button type="button" className="school-save" disabled={busy} onClick={() => { pause(); reset(); setExecution(null); setError(''); }}>Reiniciar exemplo</button>
        {error && <p role="alert" className="school-message school-error">{error}</p>}{notice && <p role="status" className="school-message">{notice}</p>}
      </form></MotionReveal>
    </div>
    <MotionReveal as="section" className="school-inspector" aria-labelledby="security-inspector-title"><div className="school-panel-bar school-inspector-bar"><h2 id="security-inspector-title">Inspecione a decisão</h2><div className="school-tabs">{['Acesso', 'HTTP', 'Código', 'Estado', 'Histórico', 'Contexto/Objetivo', 'Teoria'].map(tab => <button type="button" key={tab} aria-pressed={detail === tab} onClick={() => setDetail(tab)}>{tab}</button>)}</div></div><div className="school-inspector-content">
      {detail === 'Teoria' ? <BackendTheory scenario="security" /> : detail === 'Contexto/Objetivo' ? <BackendLearningContext scenario="security" /> : detail === 'Código' ? <><p>Trechos ilustrativos; mecanismo de login, PasswordEncoder, política laboratoryAccess e tratamento HTTP precisam ser configurados. Nenhum login real é executado nesta aula.</p><pre>{sample}</pre></> : detail === 'Estado' ? <pre>{state ? pretty(state) : 'Execute para acompanhar identidade, política e decisão.'}</pre> : detail === 'Histórico' ? <><p>Eventos, motivos e efeitos. As senhas não são incluídas.</p><ol className="school-history">{steps.slice(0, cursor.index + 1).map((item, index) => <li key={item.id}><button onClick={() => jump(index)} aria-current={index === cursor.index ? 'step' : undefined}><span>Etapa {index + 1}</span><strong>{item.dialogue}</strong></button><p>{item.history[settings.level]}</p></li>)}</ol></> : detail === 'HTTP' ? <><p className="school-http-note">A API real é POST /api/security/simulations. Ela calcula o roteiro com HTTP 200; abaixo está a resposta da operação protegida ilustrada.</p><h3>Recurso e operação</h3><pre>{state ? `${state.policy.operation === 'grant' ? 'POST' : 'GET'} /ambientes/${state.policy.target}${state.policy.operation === 'grant' ? '/autorizacoes · aluno A001' : ''}` : 'Escolha um ambiente.'}</pre><h3>Resposta didática</h3><pre>{state?.response ? pretty(state.response) : 'A resposta aparece na conclusão.'}</pre></> : <>
        <article className="security-access-card"><h3>Identidade e permissão</h3><p>{state ? `Perfil: ${state.identity.role} · Matrícula reconhecida: ${state.identity.registration || 'nenhuma'}` : 'Nenhuma identidade foi conferida ainda.'}</p><p>{state ? `Ambiente: ${securityRooms[state.policy.target].label}` : 'O ambiente e a política aparecem após iniciar.'}</p><p>{state?.response?.body.message || 'A decisão acompanha a etapa selecionada.'}</p>{state?.grant && <><h4>Autorização emitida · demonstração</h4><pre>{pretty(state.grant)}</pre><p>Válida apenas no roteiro atual. Para estudar o acesso do aluno, escolha Aluno e configure a autorização prévia na nova execução.</p></>}</article>
      </>}
    </div></MotionReveal>
    <p className="security-note">Demonstração independente em memória. Perfil, laboratório responsável e autorização são condições da aula, não dados confiáveis enviados pelo cliente de uma aplicação real. O simulador não cria contas, sessões ou permissões reais.</p>
  </>;
}
