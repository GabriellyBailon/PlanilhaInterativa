import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SaudeFinanceiraPageComponent } from './saude-financeira-page.component';

describe('Página de saúde financeira', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [SaudeFinanceiraPageComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('avalia separadamente economias, faturas e parcelas usando a renda da planilha', () => {
    localStorage.setItem(
      'planilha-financeira:v1',
      JSON.stringify({
        entradas: [{ id: 1, descricao: 'Salário', valor: 5000 }],
        saidas: [],
        economias: [{ id: 2, descricao: 'Reserva', valor: 1000 }],
        nextId: 3,
      }),
    );
    localStorage.setItem(
      'cartoes-credito:v1',
      JSON.stringify({
        cartoes: [
          {
            id: 1,
            nome: 'Cartão',
            limite: 5000,
            diaVencimento: 10,
            valorFatura: 1501,
            gastos: [],
            compras: [],
          },
        ],
        nextId: 2,
        nextGastoId: 1,
        nextCompraId: 1,
      }),
    );
    localStorage.setItem(
      'emprestimos:v1',
      JSON.stringify({
        emprestimos: [
          {
            id: 1,
            credor: 'Banco',
            valorContratado: 10000,
            valorParcela: 1500,
            parcelas: 10,
            parcelasPagas: 0,
            diaVencimento: 10,
          },
        ],
        nextId: 2,
      }),
    );

    const fixture = TestBed.createComponent(SaudeFinanceiraPageComponent);
    fixture.detectChanges();
    const pagina = fixture.componentInstance;

    expect(pagina.rendaMensal).toBe(5000);
    expect(pagina.checks[0].percentual).toBe(20);
    expect(pagina.checks[1].percentual).toBeCloseTo(30.02, 2);
    expect(pagina.checks[2].percentual).toBe(30);
    expect(pagina.checks.map(({ estado }) => estado)).toEqual([
      'adequado',
      'atencao',
      'adequado',
    ]);
    expect(fixture.nativeElement.querySelectorAll('.check-card').length).toBe(3);
    expect(fixture.nativeElement.textContent).toContain('Faturas de cartão');
  });

  it('não calcula percentuais nem aprova indicadores sem renda registrada', () => {
    const fixture = TestBed.createComponent(SaudeFinanceiraPageComponent);
    fixture.detectChanges();
    const pagina = fixture.componentInstance;

    expect(pagina.checks.map(({ percentual }) => percentual)).toEqual([null, null, null]);
    expect(pagina.checks.map(({ estado }) => estado)).toEqual([
      'sem-renda',
      'sem-renda',
      'sem-renda',
    ]);
    expect(fixture.nativeElement.querySelector('.aviso-renda')).toBeTruthy();
  });
});
