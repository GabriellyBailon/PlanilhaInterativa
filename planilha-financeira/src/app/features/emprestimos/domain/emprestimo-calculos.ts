import {
  Emprestimo,
  NovoEmprestimo,
  ParcelaEmprestimoProjetada,
} from './emprestimo.model';

export type PosicaoParcelasAdiantadas = 'proximas' | 'ultimas';

export interface SimulacaoAdiantamentoParcelas {
  parcelasAdiantadas: number;
  parcelasRestantes: number;
  valorParaAntecipar: number;
  novoTotalEstimado: number;
  economiaEstimada: number;
}

export const CREDOR_MAXIMO = 80;
const IOF_ADICIONAL_PF = 0.0038;
const IOF_DIARIO_PF = 0.000082;
const IOF_DIAS_MAXIMOS = 365;

export function emprestimoValido(emprestimo: NovoEmprestimo): boolean {
  return (
    emprestimo.credor.trim().length > 0 &&
    emprestimo.credor.trim().length <= CREDOR_MAXIMO &&
    numeroPositivo(emprestimo.valorInicial) &&
    calcularIof(emprestimo.valorInicial, emprestimo.parcelas) !== null &&
    numeroPositivo(emprestimo.valorParcela) &&
    Number.isInteger(emprestimo.parcelas) &&
    emprestimo.parcelas > 0 &&
    Number.isInteger(emprestimo.parcelasPagas) &&
    emprestimo.parcelasPagas >= 0 &&
    emprestimo.parcelasPagas <= emprestimo.parcelas &&
    Number.isInteger(emprestimo.diaVencimento) &&
    emprestimo.diaVencimento >= 1 &&
    emprestimo.diaVencimento <= 31
  );
}

export function calcularIof(valorInicial: number, parcelas: number): number | null {
  const taxaPercentual = taxaIofPercentual(parcelas);
  if (!numeroPositivo(valorInicial) || taxaPercentual === null) {
    return null;
  }

  return arredondarCentavos((valorInicial * taxaPercentual) / 100);
}

export function taxaIofPercentual(parcelas: number): number | null {
  const dias = diasIofConsiderados(parcelas);
  if (dias === null) {
    return null;
  }

  return (IOF_ADICIONAL_PF + IOF_DIARIO_PF * dias) * 100;
}

export function diasIofConsiderados(parcelas: number): number | null {
  if (!Number.isInteger(parcelas) || parcelas < 1) {
    return null;
  }

  return Math.min(parcelas * 30, IOF_DIAS_MAXIMOS);
}

export function valorContratadoComIof(valorInicial: number, parcelas: number): number | null {
  const iof = calcularIof(valorInicial, parcelas);
  return iof === null ? null : arredondarCentavos(valorInicial + iof);
}

export function parcelasRestantes(emprestimo: Emprestimo): number {
  return Math.max(0, emprestimo.parcelas - emprestimo.parcelasPagas);
}

export function cronogramaParcelasEmprestimo(
  emprestimo: Emprestimo,
  referencia: Date = new Date(),
): ParcelaEmprestimoProjetada[] {
  const mesAtual = new Date(referencia.getFullYear(), referencia.getMonth(), 1);
  const primeiroMes = new Date(
    mesAtual.getFullYear(),
    mesAtual.getMonth() - emprestimo.parcelasPagas,
    1,
  );
  const totalProgramado = emprestimo.parcelas * emprestimo.valorParcela;

  return Array.from({ length: emprestimo.parcelas }, (_, indice) => ({
    numero: indice + 1,
    mesReferencia: new Date(
      primeiroMes.getFullYear(),
      primeiroMes.getMonth() + indice,
      1,
    ),
    valor: emprestimo.valorParcela,
    saldoAposPagamento: arredondarCentavos(
      Math.max(0, totalProgramado - (indice + 1) * emprestimo.valorParcela),
    ),
    paga: indice < emprestimo.parcelasPagas,
  }));
}

export function saldoDevedor(emprestimo: Emprestimo): number {
  return arredondarCentavos(parcelasRestantes(emprestimo) * emprestimo.valorParcela);
}

export function valorTotalPagoEstimado(
  emprestimo: Pick<Emprestimo, 'valorParcela' | 'parcelas'>,
): number {
  return arredondarCentavos(emprestimo.valorParcela * emprestimo.parcelas);
}

