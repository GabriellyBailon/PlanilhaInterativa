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
  parcelaAtual: unknown = 1,
  parcelaAtualPaga: unknown = false,
): boolean {
  return (
    descricao.trim().length > 0 &&
    numeroPositivo(valorTotal) &&
    typeof parcelas === 'number' &&
    Number.isInteger(parcelas) &&
    parcelas > 0 &&
    typeof parcelaAtual === 'number' &&
    Number.isInteger(parcelaAtual) &&
    parcelaAtual >= 1 &&
    parcelaAtual <= parcelas &&
    typeof parcelaAtualPaga === 'boolean'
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

export function parcelaAtualCompra(compra: CompraCartao, hoje = new Date()): number {
  const mesesDecorridos = mesesDesdeReferencia(compra, hoje);
  return Math.min(compra.parcelas, (compra.parcelaAtual ?? 1) + mesesDecorridos);
}

export function parcelasRestantesCompra(compra: CompraCartao, hoje = new Date()): number {
  const mesesDecorridos = mesesDesdeReferencia(compra, hoje);
  const parcelaInicial = compra.parcelaAtual ?? 1;
  const parcelasPagas =
    parcelaInicial - 1 +
    mesesDecorridos +
    (mesesDecorridos === 0 && compra.parcelaAtualPaga ? 1 : 0);
  return Math.max(0, compra.parcelas - Math.min(compra.parcelas, parcelasPagas));
}

export function parcelaDoMesCompra(compra: CompraCartao, hoje = new Date()): number {
  if (parcelasRestantesCompra(compra, hoje) === 0) {
    return 0;
  }
  if (mesesDesdeReferencia(compra, hoje) === 0 && compra.parcelaAtualPaga) {
    return 0;
  }
  return valorParcelaCompra(compra);
}

export function valorRestanteCompra(compra: CompraCartao, hoje = new Date()): number {
  return arredondarCentavos(
    (compra.valorTotal * parcelasRestantesCompra(compra, hoje)) / compra.parcelas,
  );
}

export function mesQuitacaoCompra(compra: CompraCartao): Date {
  const referencia = referenciaCompra(compra, new Date());
  return new Date(referencia.ano, referencia.mes + compra.parcelas - (compra.parcelaAtual ?? 1), 1);
}

export function somarParcelasMensais(compras: CompraCartao[], hoje = new Date()): number {
  return arredondarCentavos(
    compras.reduce((total, compra) => total + parcelaDoMesCompra(compra, hoje), 0),
  );
}

export function somarCompras(compras: CompraCartao[], hoje = new Date()): number {
  return arredondarCentavos(
    compras.reduce((total, compra) => total + valorRestanteCompra(compra, hoje), 0),
  );
}

export function valorFaturaProjetada(
  cartao: Pick<CartaoCredito, 'valorFatura' | 'compras'>,
  hoje = new Date(),
): number {
  return cartao.valorFatura + somarParcelasMensais(cartao.compras, hoje);
}

export function limiteComprometido(
  cartao: Pick<CartaoCredito, 'valorFatura' | 'compras'>,
  hoje = new Date(),
): number {
  return cartao.valorFatura + somarCompras(cartao.compras, hoje);
}

export function limiteDisponivel(
  cartao: Pick<CartaoCredito, 'limite' | 'valorFatura' | 'compras'>,
  hoje = new Date(),
): number {
  return cartao.limite - limiteComprometido(cartao, hoje);
}

export function somarLimites(cartoes: CartaoCredito[]): number {
  return cartoes.reduce((total, cartao) => total + cartao.limite, 0);
}

export function somarFaturas(cartoes: CartaoCredito[], hoje = new Date()): number {
  return cartoes.reduce((total, cartao) => total + valorFaturaProjetada(cartao, hoje), 0);
}

export function somarLimitesComprometidos(
  cartoes: CartaoCredito[],
  hoje = new Date(),
): number {
  return cartoes.reduce((total, cartao) => total + limiteComprometido(cartao, hoje), 0);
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

function mesesDesdeReferencia(compra: CompraCartao, hoje: Date): number {
  const referencia = referenciaCompra(compra, hoje);
  return Math.max(0, (hoje.getFullYear() - referencia.ano) * 12 + hoje.getMonth() - referencia.mes);
}

function referenciaCompra(
  compra: CompraCartao,
  hoje: Date,
): { ano: number; mes: number } {
  const referencia = compra.mesReferencia;
  const partes = referencia?.match(/^(\d{4})-(\d{2})$/);
  if (partes) {
    const ano = Number(partes[1]);
    const mes = Number(partes[2]) - 1;
    if (mes >= 0 && mes <= 11) {
      return { ano, mes };
    }
  }

  if (compra.criadoEm) {
    const dataCriacao = new Date(compra.criadoEm);
    if (!Number.isNaN(dataCriacao.getTime())) {
      return { ano: dataCriacao.getFullYear(), mes: dataCriacao.getMonth() };
    }
  }
  return { ano: hoje.getFullYear(), mes: hoje.getMonth() };
}

function arredondarCentavos(valor: number): number {
  return Math.round(valor * 100) / 100;
}
