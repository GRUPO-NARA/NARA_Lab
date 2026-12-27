'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { lessonByPath } from './learning-catalog.mjs';
import { learningRequest } from './lib/learning-client.mjs';

const LearningContext = createContext(null);
/** O servidor exige 100 ms entre recibos; etapas já vistas podem entrar na fila juntas. */
const receiptInterval = 130;
export const useLearning = () => useContext(LearningContext);

/** Mantém uma fila de recibos com retry idempotente; nenhum score é calculado no navegador. */
export default function LearningProvider({ children }) {
  const pathname = usePathname(); const id = lessonByPath[pathname];
  const [lesson, setLesson] = useState(null), [error, setError] = useState(''), [saving, setSaving] = useState(false);
  const buffered = useRef(new Map()), nextQueued = useRef(0);
  const run = useRef(null), jobs = useRef([]), draining = useRef(false), readyAt = useRef(0), mounted = useRef(true), seen = useRef(new Set());
  const refresh = useCallback(async signal => { if (!id) return; const value = await learningRequest(`/lessons/${id}`, undefined, signal); if (mounted.current) setLesson(value); return value; }, [id]);
  const drain = useCallback(async () => {
    if (draining.current) return;
    draining.current = true; if (mounted.current) { setSaving(true); setError(''); }
    try {
      while (jobs.current.length && mounted.current) {
        const wait = readyAt.current - performance.now();
        if (wait > 0) { await new Promise(r => setTimeout(r, wait)); continue; }
        const job = jobs.current[0];
        try {
          let value;
          for (let retry = 0; retry < 3; retry++) {
            try { value = await learningRequest(`/runs/${job.run}/steps`, { index: job.index, stepId: job.stepId }); break; }
            catch (e) { if (e.code !== 'STEP_TOO_EARLY' || retry === 2) throw e; await new Promise(r => setTimeout(r, 150)); }
          }
          readyAt.current = performance.now() + receiptInterval;
          if (jobs.current[0] === job) { jobs.current.shift(); if (mounted.current) setLesson(value); }
        } catch (e) {
          if (jobs.current[0] !== job) continue;
          if (mounted.current) setError(e.message); break;
        }
      }
    } finally { draining.current = false; if (mounted.current) setSaving(false); }
  }, []);
  useEffect(() => {
    mounted.current = true; const controller = new AbortController();
    refresh(controller.signal).catch(e => { if (e.name !== 'AbortError') setError(e.message); });
    function newRun(event) { if (event.detail.lessonId !== id) return; run.current = event.detail; jobs.current = []; buffered.current = new Map(); nextQueued.current = 0; seen.current = new Set(); readyAt.current = performance.now() + receiptInterval; setError(''); }
    function step(event) {
      if (!run.current?.runId || run.current.mode !== 'tracked') return;
      const key = `${run.current.runId}:${event.detail.index}`;
      if (seen.current.has(key)) return;
      seen.current.add(key); buffered.current.set(event.detail.index, { run: run.current.runId, ...event.detail });
      // Revisar fora de ordem é permitido; só o prefixo realmente visualizado segue ao servidor.
      while (buffered.current.has(nextQueued.current)) {
        jobs.current.push(buffered.current.get(nextQueued.current)); buffered.current.delete(nextQueued.current); nextQueued.current++;
      }
      drain();
    }
    window.addEventListener('nara:learning-run', newRun); window.addEventListener('nara:learning-step', step);
    return () => { mounted.current = false; controller.abort(); window.removeEventListener('nara:learning-run', newRun); window.removeEventListener('nara:learning-step', step); };
  }, [id, refresh, drain]);
  async function retry() { if (jobs.current.length) return drain(); setError(''); try { await refresh(); } catch (e) { setError(e.message); } }
  return <LearningContext.Provider value={{ lesson, refresh, error, saving, retry }}>{children}</LearningContext.Provider>;
}
