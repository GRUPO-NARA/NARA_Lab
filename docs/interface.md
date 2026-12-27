# Navegação e apresentação institucional

O header compartilhado (`site-header.jsx`) tem duas ações principais — Como funciona e Módulos — e um ícone de perfil. A marca NARA Lab também leva ao início.

O ícone abre uma caixa com Início, Meu aprendizado, Minha conta e Sobre o NARA. Links privados mantêm as mesmas guardas de autenticação e progresso. O header não busca dados de conta nem recebe JWT em props.

`profile-menu.jsx` é um disclosure com botão identificado para leitores de tela, `aria-expanded`/`aria-controls`, links navegáveis por Tab e fechamento ao clicar fora, mover o foco para fora, pressionar Escape ou navegar. Escape devolve o foco ao botão. O layout mantém os três controles na mesma linha quando há espaço; em telas muito estreitas permite uma segunda linha, sem rolagem horizontal.

A página pública `/sobre` apresenta o NARA, seu vínculo com LEA/UEMA, atuação em ciência de dados/engenharia de software e relação com o NARA Lab. O conteúdo foi sintetizado a partir de https://site.nucleonara.tech/ em 19/12/2026, com link para a fonte. Não replica contagem de membros, projetos ou situação de pesquisas, que mudam com o tempo. Não inclui dados privados ou atribuições institucionais além das descritas pelo próprio grupo.

Validação: build de produção passou. No Chromium foram verificados Enter/Tab, Escape com retorno de foco, clique fora, fechamento ao navegar e layout sem overflow em 1440, 768, 390 e 320 px.

## Marca e mapa Backend

A marca geométrica aprovada está em `frontend/public/brand/nara-lab-new.png`, aplicada no header, nos cabeçalhos dos simuladores e no mapa. A imagem foi recortada nas margens brancas para preservar a proporção real, sem distorcer a tipografia. A paleta branca da plataforma foi mantida.

`/modulos/backend` apresenta o campus horizontal em creme, branco, preto e âmbar. `backend-map-small.webp` é o cenário otimizado, com todas as construções reduzidas visualmente para cerca de dois terços do tamanho anterior; logo, título e dez placas são elementos HTML separados da arte. `backend-map-model.mjs` deriva IDs, nomes, rotas e ordem de `backendTrail`; suas coordenadas correspondem às construções (01–05 embaixo, 06–10 voltando por cima).

- O mapa consulta `GET /api/learning` sem cache e mostra os bloqueios, conclusões e estados reais. Não cria matrícula ao abrir, não salva progresso local nem libera quiz por clique. O servidor continua autorizando páginas, execuções e avaliações.
- Visitantes podem conhecer as fases e recebem convite de login. Falha ao consultar progresso não libera acesso e permite tentar novamente. Administradores exploram conforme o modo retornado pelo servidor, sem métricas fictícias.
- Apenas os números e pequenos ícones de estado permanecem visíveis. Hover e foco revelam o nome/status em um tooltip e elevam discretamente o marcador, sem caixa ou fundo amarelo sobre a construção. Clique, toque, Enter ou Espaço selecionam a fase e revelam o painel (oculto inicialmente) com a ação de abrir/revisar ou conferir pré-requisitos. Os botões mantêm a ordem pedagógica no teclado.
- No celular, o cenário conserva proporções e permite rolagem horizontal dentro do quadro. A opção Lista oferece os mesmos dez destinos sem depender de hover. O restante da página não exige rolagem horizontal. O mapa entra com fade-in de um segundo. `prefers-reduced-motion` remove transições e o fade-in. No toque, o nome da fase selecionada permanece visível.
- O personagem percorrendo as casas permanece como sugestão visual, ainda não implementada.
## Projeto final de Backend

`/modulos/backend/projeto-final` tem duas abas de mesmo peso, **Desafio** e **Mapa**, que continuam no topo durante a rolagem em qualquer tela.

- **Desafio:** cena do estágio, placa, fala e status HTTP ao lado da pergunta; no celular, a cena vem antes e “Executar solução” fica fixo embaixo. O resultado também aparece em texto.
- **Mapa:** camadas em `frontend/public/scenarios/case/` posicionadas em porcentagem. A ala recém-concluída é erguida com animação. No celular, abre aproximado na ala atual e “Ver mapa inteiro” mostra o prédio todo.
- Ordenar funciona por arraste ou pelos botões ↑ e ↓. Com `prefers-reduced-motion`, não há animações.

Validação do mapa: `npm run build` em `frontend/` e os 30 testes de `node --test frontend/tests/*.test.mjs` passaram. `scripts/test-backend-map-browser.mjs` verifica no Chromium visitante sem redirecionamento automático, progresso concluído/bloqueado, ação de revisão, teclado/hover, lista e rolagem em 1440/768/390/320 px, falha/retry, preview de administrador e movimento reduzido. O teste intercepta o resumo com fixtures; não altera contas reais e não substitui os testes de integração do aprendizado. Após o build, executar da raiz com `PLAYWRIGHT_MODULE` apontando para uma instalação de Playwright (ou `@playwright/test` disponível).
