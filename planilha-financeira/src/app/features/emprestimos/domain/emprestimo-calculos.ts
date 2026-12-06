import {
  Emprestimo,
  NovoEmprestimo,
  ParcelaEmprestimoProjetada,
} from './emprestimo.model';

export const CREDOR_MAXIMO = 80;

export function emprestimoValido(emprestimo: NovoEmprestimo): boolean {
  return (
    emprestimo.credor.trim().length > 0 &&
    emprestimo.credor.trim().length <= CREDOR_MAXIMO &&
    numeroPositivo(emprestimo.valorContratado) &&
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

function arredondarCentavos(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}
