const colors = { beto: '#2f7fd0', lia: '#f3a400', max: '#8a5bb0' };

/** As classes são projetos: mostram só os nomes. Cada objeto tem uma ficha com os valores dos próprios atributos. */
export default function LogicObjectsMemory({ state }) {
  if (!state) return <div><p>Nada ainda. Aqui vão aparecer o projeto dos robôs e a ficha de cada um.</p></div>;
  const { classes, robots, pointer, active } = state;
  return <>
    <ul className="logic-plans" aria-label="Classes">{classes.map(plan => <li key={plan.name}><p><strong>Classe {plan.name}</strong> <small>{plan.parent ? `herda de ${plan.parent}` : 'o projeto'}</small></p>
      <p><small>Atributos:</small> {plan.attributes.join(', ')}</p>{plan.methods.length > 0 && <p><small>Métodos:</small> {plan.methods.join(', ')}</p>}</li>)}</ul>
    {robots.length ? <ul className="logic-objects" aria-label="Objetos">{robots.map(robot => <li key={robot.robot} style={{ '--robot': colors[robot.robot] }}>
      <header><strong>{robot.variable}</strong><small>objeto da classe {robot.kind}</small>{pointer?.robot === robot.robot && <b>{pointer.name}</b>}</header>
      <div>{robot.attributes.length ? robot.attributes.map(item => <code key={`${item.name}-${item.value}`} className={`is-filled ${active.includes(`${robot.robot}.${item.name}`) ? 'is-active' : ''}`}>{item.name} = {item.value}</code>) : <small>ainda sem atributos</small>}</div></li>)}</ul>
      : <div><p>Nenhum objeto criado. A classe sozinha é só o projeto.</p></div>}
  </>;
}
