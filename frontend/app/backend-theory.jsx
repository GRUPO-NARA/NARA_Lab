import BootTheory from './boot-theory';
import TheoryOverview from './backend-theory-overview';
import { backendTheories } from './backend-theory-data.mjs';
import './backend-theory.css';

export default function BackendTheory({ scenario }) {
  if (scenario === 'boot') return <BootTheory />;
  const lesson = backendTheories[scenario];
  if (!lesson) return null;
  const id = `theory-${scenario}`;
  return <article className="backend-theory" aria-labelledby={`${id}-title`}>
    <header><span>TEORIA · BACKEND</span><h3 id={`${id}-title`}>{lesson.title}</h3><p>{lesson.introduction}</p></header>
    <section aria-labelledby={`${id}-concept`}><h4 id={`${id}-concept`}>1. Do panorama ao exemplo</h4><TheoryOverview scenario={scenario} />{lesson.concept.map(text => <p key={text}>{text}</p>)}</section>
    <section aria-labelledby={`${id}-terms`}><h4 id={`${id}-terms`}>2. Termos que ajudam a entender</h4><dl className="backend-theory-terms">{lesson.terms.map(([term, text]) => <div key={term}><dt>{term}</dt><dd>{text}</dd></div>)}</dl></section>
    <section aria-labelledby={`${id}-flow`}><h4 id={`${id}-flow`}>3. Acompanhe o fluxo</h4><figure className="backend-theory-diagram"><ol className="backend-theory-startup">{lesson.diagram.map(([title, text], index) => <li key={title}><span aria-hidden="true">{index + 1}</span><div><strong>{title}</strong><p>{text}</p></div></li>)}</ol><figcaption>{lesson.diagramNote}</figcaption></figure></section>
    <section aria-labelledby={`${id}-code`}><h4 id={`${id}-code`}>4. Do cenário ao código</h4><p>{lesson.codeExplanation}</p><details className="backend-theory-example"><summary>{lesson.codeTitle}</summary><p>Trecho didático: não é uma aplicação completa e não é executado pela plataforma.</p><pre tabIndex={0} aria-label={`Exemplo de código: ${lesson.title}`}><code>{lesson.code}</code></pre></details></section>
    <section aria-labelledby={`${id}-cautions`}><h4 id={`${id}-cautions`}>5. Evite estas confusões</h4>{lesson.cautions.map(text => <p key={text}>{text}</p>)}</section>
    <section aria-labelledby={`${id}-practice`}><h4 id={`${id}-practice`}>6. Experimente na simulação</h4><aside className="backend-theory-note"><p>{lesson.practice}</p></aside></section>
    <footer className="backend-theory-sources"><h4>Para aprofundar</h4><ul>{lesson.sources.map(([label, url]) => <li key={url}><a href={url} target="_blank" rel="noreferrer">{label} (em inglês)</a></li>)}</ul></footer>
  </article>;
}
