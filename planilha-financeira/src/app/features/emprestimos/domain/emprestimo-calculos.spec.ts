import {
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
});
