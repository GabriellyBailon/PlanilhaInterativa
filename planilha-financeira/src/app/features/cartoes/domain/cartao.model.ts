export interface GastoCartao {
  id: number;
  descricao: string;
  valor: number;
  criadoEm?: string;
}

export interface CompraCartao {
  id: number;
  descricao: string;
  valorTotal: number;
  parcelas: number;
  parcelaAtual?: number;
  parcelaAtualPaga?: boolean;
  mesReferencia?: string;
  criadoEm?: string;
}

export interface CartaoCredito {
  id: number;
  nome: string;
  limite: number;
  diaVencimento: number;
  valorFatura: number;
  gastos: GastoCartao[];
  compras: CompraCartao[];
}

export interface EstadoCartoes {
  cartoes: CartaoCredito[];
  nextId: number;
  nextGastoId: number;
  nextCompraId: number;
}

export interface NovoCartao {
  nome: string;
  limite: number;
  diaVencimento: number;
  valorFatura: number;
}

export interface NovoGastoCartao {
  descricao: string;
  valor: number;
}

export interface NovaCompraCartao {
  descricao: string;
  valorTotal: number;
  parcelas: number;
  parcelaAtual: number;
  parcelaAtualPaga: boolean;
}

export interface EdicaoGastoAtiva {
  cartaoId: number;
  gastoId: number;
}
