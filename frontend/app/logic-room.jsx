import Image from 'next/image';

export const RoomLayer = ({ src }) => <Image src={src} alt="" fill unoptimized sizes="(max-width: 900px) 100vw, 700px" loading="eager" />;

/**
 * Sala em camadas: os textos que mudam (children, em SVG) ficam entre o fundo e as pessoas.
 * actor substitui a pessoa parada do desenho; behind fica atrás dela, para quem está do outro lado de um balcão; front fica por cima dela; speaker é o ponto do piso de quem fala.
 */
export default function LogicRoom({ scene, waiting, label, bubble, bubbleSide = 'left', speaker, actor, behind, front, children }) {
  const { x, y } = speaker || scene.visitor;
  const place = bubbleSide === 'left' ? { right: `${100 - x + 5}%`, top: `${y - 26}%` } : { left: `${x + 6}%`, top: `${y - 9}%` };
  return <div className={`logic-room ${waiting ? 'is-waiting' : ''}`} style={{ aspectRatio: `${scene.width} / ${scene.height}` }} role="img" aria-label={label}>
    <RoomLayer src={scene.layers.fundo} />
    <svg viewBox={`0 0 ${scene.width} ${scene.height}`} aria-hidden="true">{children}</svg>
    {scene.layers.atendente && <RoomLayer src={scene.layers.atendente} />}
    {behind}
    <div className="logic-visitor">{actor || <RoomLayer src={scene.layers.visitante} />}</div>
    {front}
    {bubble && <p key={bubble} className={`logic-bubble is-${bubbleSide}`} style={place}>{bubble}</p>}
  </div>;
}
