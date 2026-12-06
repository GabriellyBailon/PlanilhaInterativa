export interface Emprestimo {
  id: number;
  credor: string;
  valorContratado: number;
  valorParcela: number;
  parcelas: number;
  parcelasPagas: number;
  diaVencimento: number;
}

export interface NovoEmprestimo {
  credor: string;
  valorContratado: number;
  valorParcela: number;
  parcelas: number;
  parcelasPagas: number;
  diaVencimento: number;
}

export interface EstadoEmprestimos {
  emprestimos: Emprestimo[];
  nextId: number;
}
