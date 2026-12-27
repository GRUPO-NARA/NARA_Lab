import Image from 'next/image';

const layer = src => <Image src={src} alt="" fill unoptimized sizes="(max-width: 900px) 100vw, 700px" loading="eager" />;

/** Sala em camadas: os textos que mudam (children, em SVG) ficam entre o fundo e as pessoas. */
export default function LogicRoom({ scene, waiting, label, bubble, bubbleSide = 'left', children }) {
  const { x, y } = scene.visitor;
  const place = bubbleSide === 'left' ? { right: `${100 - x + 5}%`, top: `${y - 26}%` } : { left: `${x + 6}%`, top: `${y - 9}%` };
  return <div className={`logic-room ${waiting ? 'is-waiting' : ''}`} style={{ aspectRatio: `${scene.width} / ${scene.height}` }} role="img" aria-label={label}>
    {layer(scene.layers.fundo)}
    <svg viewBox={`0 0 ${scene.width} ${scene.height}`} aria-hidden="true">{children}</svg>
    {layer(scene.layers.atendente)}
    <div className="logic-visitor">{layer(scene.layers.visitante)}</div>
    {bubble && <p key={bubble} className={`logic-bubble is-${bubbleSide}`} style={place}>{bubble}</p>}
  </div>;
}
