import { ChangeDetectorRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { EmprestimoItemComponent } from '../components/emprestimo-item/emprestimo-item.component';
import { EmprestimosPageComponent } from './emprestimos-page.component';
import { EMPRESTIMOS_STORAGE_KEY } from '../data-access/emprestimos-storage.service';
import { PlanilhaStorageService } from '../../planilha/data-access/planilha-storage.service';

describe('Página de empréstimos', () => {
  let fixture: ComponentFixture<EmprestimosPageComponent>;
  let pagina: EmprestimosPageComponent;

  beforeEach(async () => {
    localStorage.removeItem(EMPRESTIMOS_STORAGE_KEY);
    localStorage.removeItem('planilha-financeira:v1');
    await TestBed.configureTestingModule({
      imports: [EmprestimosPageComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(EmprestimosPageComponent);
    pagina = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.removeItem(EMPRESTIMOS_STORAGE_KEY);
    localStorage.removeItem('planilha-financeira:v1');
  });

  it('valida o cadastro e adiciona o empréstimo ao resumo', () => {
    expect(pagina.podeCadastrar).toBeFalse();

    pagina.credorNovo = 'Banco';
    pagina.valorInicialNovo = 1200;
    pagina.valorParcelaNova = 120;
    pagina.parcelasNovas = 10;
    pagina.parcelasPagasNovas = 2;
    pagina.diaVencimentoNovo = 15;
    fixture.detectChanges();

    expect(pagina.podeCadastrar).toBeTrue();
    expect(fixture.nativeElement.querySelector('.resumo-iof')?.textContent).toContain(
      'R$ 34,08',
    );
    const informativoIof = fixture.nativeElement.querySelector(
      '.resumo-iof .informativo-iof',
    ) as HTMLDetailsElement;
    expect(informativoIof.querySelector('summary')?.textContent?.trim()).toBe('?');
    informativoIof.open = true;
    fixture.detectChanges();
    expect(informativoIof.textContent).toContain('Taxa utilizada');
    expect(informativoIof.textContent).toMatch(/2[,.]84%/);
    expect(informativoIof.textContent).toMatch(/Dias considerados neste cálculo:\s*300 de 365 dias/);
    pagina.cadastrarEmprestimo();
    fixture.detectChanges();

    expect(pagina.emprestimos.length).toBe(1);
    expect(pagina.saldoDevedorTotal).toBe(960);
    expect(pagina.emprestimos[0].valorInicial).toBe(1200);
    expect(pagina.emprestimos[0].iof).toBe(34.08);
    expect(pagina.emprestimos[0].valorContratado).toBe(1234.08);
    const item = fixture.nativeElement.querySelector('app-emprestimo-item') as HTMLElement;
    const informativoEmprestimo = item.querySelector(
      '.resumo-emprestimo .informativo-iof',
    ) as HTMLDetailsElement;
    expect(informativoEmprestimo.querySelector('summary')?.textContent?.trim()).toBe('?');
    informativoEmprestimo.open = true;
    fixture.detectChanges();
    expect(informativoEmprestimo.textContent).toMatch(
      /Dias considerados neste cálculo:\s*300 de 365 dias/,
    );
    expect(fixture.nativeElement.textContent).toContain('Banco');
    expect(JSON.parse(localStorage.getItem(EMPRESTIMOS_STORAGE_KEY) ?? '{}').emprestimos.length)
      .toBe(1);
    expect(TestBed.inject(PlanilhaStorageService).carregar()?.saidas[0]).toEqual(
      jasmine.objectContaining({
        descricao: 'Parcela - Banco',
        valor: 120,
        origem: 'emprestimos',
        origemId: 1,
      }),
    );
  });

  it('atualiza a parcela vinculada e remove o lançamento ao quitar o empréstimo', () => {
    pagina.emprestimos = [
      {
        id: 1,
        credor: 'Banco',
        valorContratado: 1000,
        valorParcela: 120,
        parcelas: 10,
        parcelasPagas: 2,
        diaVencimento: 15,
      },
    ];
    pagina.atualizarEmprestimo(1, {
      credor: 'Banco atualizado',
      valorInicial: 1000,
      valorParcela: 130,
      parcelas: 10,
      parcelasPagas: 2,
      diaVencimento: 15,
    });

    let saidas = TestBed.inject(PlanilhaStorageService).carregar()?.saidas ?? [];
    expect(saidas.length).toBe(1);
    expect(saidas[0]).toEqual(
      jasmine.objectContaining({
        descricao: 'Parcela - Banco atualizado',
        valor: 130,
        origem: 'emprestimos',
        origemId: 1,
      }),
    );

    pagina.atualizarEmprestimo(1, {
      credor: 'Banco atualizado',
      valorInicial: 1000,
      valorParcela: 130,
      parcelas: 10,
      parcelasPagas: 10,
      diaVencimento: 15,
    });
    saidas = TestBed.inject(PlanilhaStorageService).carregar()?.saidas ?? [];
    expect(saidas).toEqual([]);
  });

  it('só exibe os campos de edição após selecionar editar registro', () => {
    pagina.emprestimos = [
      {
        id: 1,
        credor: 'Itaú',
        valorContratado: 1200,
        valorParcela: 120,
        parcelas: 10,
        parcelasPagas: 2,
        diaVencimento: 15,
      },
    ];
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.barra-controles')).toBeTruthy();
    expect(
      fixture.nativeElement.querySelectorAll('#ordenacao-emprestimos option').length,
    ).toBe(4);

    const item = fixture.nativeElement.querySelector('app-emprestimo-item') as HTMLElement;
    expect(item.querySelector('.formulario-emprestimo')).toBeNull();
    expect(item.querySelector('h2')?.classList.contains('nome-cartao--itau')).toBeTrue();
    expect(item.querySelector('.editar-registro')?.textContent?.trim()).toBe('Editar empréstimo');

    (item.querySelector('.editar-registro') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(item.querySelector('.formulario-emprestimo')).toBeTruthy();
    const componenteItem = fixture.debugElement.query(
      By.directive(EmprestimoItemComponent),
    ).componentInstance as EmprestimoItemComponent;
    componenteItem.parcelas = 13;
    fixture.debugElement
      .query(By.directive(EmprestimoItemComponent))
      .injector.get(ChangeDetectorRef)
      .detectChanges();
    const informativoEditado = item.querySelector(
      '.previsao-iof .informativo-iof',
    ) as HTMLDetailsElement;
    expect(informativoEditado.textContent).toMatch(
      /Dias considerados neste cálculo:\s*365 de 365 dias/,
    );

    (item.querySelector('.editar-registro') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(item.querySelector('.formulario-emprestimo')).toBeNull();
  });

  it('exibe o cronograma completo e o saldo estimado após cada parcela', () => {
    pagina.emprestimos = [
      {
        id: 1,
        credor: 'Itaú',
        valorContratado: 300,
        valorParcela: 100,
        parcelas: 3,
        parcelasPagas: 1,
        diaVencimento: 15,
      },
    ];
    fixture.detectChanges();

    const item = fixture.nativeElement.querySelector('app-emprestimo-item') as HTMLElement;
    expect(item.querySelector('.cronograma-dialog')).toBeNull();

    (item.querySelector('.alternar-cronograma') as HTMLButtonElement).click();
    fixture.detectChanges();

    const dialogo = item.querySelector('.cronograma-dialog') as HTMLDialogElement;
    expect(dialogo.open).toBeTrue();

    const linhas = dialogo.querySelectorAll('.cronograma tbody tr');
    expect(linhas.length).toBe(3);
    expect(linhas[0].textContent).toContain('Paga');
    expect(linhas[1].textContent).toContain('Em aberto');
    expect(linhas[1].textContent).toContain('R$ 100,00');
    expect(dialogo.querySelector('.nota-cronograma')?.textContent).toContain('mês atual');

    (dialogo.querySelector('.fechar-cronograma') as HTMLButtonElement).click();
    expect(dialogo.open).toBeFalse();
  });

  it('simula o adiantamento das próximas ou últimas parcelas sem alterar o empréstimo', () => {
    const emprestimo = {
      id: 1,
      credor: 'Itaú',
      valorContratado: 1000,
      valorParcela: 120,
      parcelas: 10,
      parcelasPagas: 2,
      diaVencimento: 15,
    };
    pagina.emprestimos = [emprestimo];
    fixture.detectChanges();

    const item = fixture.nativeElement.querySelector('app-emprestimo-item') as HTMLElement;
    const botao = item.querySelector(
      'button:not([disabled]).alternar-cronograma:last-of-type',
    ) as HTMLButtonElement;
    botao.click();
    fixture.detectChanges();

    const dialogo = item.querySelector('.simulacao-dialog') as HTMLDialogElement;
    expect(dialogo.open).toBeTrue();
    expect(dialogo.textContent).toContain('apenas uma simulação estimada');
    expect(dialogo.textContent).toContain('Valor estimado para antecipar agora');
    const valorInicial = dialogo.querySelector('.resumo-simulacao dd')?.textContent?.trim();

    const posicao = dialogo.querySelector('select') as HTMLSelectElement;
    posicao.value = 'proximas';
    posicao.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    const valorProximas = dialogo.querySelector('.resumo-simulacao dd')?.textContent?.trim();

    posicao.value = 'ultimas';
    posicao.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(dialogo.querySelector('.resumo-simulacao dd')?.textContent?.trim()).toBe(valorInicial);
    expect(valorProximas).not.toBe(valorInicial);
    expect(pagina.emprestimos[0]).toEqual(emprestimo);
  });

  it('bloqueia a simulação quando não é possível estimar a taxa mensal', () => {
    pagina.emprestimos = [
      {
        id: 1,
        credor: 'Itaú',
        valorContratado: 1100,
        valorParcela: 100,
        parcelas: 10,
        parcelasPagas: 2,
        diaVencimento: 15,
      },
    ];
    fixture.detectChanges();

    const item = fixture.nativeElement.querySelector('app-emprestimo-item') as HTMLElement;
    const botoes = Array.from(
      item.querySelectorAll<HTMLButtonElement>('.alternar-cronograma'),
    );
    const botaoSimulacao = botoes[botoes.length - 1];
    expect(botaoSimulacao.disabled).toBeTrue();
    expect(item.textContent).toContain('a taxa mensal de juros não pôde ser estimada');
    expect(item.querySelector('.simulacao-dialog')).toBeNull();
  });

  it('ordena por credor, saldo, parcela mensal e valor contratado', () => {
    pagina.emprestimos = [
      {
        id: 1,
        credor: 'Zeta',
        valorContratado: 2000,
        valorParcela: 100,
        parcelas: 10,
        parcelasPagas: 2,
        diaVencimento: 10,
      },
      {
        id: 2,
        credor: 'Agora',
        valorContratado: 3000,
        valorParcela: 200,
        parcelas: 10,
        parcelasPagas: 5,
        diaVencimento: 10,
      },
      {
        id: 3,
        credor: 'Beta',
        valorContratado: 1500,
        valorParcela: 300,
        parcelas: 2,
        parcelasPagas: 1,
        diaVencimento: 10,
      },
    ];

    expect(pagina.emprestimosOrdenados.map(({ id }) => id)).toEqual([2, 3, 1]);
    pagina.ordenacao = 'saldo';
    expect(pagina.emprestimosOrdenados.map(({ id }) => id)).toEqual([2, 1, 3]);
    pagina.ordenacao = 'parcela';
    expect(pagina.emprestimosOrdenados.map(({ id }) => id)).toEqual([3, 2, 1]);
    pagina.ordenacao = 'contratado';
    expect(pagina.emprestimosOrdenados.map(({ id }) => id)).toEqual([2, 1, 3]);
  });
});
