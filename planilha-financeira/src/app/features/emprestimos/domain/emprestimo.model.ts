export interface Emprestimo {
  id: number;
  credor: string;
  valorContratado: number;
  valorInicial?: number;
  iof?: number;
  valorParcela: number;
  parcelas: number;
  parcelasPagas: number;
  diaVencimento: number;
}

export interface NovoEmprestimo {
  credor: string;
  valorInicial: number;
  valorParcela: number;
  parcelas: number;
  parcelasPagas: number;
  diaVencimento: number;
}

export interface ParcelaEmprestimoProjetada {
  numero: number;
  mesReferencia: Date;
  valor: number;
  saldoAposPagamento: number;
  paga: boolean;
}

export interface EstadoEmprestimos {
  emprestimos: Emprestimo[];
  nextId: number;
}
