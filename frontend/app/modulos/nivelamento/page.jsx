import SiteHeader from '../../site-header';
import Journey from './journey';
import '../../landing.css';
import './journey.css';

export const metadata = { title: 'Nivelamento NARA', description: 'Aprenda a programar do zero: Lógica com Python, GitHub, FastAPI e análise de dados, em um mapa interativo.' };

/** Mapa público do Nivelamento; a liberação de cada aula continua validada no servidor. */
export default function LevelingPage() {
  return <main className="landing"><SiteHeader />
    <section className="nivel" aria-labelledby="nivel-title">
      <h1 id="nivel-title">Nivelamento NARA</h1>
      <p className="nivel-lead">Do primeiro programa ao projeto final, uma parada de cada vez.</p>
      <Journey />
    </section>
  </main>;
}
