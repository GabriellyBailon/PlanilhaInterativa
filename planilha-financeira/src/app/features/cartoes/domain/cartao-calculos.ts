import { CartaoCredito, CompraCartao, GastoCartao } from './cartao.model';

export const NOME_CARTAO_MAXIMO = 80;

export function sanitizarNomeCartao(nome: string): string {
  return nome.trim().slice(0, NOME_CARTAO_MAXIMO);
}

export function nomeCartaoValido(nome: string): boolean {
  return sanitizarNomeCartao(nome).length > 0;
}

export function numeroPositivo(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isFinite(valor) && valor > 0;
}

export function numeroNaoNegativo(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isFinite(valor) && valor >= 0;
}

export function normalizarDiaVencimento(dia: unknown): number | null {
  const numero = typeof dia === 'number' ? dia : Number(dia);
  if (!Number.isInteger(numero) || numero < 1 || numero > 31) {
    return null;
  }
  return numero;
}

export function diaVencimentoValido(dia: unknown): boolean {
  return normalizarDiaVencimento(dia) !== null;
}

export function gastoCartaoValido(descricao: string, valor: unknown): boolean {
  return descricao.trim().length > 0 && numeroPositivo(valor);
}

export function compraCartaoValida(
  descricao: string,
  valorTotal: unknown,
  parcelas: unknown,
): boolean {
  return (
    descricao.trim().length > 0 &&
    numeroPositivo(valorTotal) &&
    typeof parcelas === 'number' &&
    Number.isInteger(parcelas) &&
    parcelas > 0
  );
}

export function cartaoCadastroValido(
  nome: string,
  limite: unknown,
  diaVencimento: unknown,
  valorFatura: unknown,
): boolean {
  return (
    nomeCartaoValido(nome) &&
    numeroPositivo(limite) &&
    diaVencimentoValido(diaVencimento) &&
    numeroNaoNegativo(valorFatura)
  );
}

export function somarGastos(gastos: GastoCartao[]): number {
  return gastos.reduce((total, gasto) => total + gasto.valor, 0);
}

export function valorParcelaCompra(compra: Pick<CompraCartao, 'valorTotal' | 'parcelas'>): number {
  return Math.round((compra.valorTotal / compra.parcelas) * 100) / 100;
}

export function somarParcelasMensais(compras: CompraCartao[]): number {
  return compras.reduce((total, compra) => total + valorParcelaCompra(compra), 0);
}

export function somarCompras(compras: CompraCartao[]): number {
  return compras.reduce((total, compra) => total + compra.valorTotal, 0);
}

export function valorFaturaProjetada(
  cartao: Pick<CartaoCredito, 'valorFatura' | 'compras'>,
): number {
  return cartao.valorFatura + somarParcelasMensais(cartao.compras);
}

export function limiteComprometido(
  cartao: Pick<CartaoCredito, 'valorFatura' | 'compras'>,
): number {
  return cartao.valorFatura + somarCompras(cartao.compras);
}

export function limiteDisponivel(
  cartao: Pick<CartaoCredito, 'limite' | 'valorFatura' | 'compras'>,
): number {
  return cartao.limite - limiteComprometido(cartao);
}

export function somarLimites(cartoes: CartaoCredito[]): number {
  return cartoes.reduce((total, cartao) => total + cartao.limite, 0);
}

export function somarFaturas(cartoes: CartaoCredito[]): number {
  return cartoes.reduce((total, cartao) => total + valorFaturaProjetada(cartao), 0);
}

export function somarLimitesComprometidos(cartoes: CartaoCredito[]): number {
  return cartoes.reduce((total, cartao) => total + limiteComprometido(cartao), 0);
}

export function somarGastosDosCartoes(cartoes: CartaoCredito[]): number {
  return cartoes.reduce((total, cartao) => total + somarGastos(cartao.gastos), 0);
}

export function classeValorFinanceiro(valor: number): string {
  if (valor < 0) {
    return 'saldo-negativo';
  }
  if (valor > 100) {
    return 'saldo-positivo';
  }
  return 'saldo-alerta';
}
