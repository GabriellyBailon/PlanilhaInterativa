import {
  cronogramaParcelasEmprestimo,
  jurosTotaisEstimados,
  taxaJurosMensalEstimada,
  valorTotalPagoEstimado,
} from './emprestimo-calculos';

describe('Cálculos de empréstimos', () => {
  it('estima o valor total pago e os juros totais usando todas as parcelas', () => {
    const emprestimo = {
      valorContratado: 1000,
      valorParcela: 100,
      parcelas: 12,
    };

    expect(valorTotalPagoEstimado(emprestimo)).toBe(1200);
    expect(jurosTotaisEstimados(emprestimo)).toBe(200);
  });

  it('estima a taxa mensal efetiva implícita nas parcelas fixas', () => {
    const taxaMensal = 0.01;
    const parcelas = 12;
    const valorContratado = 1000;
    const valorParcela =
      (valorContratado * taxaMensal) / (1 - Math.pow(1 + taxaMensal, -parcelas));

    expect(
      taxaJurosMensalEstimada({ valorContratado, valorParcela, parcelas }),
    ).toBeCloseTo(taxaMensal, 8);
  });

  it('retorna taxa zero quando não há custo financeiro e não estima taxa positiva impossível', () => {
    expect(
      taxaJurosMensalEstimada({
        valorContratado: 1000,
        valorParcela: 100,
        parcelas: 10,
      }),
    ).toBe(0);
    expect(
      taxaJurosMensalEstimada({
        valorContratado: 1100,
        valorParcela: 100,
        parcelas: 10,
      }),
    ).toBeNull();
  });

  it('projeta todas as parcelas com meses estimados e saldo após cada pagamento', () => {
    const cronograma = cronogramaParcelasEmprestimo(
      {
        id: 1,
        credor: 'Banco',
        valorContratado: 300,
        valorParcela: 100,
        parcelas: 3,
        parcelasPagas: 1,
        diaVencimento: 15,
      },
      new Date(2026, 0, 20),
    );

    expect(cronograma.map(({ mesReferencia }) => mesReferencia)).toEqual([
      new Date(2025, 11, 1),
      new Date(2026, 0, 1),
      new Date(2026, 1, 1),
    ]);
    expect(cronograma.map(({ saldoAposPagamento }) => saldoAposPagamento)).toEqual([
      200, 100, 0,
    ]);
    expect(cronograma.map(({ paga }) => paga)).toEqual([true, false, false]);
  });

  it('mantém o cronograma anterior ao mês atual quando o empréstimo está quitado', () => {
    const cronograma = cronogramaParcelasEmprestimo(
      {
        id: 1,
        credor: 'Banco',
        valorContratado: 200,
        valorParcela: 100,
        parcelas: 2,
        parcelasPagas: 2,
        diaVencimento: 15,
      },
      new Date(2026, 0, 20),
    );

    expect(cronograma.map(({ mesReferencia }) => mesReferencia)).toEqual([
      new Date(2025, 10, 1),
      new Date(2025, 11, 1),
    ]);
    expect(cronograma.every(({ paga, saldoAposPagamento }) => paga && saldoAposPagamento >= 0))
      .toBeTrue();
  });
});
