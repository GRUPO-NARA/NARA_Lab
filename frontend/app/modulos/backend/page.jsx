import SiteHeader from '../../site-header';
import BackendMap from './backend-map';
import '../../landing.css';

export const metadata = { title: 'Backend' };

/** Catálogo público com mapa interativo; a autorização das aulas continua validada no servidor. */
export default function BackendModulePage() {
  return <main className="landing"><SiteHeader />
    <section className="backend-catalog" aria-labelledby="backend-module-title">
      <h1 id="backend-module-title">Sua jornada em Backend</h1>
      <p>Explore o campus, descubra cada conceito e avance até Spring Security. Assista às simulações e acerte pelo menos 75% no quiz de cada fase para liberar a próxima.</p>
      <BackendMap />
    </section>
  </main>;
}
