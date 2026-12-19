import Link from 'next/link';
import SiteHeader from '../site-header';
import '../landing.css';
import './sobre.css';

export const metadata = { title: 'Sobre o NARA', description: 'Conheça o Núcleo de Análise e Recursos Analíticos, grupo responsável pelo NARA Lab, vinculado ao LEA da UEMA.' };

/** Síntese institucional baseada no site oficial; sem reproduzir métricas ou quadro de membros mutáveis. */
export default function AboutNaraPage() {
  return <div className="landing"><SiteHeader /><main className="nara-about">
    <header className="nara-about-hero"><span>QUEM CONSTRÓI O NARA LAB</span><h1>Conhecimento que<br />ganha vida.</h1>
      <p>O NARA — Núcleo de Análise e Recursos Analíticos — reúne estudantes de Engenharia da Computação da Universidade Estadual do Maranhão, no Laboratório de Engenharia Aplicada.</p>
      <a className="modules-button" href="https://site.nucleonara.tech/" target="_blank" rel="noopener noreferrer">Conhecer o site do grupo ↗</a>
    </header>
    <section className="nara-about-identity" aria-label="Identidade do grupo"><div><span>INSTITUIÇÃO</span><strong>UEMA</strong><p>Universidade Estadual do Maranhão</p></div><div><span>LABORATÓRIO</span><strong>LEA</strong><p>Laboratório de Engenharia Aplicada</p></div><div><span>ATUAÇÃO</span><strong>Dados e software</strong><p>Pesquisa aplicada em São Luís, Maranhão</p></div></section>
    <section className="nara-about-work" aria-labelledby="nara-work-title"><div><span>DA UNIVERSIDADE PARA A SOCIEDADE</span><h2 id="nara-work-title">Tecnologia ligada<br />a desafios reais.</h2></div><div><p>O grupo desenvolve sistemas, análises e pesquisas com foco em ciência de dados e engenharia de software. Sua atuação conecta formação acadêmica a demandas de instituições públicas, empresas e da comunidade.</p><p>Colaboração, documentação e experiência prática fazem parte desse trabalho.</p></div></section>
    <section className="nara-about-lab" aria-labelledby="nara-lab-title"><span>EDUCAÇÃO EM CADA ETAPA</span><h2 id="nara-lab-title">O NARA Lab faz parte dessa construção.</h2><p>A plataforma aproxima o estudante dos conceitos de computação por meio de simulações em pixel art. Personagens tornam visíveis as etapas, os dados e os resultados dos exemplos.</p><Link href="/meu-aprendizado">Explorar meu aprendizado →</Link></section>
    <p className="nara-about-source">Informações institucionais baseadas no <a href="https://site.nucleonara.tech/" target="_blank" rel="noopener noreferrer">site oficial do NARA</a>.</p>
  </main></div>;
}
