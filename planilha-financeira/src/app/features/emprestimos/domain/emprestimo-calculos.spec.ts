import {
  calcularIof,
  cronogramaParcelasEmprestimo,
  diasIofConsiderados,
  jurosTotaisEstimados,
  simularAdiantamentoParcelas,
  taxaJurosMensalEstimada,
  taxaIofPercentual,
  valorTotalPagoEstimado,
} from './emprestimo-calculos';

describe('Cálculos de empréstimos', () => {
  it('estima o IOF simplificado sobre o valor inicial e limita a alíquota diária a 365 dias', () => {
    expect(calcularIof(1000, 10)).toBe(28.4);
    expect(calcularIof(1000, 24)).toBe(33.73);
    expect(taxaIofPercentual(10)).toBeCloseTo(2.84, 8);
    expect(taxaIofPercentual(24)).toBeCloseTo(3.373, 8);
    expect(diasIofConsiderados(10)).toBe(300);
    expect(diasIofConsiderados(13)).toBe(365);
    expect(diasIofConsiderados(24)).toBe(365);
    expect(diasIofConsiderados(0)).toBeNull();
    expect(diasIofConsiderados(1.5)).toBeNull();
    expect(taxaIofPercentual(0)).toBeNull();
    expect(calcularIof(0, 10)).toBeNull();
    expect(calcularIof(1000, 0)).toBeNull();
  });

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

  it('simula a antecipação das próximas ou das últimas parcelas restantes', () => {
    const emprestimo = {
      id: 1,
      credor: 'Banco',
      valorContratado: 1000,
      valorParcela: 120,
      parcelas: 10,
      parcelasPagas: 2,
      diaVencimento: 15,
    };

    const proximas = simularAdiantamentoParcelas(emprestimo, 2, 'proximas');
    const ultimas = simularAdiantamentoParcelas(emprestimo, 2, 'ultimas');

    expect(proximas?.parcelasRestantes).toBe(6);
    expect(proximas?.valorParaAntecipar).toBeGreaterThan(0);
    expect(proximas?.economiaEstimada).toBeGreaterThan(0);
    expect(ultimas?.parcelasRestantes).toBe(6);
    expect(ultimas?.valorParaAntecipar).toBeLessThan(proximas?.valorParaAntecipar ?? 0);
    expect(ultimas?.economiaEstimada).toBeGreaterThan(proximas?.economiaEstimada ?? 0);
  });

  it('permite taxa zero e bloqueia simulação quando não é possível estimar juros', () => {
    const semJuros = {
      id: 1,
      credor: 'Banco',
      valorContratado: 1000,
      valorParcela: 100,
      parcelas: 10,
      parcelasPagas: 2,
      diaVencimento: 15,
    };
    const taxaNaoEstimavel = { ...semJuros, valorContratado: 1100 };

    expect(simularAdiantamentoParcelas(semJuros, 2, 'ultimas')).toEqual({
      parcelasAdiantadas: 2,
      parcelasRestantes: 6,
      valorParaAntecipar: 200,
      novoTotalEstimado: 800,
      economiaEstimada: 0,
    });
    expect(simularAdiantamentoParcelas(taxaNaoEstimavel, 2, 'ultimas')).toBeNull();
    expect(simularAdiantamentoParcelas(semJuros, 0, 'ultimas')).toBeNull();
    expect(simularAdiantamentoParcelas(semJuros, 9, 'ultimas')).toBeNull();
  });

  it('proporciona o desconto da parcela atual até o vencimento e não desconta após ele', () => {
    const emprestimo = {
      id: 1,
      credor: 'Banco',
      valorContratado: 1000,
      valorParcela: 120,
      parcelas: 10,
      parcelasPagas: 2,
      diaVencimento: 25,
    };
    const referencia = new Date(2026, 0, 15);
    const taxa = taxaJurosMensalEstimada(emprestimo);
    const prazoProporcional = 10 / 31;
    const valorEsperado = Math.round(
      (emprestimo.valorParcela / Math.pow(1 + (taxa ?? 0), prazoProporcional)) * 100,
    ) / 100;

    expect(
      simularAdiantamentoParcelas(emprestimo, 1, 'proximas', referencia)?.valorParaAntecipar,
    ).toBe(valorEsperado);
    expect(
      simularAdiantamentoParcelas(
        { ...emprestimo, diaVencimento: 14 },
        1,
        'proximas',
        referencia,
      )?.valorParaAntecipar,
    ).toBe(120);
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
