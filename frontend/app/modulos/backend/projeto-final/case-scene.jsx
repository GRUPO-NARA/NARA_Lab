import Image from 'next/image';
import { scenes } from './case-model.mjs';

/** Mostra o efeito do código na sala do estágio. A mesma informação aparece em texto no resultado. */
export default function CaseScene({ position, scene, tone = 'idle', closed = false }) {
  const room = scenes[position - 1];
  return <figure className={`case-scene is-${tone} ${closed ? 'is-closed' : ''}`}>
    <div className="case-hud"><strong key={scene.sign} className="case-sign">{scene.sign}</strong>
      {scene.status && <span className="case-status">HTTP {scene.status}</span>}</div>
    <div className="case-room" style={{ aspectRatio: `${room.width} / ${room.height}` }}>
      <Image src={room.src} alt="" fill unoptimized sizes="600px" loading="eager" />
      <div className="case-visitor" style={{ left: `${room.visitor.x}%`, top: `${room.visitor.y}%` }}>
        <p key={scene.say} className={room.visitor.x > 55 ? 'is-left' : ''}>{scene.say}</p>
        <Image key={`${tone}-${scene.say}`} src={`/scenarios/people/${room.visitorName}.webp`} alt="" width={300} height={300} unoptimized loading="eager" />
      </div>
    </div>
  </figure>;
}
