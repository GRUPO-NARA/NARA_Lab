/** Separa os trechos entre crases para exibi-los como código, sem interpretar HTML. */
export function splitCode(text) {
  return text.split('`').map((part, index) => index % 2 ? { text: part, code: true } : { text: part }).filter(part => part.text);
}

/** Destaque mínimo da sintaxe usada nas aulas: comandos, textos entre aspas, números e True/False. */
export function highlight(line) {
  return line.split(/("[^"]*"|\b(?:print|input)\b|\b(?:\d+(?:\.\d+)?|True|False)\b)/).filter(Boolean)
    .map(text => ({ text, kind: text.startsWith('"') ? 'text' : text === 'print' || text === 'input' ? 'command' : /^(\d+(\.\d+)?|True|False)$/.test(text) ? 'number' : 'plain' }));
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

const durations = { welcome: 3400, ask: 1500, store: 3600, greet: 2600, 'without-quotes': 3000, 'name-error': 4600, fixed: 2600, 'store-name': 3800, 'store-age': 3200, 'store-height': 3200, 'store-freshman': 3600, show: 4000, blank: 1500, replace: 3800, 'show-again': 3200, 'type-error': 4600,
  'price-juice': 3000, 'price-pastry': 3400, multiply: 4600, add: 4000, 'show-total': 3200, pay: 3000, change: 4000, 'show-change': 3600, split: 4600, 'show-split': 4200,
  'store-total': 2400, 'store-people': 3400, 'zero-division': 4600 };
export const stepDuration = step => durations[step?.id] || 3000;
