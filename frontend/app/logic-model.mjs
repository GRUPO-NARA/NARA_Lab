/** Separa os trechos entre crases para exibi-los como código, sem interpretar HTML. */
export function splitCode(text) {
  return text.split('`').map((part, index) => index % 2 ? { text: part, code: true } : { text: part }).filter(part => part.text);
}

/** Destaque mínimo da sintaxe usada nas aulas: comandos (e if, elif, else, for, in, range, while, not, len, def, return, from, import, del, class), textos entre aspas, números e True/False. */
export function highlight(line) {
  return line.split(/("[^"]*"|\b(?:print|input|if|elif|else|for|in|range|while|not|len|def|return|from|import|del|class)\b|\b(?:\d+(?:\.\d+)?|True|False|None)\b)/).filter(Boolean)
    .map(text => ({ text, kind: text.startsWith('"') ? 'text' : /^(print|input|if|elif|else|for|in|range|while|not|len|def|return|from|import|del|class)$/.test(text) ? 'command' : /^(\d+(\.\d+)?|True|False|None)$/.test(text) ? 'number' : 'plain' }));
}

/** Etapas da abertura que o aluno viu até o fim antes de responder: são enviadas quando a execução passa a existir no servidor. */
export function openingViewed(steps, viewed, count = 2) {
  return steps.slice(0, count).map((step, index) => ({ index, stepId: step.id })).filter(item => viewed.has(item.index));
}

/** Estima a largura do texto para que um nome longo diminua em vez de sair do painel. */
export function panelFontSize(text, width = 400, max = 34) {
  const units = [...text].reduce((sum, letter) => sum + (/[MWmw@]/.test(letter) ? .92 : /[ilIjt.,;:'!| ]/.test(letter) ? .34 : .66), 0);
  return Math.min(max, Math.max(11, Math.floor(width / Math.max(1, units))));
}

/** Mesma regra do servidor, para explicar o problema antes de enviar. Vazio quer dizer que o valor serve. */
export function ageProblem(value) {
  const text = value.trim();
  if (!text) return 'Digite um número para completar a linha.';
  if (/^\d+[.,]\d+$/.test(text)) return 'Esse é um número decimal. Aqui, use um número inteiro, como 19.';
  if (!/^[1-9]\d{0,2}$/.test(text) || Number(text) > 120) return 'Use um número inteiro de 1 a 120, sem letras nem aspas.';
  return text === '18' ? 'O armário já guarda 18. Escolha outro número para ver a troca.' : '';
}

/** Pagamento da aula 3: precisa cobrir os 18 reais do pedido. */
export function paymentProblem(value) {
  const text = value.trim();
  if (!text) return 'Digite um número para completar a linha.';
  if (/^\d+[.,]\d+$/.test(text)) return 'Esse é um número decimal. Aqui, use um número inteiro, como 20.';
  if (!/^(0|[1-9]\d*)$/.test(text)) return 'Use só números, sem letras, aspas nem R$.';
  if (Number(text) < 18) return 'Esse valor não paga os 18 reais do pedido. Use 18 ou mais.';
  return Number(text) > 100 ? 'O caixa só aceita até 100 reais.' : '';
}

/** Créditos da aula 4: zero também vale, porque leva ao outro caminho do programa. */
export function creditsProblem(value) {
  const text = value.trim();
  if (!text) return 'Digite um número para completar a linha.';
  if (/^\d+[.,]\d+$/.test(text)) return 'Esse é um número decimal. Aqui, use um número inteiro, como 3.';
  if (!/^\d+$/.test(text)) return 'Use só números de 0 a 10, sem letras nem aspas.';
  if (/^0\d/.test(text)) return 'Escreva o número sem zero na frente.';
  return Number(text) > 10 ? 'O cartão guarda até 10 créditos.' : '';
}

/** Números do range da aula 5: fim; começo e fim; ou começo, fim e pulo. A sala tem os lugares 0 a 3. */
export function rangeProblem(values) {
  const names = values.length === 1 ? ['fim'] : ['começo', 'fim', 'pulo'], limits = { começo: [0, 3], fim: [0, 4], pulo: [1, 3] };
  for (const [index, value] of values.entries()) {
    const name = names[index], text = value.trim(), [min, max] = limits[name];
    if (!text) return `Digite o ${name} para completar a linha.`;
    if (!/^\d$/.test(text)) return `No ${name}, use só um número inteiro, sem letras nem aspas.`;
    if (name === 'pulo' && text === '0') return 'O pulo não pode ser 0: o Python nunca sairia do lugar. Use de 1 a 3.';
    if (Number(text) < min || Number(text) > max) return name === 'fim' ? 'São quatro lugares, de 0 a 3. Por isso, o fim vai até 4.' : `Aqui, o ${name} vai de ${min} a ${max}.`;
  }
  return '';
}

/** Mostra na linha do código o range que o aluno está montando. */
export const rangeText = values => values.map(value => value.trim() || '?').join(', ');

/** Fila da aula 5: zero também vale, porque mostra um while que não repete. */
export function queueProblem(value) {
  const text = value.trim();
  if (!text) return 'Digite um número para completar a linha.';
  if (!/^\d+$/.test(text)) return 'Use só números inteiros de 0 a 4, sem letras nem aspas.';
  if (/^0\d/.test(text)) return 'Escreva o número sem zero na frente.';
  return Number(text) > 4 ? 'Cabem até 4 pessoas na fila.' : '';
}

/** Aula 6: cada campo do pedido e o palpite precisam ser escolhidos. Vazio quer dizer que serve. */
export function positionProblem({ position, guess }) {
  if (!position) return 'Escolha uma posição da lista.';
  return guess ? '' : 'Dê seu palpite: qual peça vai aparecer? Errar não atrapalha.';
}
export function orderProblem({ order, quantity, guess }) {
  if (!order) return 'Escolha a peça do pedido.';
  const text = quantity.trim();
  if (!text) return 'Digite a quantidade.';
  if (!/^[1-9]$/.test(text)) return 'Use um número inteiro de 1 a 9 na quantidade, sem letras nem aspas.';
  return guess ? '' : 'Dê seu palpite: o que vai acontecer? Errar não atrapalha.';
}

/** Aula 7: duas notas e o palpite da média, que aceita vírgula ou ponto. */
export function gradesProblem({ first, second, guess }) {
  if (!first.trim() || !second.trim()) return 'Digite as duas notas.';
  if (![first, second].every(text => /^([0-9]|10)$/.test(text.trim()))) return 'Use notas inteiras de 0 a 10, sem letras nem aspas.';
  if (!guess.trim()) return 'Dê seu palpite: qual será a média? Errar não atrapalha.';
  return /^\d{1,2}([.,]\d{1,2})?$/.test(guess.trim()) ? '' : 'O palpite da média precisa ser um número, como 6 ou 7,5.';
}
export function minimumProblem({ minimum, guess }) {
  if (!minimum) return 'Escolha se você quer informar a nota mínima.';
  return guess ? '' : 'Dê seu palpite: quantas pessoas serão aprovadas? Errar não atrapalha.';
}
export const sameNumber = (guess, result) => Number(guess.trim().replace(',', '.')) === Number(result);

/** Aula 8: um atributo da Lia e, depois, a classe do Max. */
export function batteryProblem({ battery, guess }) {
  if (!battery.trim()) return 'Digite a bateria da Lia.';
  if (!/^([3-9]\d|100)$/.test(battery.trim())) return 'Use um número inteiro de 30 a 100, sem letras nem aspas.';
  if (!guess.trim()) return 'Dê seu palpite: com quanto a Lia fica? Errar não atrapalha.';
  return /^\d{1,3}$/.test(guess.trim()) ? '' : 'O palpite precisa ser um número inteiro, como 80.';
}
export function kindProblem({ kind, guess }) {
  if (!kind) return 'Escolha a classe do Max.';
  return guess ? '' : 'Dê seu palpite: o que o Max vai fazer? Errar não atrapalha.';
}

/** GitHub, aula 1: o que preparar com git add e, depois, a mensagem do segundo commit. */
export function targetProblem({ target, guess }) {
  if (!target) return 'Escolha o que vai depois de git add.';
  return guess ? '' : 'Dê seu palpite: quantos arquivos vão sair na foto? Errar não atrapalha.';
}
/** Rota da aula 1 de FastAPI. /docs e /redoc já são da ferramenta, e os endereços da parte 2 precisam continuar sem rota. */
const unknown = ['/autores', '/revistas', '/filmes'];
export function routeProblem({ route, guess }) {
  const text = route.trim();
  if (!text) return 'Escreva o endereço que vai entre as aspas, como /livros.';
  if (!text.startsWith('/')) return 'Toda rota começa com a barra: /livros.';
  if (text === '/docs' || text === '/redoc') return 'Esse endereço já é do FastAPI: ele mostra a documentação. Escolha outro, como /livros.';
  if (unknown.includes(text)) return 'A função devolve livros. Use um nome que combine com ela, como /livros ou /acervo.';
  if (!/^\/[a-z][a-z0-9-]*$/.test(text)) return 'Depois da barra, use só letras minúsculas, sem acento nem espaço, como /livros.';
  if (text.length < 4 || text.length > 21) return 'Use de 3 a 20 letras depois da barra.';
  return guess ? '' : 'Dê seu palpite: o que o navegador vai mostrar? Errar não atrapalha.';
}
export function addressProblem({ address, guess }) {
  if (!address) return 'Escolha o endereço que você vai pedir.';
  return guess ? '' : 'Dê seu palpite: o que a API vai responder? Errar não atrapalha.';
}
/** FastAPI, aula 2: uma escolha para completar o endereço e o palpite; question completa a frase do palpite. */
export const choiceProblem = (field, missing, question) => value => !value[field] ? missing : value.guess ? '' : `Dê seu palpite: ${question} Errar não atrapalha.`;
export function messageProblem({ message, guess }) {
  const text = message.trim();
  if (!text) return 'Escreva a mensagem do commit.';
  if (text.length < 3) return 'Use pelo menos 3 letras, para a mensagem dizer alguma coisa.';
  if (text.length > 50) return 'Use até 50 caracteres. Mensagens curtas são mais fáceis de ler no histórico.';
  if (!/^[\p{L}\p{N} .,:;()+/#?-]+$/u.test(text)) return 'Aqui, use só letras, números e pontuação simples. Aspas, crase, $, ! e barra invertida têm outro papel no terminal.';
  if (!/\p{L}/u.test(text)) return 'Use palavras: só números não explicam a mudança.';
  return guess ? '' : 'Dê seu palpite: o que acontece com a primeira foto? Errar não atrapalha.';
}

/** GitHub, aula 2: a linha do .gitignore e, depois, o commit que o git revert desfaz. */
export function patternProblem({ pattern, guess }) {
  if (!pattern) return 'Escolha a linha do .gitignore.';
  return guess ? '' : 'Dê seu palpite: quantos arquivos novos vão sumir? Errar não atrapalha.';
}
export function revertProblem({ commit, guess }) {
  if (!commit) return 'Escolha o commit que você quer desfazer.';
  return guess ? '' : 'Dê seu palpite: quantas fotos vão ficar na parede? Errar não atrapalha.';
}

/** GitHub, aula 3: quantos commits fazer antes do git push e, depois, o primeiro comando para receber a novidade. */
export function sendProblem({ commits, guess }) {
  if (!commits) return 'Escolha quantos commits você quer fazer.';
  return guess ? '' : 'Dê seu palpite: quantos pacotes vão chegar? Errar não atrapalha.';
}
export function receiveProblem({ command, guess }) {
  if (!command) return 'Escolha o comando que vem depois de git.';
  return guess ? '' : 'Dê seu palpite: o README.md já aparece na sua pasta? Errar não atrapalha.';
}

/** GitHub, aula 4: o palpite ao voltar para a main, o que aconteceu nela e a linha que fica depois do conflito. */
export const backProblem = ({ guess }) => guess ? '' : 'Dê seu palpite: a mudança aparece na main? Errar não atrapalha.';
export function mainProblem({ main, guess }) {
  if (!main) return 'Escolha o que aconteceu na main.';
  return guess ? '' : 'Dê seu palpite: vai nascer um commit de união? Errar não atrapalha.';
}
export function lineProblem({ line, guess }) {
  if (!line) return 'Escolha a linha que fica no jogo.py.';
  return guess ? '' : 'Dê seu palpite: o Git já sabe que o conflito acabou? Errar não atrapalha.';
}

/** GitHub, aula 5: a descrição do pull request e o caminho da correção pedida na revisão. */
export function describeProblem({ description, guess }) {
  if (!description) return 'Escolha a descrição do pull request.';
  return guess ? '' : 'Dê seu palpite: a issue vai fechar sozinha? Errar não atrapalha.';
}
export function fixProblem({ fix, guess }) {
  if (!fix) return 'Escolha por onde vai a correção.';
  return guess ? '' : 'Dê seu palpite: a correção aparece no pull request #2? Errar não atrapalha.';
}

const durations = { welcome: 3400, ask: 1500, store: 3600, greet: 2600, 'without-quotes': 3000, 'name-error': 4600, fixed: 2600, 'store-name': 3800, 'store-age': 3200, 'store-height': 3200, 'store-freshman': 3600, show: 4000, blank: 1500, replace: 3800, 'show-again': 3200, 'type-error': 4600,
  'price-juice': 3000, 'price-pastry': 3400, multiply: 4600, add: 4000, 'show-total': 3200, pay: 3000, change: 4000, 'show-change': 3600, split: 4600, 'show-split': 4200,
  'store-total': 2400, 'store-people': 3400, 'zero-division': 4600,
  card: 3000, 'store-credits': 2800, question: 4600, answer: 4400, allow: 3800, spend: 4400, else: 4400, recharge: 4000, total: 4600, 'no-indent': 4200, 'indentation-error': 5200, 'fixed-indent': 5600,
  'printer-on': 3200, 'range-blank': 1500, 'range-values': 5800, turn: 3400, 'turn-next': 4200, badge: 4800, 'badge-next': 4000, 'range-end': 4800, 'queue-blank': 3400, 'queue-in': 4400,
  'while-true': 5200, 'while-again': 3600, 'queue-show': 3200, 'queue-show-next': 2600, 'queue-serve': 5000, 'queue-serve-next': 3600, 'while-false': 4800, 'queue-end': 4000,
  'text-range': 3800, 'range-error': 5400, 'fixed-range': 7000, 'endless-start': 3800, 'endless-ask': 3400, 'endless-show': 3000, 'endless-stop': 6000, 'endless-fixed': 7000,
  'list-create': 4400, 'list-append': 4800, 'position-blank': 1500, 'list-read': 5000, 'list-count': 3800, 'list-for': 5200, 'list-item': 3200, 'stock-create': 6000, 'order-blank': 1500,
  'order-set': 4200, 'amount-set': 2800, 'check-key': 5600, 'check-amount': 5400, 'order-take': 5200, 'order-deliver': 5800, 'order-short': 5200, 'order-missing': 5400,
  'position-start': 4800, 'position-error': 5600, 'position-fixed': 5200, 'key-start': 4600, 'key-error': 5600, 'key-fixed': 5400, 'tuple-create': 5200, 'tuple-read': 4400, 'tuple-error': 6600, 'tuple-fixed': 5600,
  'average-def': 7000, 'average-blank': 1500, 'average-call': 5000, 'average-enter': 6400, 'average-compute': 5200, 'average-return': 5400, 'average-store': 6400, 'average-print': 4000,
  'class-def': 6000, 'class-create': 5800, 'class-blank': 1500, 'class-turn': 4800, 'class-turn-next': 5000, 'class-call': 6400, 'class-check': 4200, 'class-return': 5200, 'class-print': 4600, 'class-last': 5800,
  'missing-start': 5000, 'missing-error': 6800, 'missing-fixed': 5000, 'printed-start': 4600, 'printed-show': 5600, 'printed-none': 6400, 'printed-fixed': 5200, 'scope-start': 4600, 'scope-back': 5400, 'scope-error': 4600, 'scope-fixed': 4600,
  'object-class': 7000, 'object-new': 6400, 'object-name': 6200, 'object-battery': 4800, 'object-blank': 1500, 'object-second': 6400, 'object-call': 5400, 'object-work': 6200, 'object-print': 5200, 'object-other': 5800,
  'family-class': 6600, 'family-children': 7200, 'family-blank': 1500, 'family-create': 6600, 'family-turn': 4400, 'family-turn-next': 4400, 'family-work': 6200, 'family-print': 4800, 'family-last': 6400,
  'self-start': 5400, 'self-error': 7200, 'self-fixed': 5000, 'attribute-start': 4800, 'attribute-error': 6000, 'attribute-fixed': 4800, 'hidden-start': 6000, 'hidden-error': 5000, 'hidden-fixed': 6200,
  'commit-folder': 5200, 'commit-init': 5800, 'commit-status': 7000, 'commit-blank': 1500, 'commit-add': 6200, 'commit-check': 6400, 'commit-photo': 6800, 'commit-rest': 6800, 'commit-edit': 6400, 'commit-changed': 5000, 'commit-restage': 5400, 'commit-message': 1500, 'commit-second': 6200, 'commit-log': 6800,
  'unstaged-start': 4400, 'unstaged-error': 6200, 'unstaged-fixed': 5000, 'outside-start': 4400, 'outside-error': 6400, 'outside-fixed': 5600, 'identity-start': 4800, 'identity-error': 7200, 'identity-fixed': 6400,
  'history-log': 5000, 'history-edit': 5600, 'history-diff': 7600, 'history-restore': 7000, 'history-status': 6600, 'history-blank': 1500, 'history-ignore': 7600, 'history-correct': 5600, 'history-keep': 6800, 'history-list': 7000, 'history-choose': 1500, 'history-revert': 7200, 'history-after': 6400, 'history-end': 7000,
  'misspelled-start': 5000, 'misspelled-error': 6200, 'misspelled-fixed': 5000, 'unsaved-start': 4800, 'unsaved-error': 6800, 'unsaved-fixed': 6800, 'late-start': 6400, 'late-error': 7600, 'late-fixed': 8200,
  'remote-start': 6800, 'remote-add': 7800, 'remote-first': 7600, 'remote-clone': 6800, 'remote-blank': 1500, 'remote-commit': 6800, 'remote-send': 6400, 'remote-colleague': 7600, 'remote-news': 5600, 'remote-choose': 4200, 'remote-fetch': 8000, 'remote-behind': 6200, 'remote-refused': 7800, 'remote-pull': 7600, 'remote-end': 7000,
  'address-start': 5200, 'address-error': 6000, 'address-fixed': 6400, 'repeated-start': 5600, 'repeated-error': 5400, 'repeated-fixed': 6600, 'diverged-start': 7200, 'diverged-error': 6200, 'diverged-join': 8000, 'diverged-fixed': 6400,
  'branch-start': 6400, 'branch-create': 6600, 'branch-commit': 7000, 'branch-blank': 1500, 'branch-back': 7400, 'branch-choose': 1500, 'branch-other': 6400, 'branch-merge': 7600, 'branch-dicas': 6600, 'branch-main': 7000, 'branch-conflict': 7400, 'branch-marks': 8600, 'branch-resolve': 1500, 'branch-edited': 7200, 'branch-added': 7000, 'branch-done': 5600, 'branch-end': 7400,
  'dirty-start': 5400, 'dirty-error': 7000, 'dirty-commit': 5000, 'dirty-fixed': 6600, 'unresolved-start': 5200, 'unresolved-error': 6000, 'unresolved-fixed': 6000, 'forgotten-start': 5800, 'forgotten-error': 7400, 'forgotten-fixed': 6000,
  'pr-start': 7000, 'pr-branch': 5200, 'pr-commit': 5600, 'pr-push': 7600, 'pr-describe': 1500, 'pr-open': 7800, 'pr-review': 8200, 'pr-changes': 7200, 'pr-choose': 1500, 'pr-fix': 8000, 'pr-return': 8400, 'pr-approve': 6000, 'pr-merge': 8400, 'pr-close': 6600, 'pr-pull': 7200, 'pr-end': 8200,
  'direct-start': 5400, 'direct-error': 6800, 'direct-fixed': 8200, 'blocked-start': 6800, 'blocked-error': 6600, 'blocked-fixed': 7400, 'stale-start': 6600, 'stale-error': 7200, 'stale-fixed': 7600,
  'api-import': 5600, 'api-app': 5800, 'api-function': 6000, 'api-blank': 1500, 'api-server': 7600, 'api-ask': 6800, 'api-find': 5200, 'api-run': 5800, 'api-answer': 7000, 'api-again': 6400, 'api-other': 1500,
  'missing-ask': 5600, 'missing-search': 6600, 'missing-answer': 7200, 'missing-docs': 7400, 'undecorated-start': 6400, 'undecorated-error': 6800, 'undecorated-fixed': 8200, 'typo-start': 5600, 'typo-error': 6800, 'typo-fixed': 6000, 'offline-start': 6800, 'offline-error': 7800, 'offline-fixed': 6200,
  'param-list': 7000, 'param-path': 7200, 'param-type': 6400, 'param-book': 1500, 'param-ask': 5800, 'param-convert': 7000, 'param-check': 5400, 'param-check-next': 4400, 'param-answer': 7000, 'filter-route': 8600, 'filter-author': 1500, 'filter-ask': 7000, 'filter-scan': 6600, 'filter-run': 6600, 'filter-answer': 7000,
  'type-again': 5600, 'type-bad': 1500, 'type-ask': 6600, 'type-check': 7400, 'type-answer': 7400, 'type-read': 8000, 'names-start': 6200, 'names-error': 8200, 'names-fixed': 6600, 'order-start': 7000, 'order-error': 8200, 'order-fixed': 6800, 'ghost-start': 6200, 'ghost-error': 7400, 'ghost-later': 7800,
  'body-model': 8000, 'body-fields': 6800, 'body-post': 7400, 'body-param': 7000, 'body-form': 1500, 'body-send': 6400, 'body-check': 7600, 'body-id': 7600, 'body-append': 5800, 'body-answer': 7400, 'wrong-form': 1500, 'wrong-send': 5600, 'wrong-check': 7400, 'wrong-answer': 6800, 'wrong-read': 7600, 'list-form': 1500, 'list-send': 6000, 'list-answer': 7400, 'list-end': 8200,
  'verb-start': 6400, 'verb-error': 7600, 'verb-fixed': 6200, 'loose-start': 7400, 'loose-error': 9000, 'loose-fixed': 6000, 'comma-start': 6400, 'comma-error': 7600, 'comma-fixed': 6200
};
export const stepDuration = step => durations[step?.id] || 3000;