export function jurosTotaisEstimados(
  emprestimo: Pick<Emprestimo, 'valorContratado' | 'valorParcela' | 'parcelas'>,
): number {
  return arredondarCentavos(
    valorTotalPagoEstimado(emprestimo) - emprestimo.valorContratado,
  );
}

export function taxaJurosMensalEstimada(
  emprestimo: Pick<Emprestimo, 'valorContratado' | 'valorParcela' | 'parcelas'>,
): number | null {
  const { valorContratado, valorParcela, parcelas } = emprestimo;
  const totalProgramado = valorParcela * parcelas;
  if (totalProgramado < valorContratado - 0.005) {
    return null;
  }
  if (Math.abs(totalProgramado - valorContratado) <= 0.005) {
    return 0;
  }

  let inferior = 0;
  let superior = 1;
  while (valorPresenteParcelas(valorParcela, parcelas, superior) > valorContratado) {
    superior *= 2;
  }

  for (let tentativa = 0; tentativa < 100; tentativa += 1) {
    const meio = (inferior + superior) / 2;
    if (valorPresenteParcelas(valorParcela, parcelas, meio) > valorContratado) {
      inferior = meio;
    } else {
      superior = meio;
    }
  }

  return (inferior + superior) / 2;
}

export function simularAdiantamentoParcelas(
  emprestimo: Emprestimo,
  quantidade: number,
  posicao: PosicaoParcelasAdiantadas,
  referencia: Date = new Date(),
): SimulacaoAdiantamentoParcelas | null {
  const restantes = parcelasRestantes(emprestimo);
  const taxa = taxaJurosMensalEstimada(emprestimo);
  if (
    taxa === null ||
    !Number.isInteger(quantidade) ||
    quantidade < 1 ||
    quantidade > restantes
  ) {
    return null;
  }

  const fracaoAteVencimento = fracaoMesAteVencimento(emprestimo, referencia);
  const primeiroPrazo = posicao === 'proximas' ? 0 : restantes - quantidade;
  let valorParaAntecipar = 0;
  for (let indice = 0; indice < quantidade; indice += 1) {
    const prazo = fracaoAteVencimento + primeiroPrazo + indice;
    valorParaAntecipar += emprestimo.valorParcela / Math.pow(1 + taxa, prazo);
  }

  valorParaAntecipar = arredondarCentavos(valorParaAntecipar);
  const parcelasRestantesDepois = restantes - quantidade;
  const totalNominalRestante = restantes * emprestimo.valorParcela;
  const novoTotalEstimado =
    valorParaAntecipar + parcelasRestantesDepois * emprestimo.valorParcela;

  return {
    parcelasAdiantadas: quantidade,
    parcelasRestantes: parcelasRestantesDepois,
    valorParaAntecipar,
    novoTotalEstimado: arredondarCentavos(novoTotalEstimado),
    economiaEstimada: arredondarCentavos(totalNominalRestante - novoTotalEstimado),
  };
}

export function saldoDevedorTotal(emprestimos: Emprestimo[]): number {
  return arredondarCentavos(emprestimos.reduce((total, item) => total + saldoDevedor(item), 0));
}

export function parcelasMensaisTotal(emprestimos: Emprestimo[]): number {
  return arredondarCentavos(
    emprestimos.reduce(
      (total, item) => total + (parcelasRestantes(item) > 0 ? item.valorParcela : 0),
      0,
    ),
  );
}

export function valorContratadoTotal(emprestimos: Emprestimo[]): number {
  return arredondarCentavos(
    emprestimos.reduce((total, item) => total + item.valorContratado, 0),
  );
}

function numeroPositivo(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isFinite(valor) && valor > 0;
}

function valorPresenteParcelas(valorParcela: number, parcelas: number, taxa: number): number {
  return (valorParcela * -Math.expm1(-parcelas * Math.log1p(taxa))) / taxa;
}

function fracaoMesAteVencimento(emprestimo: Emprestimo, referencia: Date): number {
  const ano = referencia.getFullYear();
  const mes = referencia.getMonth();
  const diasNoMes = new Date(ano, mes + 1, 0).getDate();
  const diaVencimento = Math.min(emprestimo.diaVencimento, diasNoMes);
  const hoje = Date.UTC(ano, mes, referencia.getDate());
  const vencimento = Date.UTC(ano, mes, diaVencimento);
  const diasAteVencimento = Math.max(0, (vencimento - hoje) / 86_400_000);

  return diasAteVencimento / diasNoMes;
}

function arredondarCentavos(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}
