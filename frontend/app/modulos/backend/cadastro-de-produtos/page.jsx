export const dynamic = 'force-dynamic';
import { requirePageAccess } from '../../../lib/page-access.mjs';
import Simulator from '../../../simulator';

export const metadata = {
  title: 'Cadastro de Produtos · Backend',
  description: 'Acompanhe uma requisição HTTP pelas camadas do Spring Boot.'
};

/** Disponibiliza o cenário de Spring Boot na rota do módulo de Backend. */
export default async function ProductRegistrationPage() {
  await requirePageAccess("/modulos/backend/cadastro-de-produtos");
  return <Simulator />;
}
