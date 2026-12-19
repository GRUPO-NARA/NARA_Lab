import { people } from './room-motion.mjs';

export const bridgeScene = { width: 1774, height: 887, student: { x: 425, y: 605 }, cct: { x: 1335, y: 500 }, bridge: { x: 825, y: 590 } };
export function chooseBridgePerson(previousId, random = Math.random) {
  const candidates = people.filter(person => person.id !== previousId);
  return candidates[Math.min(candidates.length - 1, Math.floor(random() * candidates.length))];
}
export function bridgeTiming(step) {
  const travel = ['build', 'request', 'response'].includes(step?.motion) ? 2000 : 0;
  const words = (step?.dialogue || '').split(/\s+/).filter(Boolean).length;
  return { travel, total: travel + Math.max(4000, 1600 + words * 280) };
}
export const bridgeDuration = step => bridgeTiming(step).total;
export function bridgeFrame(step, elapsed, animate = true) {
  const { travel } = bridgeTiming(step);
  const progress = animate && travel ? Math.max(0, Math.min(1, elapsed / travel)) : 1;
  const target = step?.state.bridgeSegments || 0;
  return { progress, segments: step?.motion === 'build' ? target - 1 + progress : target,
    speaking: progress === 1, envelope: ['request', 'response'].includes(step?.motion) && progress < 1
      ? { direction: step.motion, progress } : null };
}
