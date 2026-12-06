import {
  cartaoCadastroValido,
  classeValorFinanceiro,
  compraCartaoValida,
  diaVencimentoValido,
  gastoCartaoValido,
  limiteDisponivel,
  nomeCartaoValido,
  numeroNaoNegativo,
  numeroPositivo,
  sanitizarNomeCartao,
  somarFaturas,
  somarGastos,
  somarGastosDosCartoes,
  somarLimites,
  somarLimitesComprometidos,
  somarParcelasMensais,
  valorFaturaProjetada,
  limiteComprometido,
} from './cartao-calculos';
import { CartaoCredito } from './cartao.model';

describe('Cálculos de cartões de crédito', () => {
  const cartaoNubank: CartaoCredito = {
    id: 1,
    nome: 'Nubank',
    limite: 2000,
    diaVencimento: 10,
    valorFatura: 350,
    gastos: [
      { id: 1, descricao: 'Mercado', valor: 120 },
      { id: 2, descricao: 'Farmácia', valor: 80 },
    ],
    compras: [{ id: 1, descricao: 'Notebook', valorTotal: 1200, parcelas: 12 }],
  };

  const cartaoInter: CartaoCredito = {
    id: 2,
    nome: 'Inter',
    limite: 1500,
    diaVencimento: 5,
    valorFatura: 0,
    gastos: [],
    compras: [],
  };

  it('sanitiza e valida o nome do cartão', () => {
    expect(sanitizarNomeCartao('  Nubank  ')).toBe('Nubank');
    expect(sanitizarNomeCartao('a'.repeat(90)).length).toBe(80);
    expect(nomeCartaoValido('  ')).toBeFalse();
    expect(nomeCartaoValido('Visa')).toBeTrue();
  });

  it('valida números, vencimento, gastos e cadastro', () => {
    expect(numeroPositivo(10)).toBeTrue();
    expect(numeroPositivo(0)).toBeFalse();
    expect(numeroPositivo(Number.NaN)).toBeFalse();
    expect(numeroNaoNegativo(0)).toBeTrue();
    expect(numeroNaoNegativo(-1)).toBeFalse();
    expect(diaVencimentoValido(1)).toBeTrue();
    expect(diaVencimentoValido('31')).toBeTrue();
    expect(diaVencimentoValido(0)).toBeFalse();
    expect(diaVencimentoValido(32)).toBeFalse();
    expect(diaVencimentoValido(10.5)).toBeFalse();
    expect(diaVencimentoValido('abc')).toBeFalse();
    expect(gastoCartaoValido('  Mercado', 20)).toBeTrue();
    expect(gastoCartaoValido(' ', 20)).toBeFalse();
    expect(gastoCartaoValido('Mercado', 0)).toBeFalse();
    expect(compraCartaoValida('Notebook', 1200, 12)).toBeTrue();
    expect(compraCartaoValida(' ', 1200, 12)).toBeFalse();
    expect(compraCartaoValida('Notebook', 0, 12)).toBeFalse();
    expect(compraCartaoValida('Notebook', 1200, 0)).toBeFalse();
    expect(compraCartaoValida('Notebook', 1200, 1.5)).toBeFalse();
    expect(cartaoCadastroValido('Visa', 1000, 10, 0)).toBeTrue();
    expect(cartaoCadastroValido(' ', 1000, 10, 0)).toBeFalse();
    expect(cartaoCadastroValido('Visa', 0, 10, 0)).toBeFalse();
    expect(cartaoCadastroValido('Visa', 1000, 40, 0)).toBeFalse();
    expect(cartaoCadastroValido('Visa', 1000, 10, -1)).toBeFalse();
  });

  it('soma gastos, limites e faturas e calcula o limite disponível', () => {
    expect(somarGastos(cartaoNubank.gastos)).toBe(200);
    expect(limiteDisponivel(cartaoNubank)).toBe(450);
    expect(somarLimites([cartaoNubank, cartaoInter])).toBe(3500);
    expect(somarFaturas([cartaoNubank, cartaoInter])).toBe(450);
    expect(somarParcelasMensais(cartaoNubank.compras)).toBe(100);
    expect(valorFaturaProjetada(cartaoNubank)).toBe(450);
    expect(limiteComprometido(cartaoNubank)).toBe(1550);
    expect(somarLimitesComprometidos([cartaoNubank, cartaoInter])).toBe(1550);
    expect(somarGastosDosCartoes([cartaoNubank, cartaoInter])).toBe(200);
    expect(somarGastos([])).toBe(0);
    expect(somarLimites([])).toBe(0);
  });

  it('classifica valores financeiros como na planilha', () => {
    expect(classeValorFinanceiro(-1)).toBe('saldo-negativo');
    expect(classeValorFinanceiro(0)).toBe('saldo-alerta');
    expect(classeValorFinanceiro(100)).toBe('saldo-alerta');
    expect(classeValorFinanceiro(101)).toBe('saldo-positivo');
  });
});
