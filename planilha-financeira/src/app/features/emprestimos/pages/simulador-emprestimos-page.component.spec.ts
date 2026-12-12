import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EMPRESTIMOS_STORAGE_KEY } from '../data-access/emprestimos-storage.service';
import { SimuladorEmprestimosPageComponent } from './simulador-emprestimos-page.component';

describe('Página do simulador de empréstimos', () => {
  let fixture: ComponentFixture<SimuladorEmprestimosPageComponent>;
  let pagina: SimuladorEmprestimosPageComponent;
  const valorPersistido = '{"emprestimos":"nao alterar"}';

  beforeEach(async () => {
    localStorage.setItem(EMPRESTIMOS_STORAGE_KEY, valorPersistido);
    await TestBed.configureTestingModule({
      imports: [SimuladorEmprestimosPageComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(SimuladorEmprestimosPageComponent);
    pagina = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.removeItem(EMPRESTIMOS_STORAGE_KEY);
  });

  it('destaca que todos os valores são simulações e mostra os resultados informados', () => {
    pagina.valorInicial = 1200;
    pagina.valorParcela = 150;
    pagina.parcelas = 10;
    pagina.parcelasPagas = 2;
    pagina.diaVencimento = 15;
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.aviso-simulacao').textContent).toContain(
      'todos os valores e resultados desta ferramenta são apenas simulações estimadas',
    );
    expect(fixture.nativeElement.querySelector('.grade-resultados').textContent).toContain(
      'R$ 34,08',
    );
    expect(fixture.nativeElement.textContent).toContain('Taxa mensal efetiva estimada');
    expect(fixture.nativeElement.textContent).toContain('Simular adiantamento de parcelas');
    expect(localStorage.getItem(EMPRESTIMOS_STORAGE_KEY)).toBe(valorPersistido);
  });

  it('alterna a posição das parcelas antecipadas sem alterar dados persistidos', () => {
    pagina.valorInicial = 1200;
    pagina.valorParcela = 150;
    pagina.parcelas = 10;
    pagina.parcelasPagas = 2;
    pagina.diaVencimento = 15;
    pagina.quantidadeParcelasAdiantadas = 2;

    pagina.posicaoParcelasAdiantadas = 'proximas';
    const valorProximas = pagina.simulacaoAdiantamento?.valorParaAntecipar;
    pagina.posicaoParcelasAdiantadas = 'ultimas';
    const valorUltimas = pagina.simulacaoAdiantamento?.valorParaAntecipar;

    expect(valorProximas).not.toBe(valorUltimas);
    expect(localStorage.getItem(EMPRESTIMOS_STORAGE_KEY)).toBe(valorPersistido);
  });

  it('não oferece resultado de adiantamento quando os valores não permitem estimar a taxa', () => {
    pagina.valorInicial = 1200;
    pagina.valorParcela = 100;
    pagina.parcelas = 10;
    fixture.detectChanges();

    expect(pagina.taxaMensalEstimada).toBeNull();
    expect(pagina.simulacaoAdiantamento).toBeNull();
    expect(fixture.nativeElement.textContent).toContain(
      'a taxa mensal de juros não pôde ser estimada',
    );
  });
});
