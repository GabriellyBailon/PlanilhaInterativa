import { TestBed } from '@angular/core/testing';
import { CartoesPageComponent } from './cartoes-page.component';
import { CartoesFacade } from '../data-access/cartoes.facade';
import { CartaoCredito } from '../domain/cartao.model';
import { PlanilhaStorageService } from '../../planilha/data-access/planilha-storage.service';

describe('Página de cartões de crédito', () => {
  const cartao: CartaoCredito = {
    id: 1,
    nome: 'Nubank',
    limite: 2000,
    diaVencimento: 10,
    valorFatura: 150,
    gastos: [{ id: 1, descricao: 'Mercado', valor: 80, criadoEm: '2026-12-01T12:00:00.000Z' }],
    compras: [],
  };

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [CartoesPageComponent],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('cria a página e exibe o estado vazio', () => {
    const fixture = TestBed.createComponent(CartoesPageComponent);
    fixture.detectChanges();
    const pagina = fixture.componentInstance;

    expect(pagina).toBeTruthy();
    expect(pagina.tituloPagina).toBe('Cartões de crédito');
    expect(pagina.cartoes).toEqual([]);
    expect(pagina.podeCadastrar).toBeFalse();
    expect(fixture.nativeElement.textContent).toContain('Nenhum cartão cadastrado');
    expect(pagina.trackByCartao(0, cartao)).toBe(1);
  });

  it('alterna entre a grade e a seleção de cartões pelo nome', () => {
    const segundoCartao = { ...cartao, id: 2, nome: 'Itaú' };
    const fixture = TestBed.createComponent(CartoesPageComponent);
    const pagina = fixture.componentInstance;
    pagina.cartoes = [cartao, segundoCartao];
    fixture.detectChanges();

    expect(pagina.cartoesVisiveis).toEqual([segundoCartao, cartao]);
    expect(fixture.nativeElement.querySelector('.colunas--grade')).toBeTruthy();

    const botoesVisualizacao = fixture.nativeElement.querySelectorAll(
      '.controles-visualizacao button',
    );
    botoesVisualizacao[1].click();
    fixture.detectChanges();
    expect(pagina.cartoesVisiveis).toEqual([segundoCartao]);
    expect(fixture.nativeElement.querySelectorAll('.lista-navegacao-cartoes button').length).toBe(2);

    fixture.nativeElement.querySelectorAll('.lista-navegacao-cartoes button')[1].click();
    fixture.detectChanges();
    expect(pagina.cartoesVisiveis).toEqual([cartao]);
    expect(fixture.nativeElement.querySelector('.colunas--selecionado h2').textContent).toContain(
      'Nubank',
    );
  });

  it('ordena os cartões por nome, maior fatura e maior limite sem alterar os dados originais', () => {
    const cartoes = [
      { ...cartao, id: 1, nome: 'Zeta', limite: 500, valorFatura: 400, gastos: [], compras: [] },
      { ...cartao, id: 2, nome: 'Ágata', limite: 1000, valorFatura: 50, gastos: [], compras: [] },
      { ...cartao, id: 3, nome: 'Beta', limite: 3000, valorFatura: 200, gastos: [], compras: [] },
    ];
    const fixture = TestBed.createComponent(CartoesPageComponent);
    const pagina = fixture.componentInstance;
    pagina.cartoes = cartoes;

    expect(pagina.cartoesOrdenados.map(({ id }) => id)).toEqual([2, 3, 1]);

    pagina.ordenacaoCartoes = 'fatura';
    expect(pagina.cartoesVisiveis.map(({ id }) => id)).toEqual([1, 3, 2]);

    pagina.ordenacaoCartoes = 'limite';
    expect(pagina.cartoesVisiveis.map(({ id }) => id)).toEqual([3, 2, 1]);
    expect(pagina.cartoes.map(({ id }) => id)).toEqual([1, 2, 3]);
  });

  it('cadastra um cartão válido e rejeita cadastro incompleto', () => {
    const fixture = TestBed.createComponent(CartoesPageComponent);
    const pagina = fixture.componentInstance;
    fixture.detectChanges();

    pagina.cadastrarCartao();
    expect(pagina.cartoes).toEqual([]);

    pagina.nomeNovo = '  Nubank ';
    pagina.limiteNovo = 2000;
    pagina.diaVencimentoNovo = 10;
    pagina.faturaNova = 150;
    expect(pagina.podeCadastrar).toBeTrue();
    pagina.cadastrarCartao();

    expect(pagina.cartoes[0].nome).toBe('Nubank');
    expect(pagina.nomeNovo).toBe('');
    expect(pagina.limiteTotal).toBe(2000);
    expect(pagina.faturaTotal).toBe(150);
    expect(pagina.limiteDisponivelTotal).toBe(1850);
    expect(pagina.classeLimiteDisponivel).toBe('saldo-positivo');
    expect(pagina.limiteDisponivelDoCartao(pagina.cartoes[0])).toBe(1850);
    expect(pagina.classeLimiteDoCartao(pagina.cartoes[0])).toBe('saldo-positivo');
  });

  it('não exibe gastos antigos e mantém esses dados no cartão', () => {
    const fixture = TestBed.createComponent(CartoesPageComponent);
    const pagina = fixture.componentInstance;
    pagina.cartoes = [cartao];
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Gastos');
    expect(fixture.nativeElement.textContent).not.toContain('Mercado');
    expect(pagina.cartoes[0].gastos[0].descricao).toBe('Mercado');
  });

  it('adiciona e remove compra parcelada mediante confirmação', () => {
    const fixture = TestBed.createComponent(CartoesPageComponent);
    const pagina = fixture.componentInstance;
    pagina.cartoes = [{ ...cartao, compras: [] }];
    fixture.detectChanges();

    pagina.adicionarCompra(1, {
      descricao: 'Notebook',
      valorTotal: 1200,
      parcelas: 12,
      parcelaAtual: 1,
      parcelaAtualPaga: false,
    });
    expect(pagina.cartoes[0].compras[0].valorTotal).toBe(1200);
    expect(pagina.cartoes[0].compras[0].parcelas).toBe(12);
    expect(pagina.faturaProjetadaDoCartao(pagina.cartoes[0])).toBe(250);
    expect(pagina.limiteComprometidoDoCartao(pagina.cartoes[0])).toBe(1350);

    pagina.removerCompra(1, pagina.cartoes[0].compras[0]);
    expect(pagina.mensagemConfirmacao).toContain('Notebook');
    pagina.confirmarAcao();
    expect(pagina.cartoes[0].compras).toEqual([]);
  });

  it('adiciona a fatura projetada do cartão como saída identificada na planilha', () => {
    const fixture = TestBed.createComponent(CartoesPageComponent);
    const pagina = fixture.componentInstance;
    pagina.cartoes = [structuredClone(cartao)];
    fixture.detectChanges();

    const botao = fixture.nativeElement.querySelector(
      '.btn-adicionar-fatura',
    ) as HTMLButtonElement;
    expect(botao.disabled).toBeFalse();
    botao.click();
    fixture.detectChanges();

    const saida = TestBed.inject(PlanilhaStorageService).carregar()?.saidas[0];
    expect(saida?.descricao).toBe('Fatura - Nubank');
    expect(saida?.valor).toBe(pagina.faturaProjetadaDoCartao(pagina.cartoes[0]));
    expect(saida?.origem).toBe('cartoes');
    expect(pagina.mensagemPlanilha).toBe('Fatura de Nubank adicionada à planilha.');
  });

  it('pede confirmação para remover cartão e limpar tudo', () => {
    const fixture = TestBed.createComponent(CartoesPageComponent);
    const pagina = fixture.componentInstance;
    pagina.cartoes = [structuredClone(cartao)];
    pagina.removerCartao(pagina.cartoes[0]);
    pagina.confirmarAcao();
    expect(pagina.cartoes).toEqual([]);

    pagina.cartoes = [structuredClone(cartao)];
    pagina.limparTudo();
    pagina.cancelarConfirmacao();
    expect(pagina.cartoes.length).toBe(1);

    pagina.limparTudo();
    pagina.confirmarAcao();
    expect(pagina.cartoes).toEqual([]);
  });

  it('cancela confirmação sem ação e fecha aviso de persistência', () => {
    const fixture = TestBed.createComponent(CartoesPageComponent);
    const pagina = fixture.componentInstance;
    const fachada = fixture.debugElement.injector.get(CartoesFacade);

    pagina.confirmarAcao();
    expect(pagina.mensagemConfirmacao).toBe('');

    fachada.erroPersistencia = 'Não foi possível salvar';
    expect(pagina.erroPersistencia).toContain('Não foi possível salvar');
    pagina.fecharAvisos();
    expect(pagina.erroPersistencia).toBe('');
  });
});
