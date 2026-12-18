import Link from 'next/link';
import SiteHeader from '../../../site-header';
import SecuritySimulator from '../../../security-simulator';
import '../../../landing.css';
import '../../../school.css';
import '../../../security.css';

export const metadata = { title: 'Spring Security no CCT · Backend', description: 'Compare matrícula e senha, permissões de alunos e professores e acesso aos laboratórios do CCT.' };
export default function SecurityPage() {
  return <div className="landing"><SiteHeader /><main className="school-page"><Link className="school-back" href="/modulos/backend">← Simulações de Backend</Link><SecuritySimulator /></main></div>;
}
