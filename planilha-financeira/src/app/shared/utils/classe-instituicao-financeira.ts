export function classeInstituicaoFinanceira(nome: string): string {
  const nomeNormalizado = nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  if (nomeNormalizado.includes('nubank') || /(?:^|\W)nu(?:\W|$)/.test(nomeNormalizado)) {
    return 'nome-cartao--nubank';
  }
  if (nomeNormalizado.includes('itau')) {
    return 'nome-cartao--itau';
  }
  if (/(?:^|\W)inter(?:\W|$)/.test(nomeNormalizado)) {
    return 'nome-cartao--inter';
  }
  if (nomeNormalizado.includes('santander') || nomeNormalizado.includes('bradesco')) {
    return 'nome-cartao--vermelho';
  }
  if (/(?:^|\W)caixa(?:\W|$)/.test(nomeNormalizado)) {
    return 'nome-cartao--caixa';
  }
  if (/(?:^|\W)c6(?:\W|$)/.test(nomeNormalizado)) {
    return 'nome-cartao--c6';
  }
  if (nomeNormalizado.includes('neon')) {
    return 'nome-cartao--neon';
  }
  if (nomeNormalizado.includes('sicoob') || nomeNormalizado.includes('sicredi')) {
    return 'nome-cartao--cooperativa';
  }
  if (nomeNormalizado.includes('banco do brasil') || nomeNormalizado.includes('ourocard')) {
    return 'nome-cartao--banco-do-brasil';
  }
  if (nomeNormalizado.includes('mercado pago') || nomeNormalizado.includes('mercadopago')) {
    return 'nome-cartao--mercado-pago';
  }
  if (nomeNormalizado.includes('picpay')) {
    return 'nome-cartao--picpay';
  }
  if (nomeNormalizado.includes('sofisa')) {
    return 'nome-cartao--sofisa';
  }
  return '';
}
