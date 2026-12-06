import { TestBed } from '@angular/core/testing';
import { CartoesFacade } from './cartoes.facade';
import { CartoesStorageService } from './cartoes-storage.service';

describe('Fachada de cartões de crédito', () => {
  let fachada: CartoesFacade;
  let armazenamento: CartoesStorageService;

  const cartaoValido = {
    nome: '  Nubank  ',
    limite: 2000,
    diaVencimento: 10,
    valorFatura: 200,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [CartoesFacade, CartoesStorageService],
    });
    fachada = TestBed.inject(CartoesFacade);
    armazenamento = TestBed.inject(CartoesStorageService);
  });

  it('inicia vazia e calcula totais derivados', () => {
    expect(fachada.limiteTotal).toBe(0);
    expect(fachada.faturaTotal).toBe(0);
    expect(fachada.gastosTotal).toBe(0);
    expect(fachada.limiteDisponivelTotal).toBe(0);
    expect(fachada.classeLimiteDisponivel).toBe('saldo-alerta');

    fachada.cartoes = [
      {
        id: 1,
        nome: 'Nubank',
        limite: 2000,
        diaVencimento: 10,
        valorFatura: 300,
        gastos: [{ id: 1, descricao: 'Mercado', valor: 80 }],
        compras: [
          {
            id: 1,
            descricao: 'Notebook',
            valorTotal: 1200,
            parcelas: 12,
            parcelaAtual: 1,
            parcelaAtualPaga: false,
            mesReferencia: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`,
          },
        ],
      },
    ];

    expect(fachada.limiteTotal).toBe(2000);
    expect(fachada.faturaTotal).toBe(400);
    expect(fachada.gastosTotal).toBe(80);
    expect(fachada.limiteDisponivelTotal).toBe(500);
    expect(fachada.classeLimiteDisponivel).toBe('saldo-positivo');
    expect(fachada.totalGastosDoCartao(fachada.cartoes[0])).toBe(80);
    expect(fachada.limiteDisponivelDoCartao(fachada.cartoes[0])).toBe(500);
    expect(fachada.classeLimiteDoCartao(fachada.cartoes[0])).toBe('saldo-positivo');
  });

  it('carrega o estado salvo e mantém o padrão quando não há dados', () => {
    spyOn(armazenamento, 'carregar').and.returnValue(null);
    fachada.carregarDados();
    expect(fachada.cartoes).toEqual([]);

    (armazenamento.carregar as jasmine.Spy).and.returnValue({
      cartoes: [
        {
          id: 3,
          nome: 'Visa',
          limite: 500,
          diaVencimento: 7,
          valorFatura: 0,
          gastos: [],
          compras: [],
        },
      ],
      nextId: 4,
      nextGastoId: 1,
      nextCompraId: 1,
    });
    fachada.carregarDados();
    expect(fachada.cartoes[0].id).toBe(3);
    expect(fachada.nextId).toBe(4);
  });

  it('persiste o estado e informa falha de armazenamento', () => {
    const salvar = spyOn(armazenamento, 'salvar').and.returnValue(true);
    fachada.persistir();
    expect(salvar).toHaveBeenCalled();
    expect(fachada.erroPersistencia).toBe('');

    salvar.and.returnValue(false);
    fachada.persistir();
    expect(fachada.erroPersistencia).toContain('Não foi possível salvar');
  });

  it('cadastra cartões válidos e rejeita dados inválidos', () => {
    spyOn(armazenamento, 'salvar').and.returnValue(true);
    expect(fachada.cadastrarCartao(cartaoValido)).toBeTrue();
    expect(
      fachada.cadastrarCartao({
        ...cartaoValido,
        nome: 'Visa',
        diaVencimento: '12' as unknown as number,
      }),
    ).toBeTrue();
    expect(fachada.cadastrarCartao({ ...cartaoValido, nome: ' ' })).toBeFalse();
    expect(fachada.cadastrarCartao({ ...cartaoValido, limite: 0 })).toBeFalse();
    expect(fachada.cartoes[0].nome).toBe('Nubank');
    expect(fachada.cartoes[1].diaVencimento).toBe(12);
    expect(fachada.cartoes[0].gastos).toEqual([]);
    expect(fachada.cartoes[0].compras).toEqual([]);
    expect(fachada.nextId).toBe(3);
  });

  it('atualiza e remove cartões', () => {
    spyOn(armazenamento, 'salvar').and.returnValue(true);
    fachada.cadastrarCartao(cartaoValido);
    expect(
      fachada.atualizarCartao(1, {
        nome: '  Inter  ',
        limite: 1500,
        diaVencimento: 5,
        valorFatura: 10,
      }),
    ).toBeTrue();
    expect(fachada.obterCartao(1)?.nome).toBe('Inter');
    expect(fachada.atualizarCartao(99, cartaoValido)).toBeFalse();
    expect(fachada.atualizarCartao(1, { ...cartaoValido, nome: ' ' })).toBeFalse();
    fachada.removerCartao(1);
    expect(fachada.cartoes).toEqual([]);
  });

  it('gerencia gastos de um cartão com validação de edição', () => {
    spyOn(armazenamento, 'salvar').and.returnValue(true);
    fachada.cadastrarCartao(cartaoValido);
    expect(fachada.adicionarGasto(1, { descricao: '  Mercado ', valor: 50 })).toBeTrue();
    expect(fachada.adicionarGasto(1, { descricao: ' ', valor: 50 })).toBeFalse();
    expect(fachada.adicionarGasto(99, { descricao: 'Uber', valor: 20 })).toBeFalse();
    expect(fachada.cartoes[0].gastos[0].descricao).toBe('Mercado');

    const edicao = { cartaoId: 1, gastoId: 1 };
    expect(fachada.salvarEdicaoGasto(null, 'Atualizado', 80, '2026-05-01T10:00')).toBeFalse();
    expect(fachada.salvarEdicaoGasto(edicao, ' ', 80, '2026-05-01T10:00')).toBeFalse();
    expect(fachada.salvarEdicaoGasto(edicao, 'Atualizado', 80, 'data')).toBeFalse();
    expect(
      fachada.salvarEdicaoGasto(
        { cartaoId: 1, gastoId: 99 },
        'Atualizado',
        80,
        '2026-05-01T10:00',
      ),
    ).toBeFalse();
    expect(
      fachada.salvarEdicaoGasto(
        { cartaoId: 99, gastoId: 1 },
        'Atualizado',
        80,
        '2026-05-01T10:00',
      ),
    ).toBeFalse();
    expect(
      fachada.salvarEdicaoGasto(edicao, 'Data inexistente', 80, '2026-02-31T10:00'),
    ).toBeFalse();
    expect(
      fachada.salvarEdicaoGasto(edicao, '  Atualizado  ', 80, '2026-05-01T10:00:30'),
    ).toBeTrue();
    expect(fachada.cartoes[0].gastos[0].descricao).toBe('Atualizado');
    expect(fachada.cartoes[0].gastos[0].valor).toBe(80);

    fachada.removerGasto(1, 1);
    expect(fachada.cartoes[0].gastos).toEqual([]);
    fachada.adicionarGasto(1, { descricao: 'Farmácia', valor: 15 });
    fachada.limparGastos(1);
    expect(fachada.cartoes[0].gastos).toEqual([]);
    fachada.limparGastos(99);
    fachada.removerGasto(99, 1);
  });

  it('cadastra compras parceladas e calcula fatura e limite comprometidos', () => {
    spyOn(armazenamento, 'salvar').and.returnValue(true);
    fachada.cadastrarCartao(cartaoValido);

    expect(
      fachada.adicionarCompra(1, {
        descricao: ' Notebook ',
        valorTotal: 1200,
        parcelas: 12,
        parcelaAtual: 1,
        parcelaAtualPaga: false,
      }),
    ).toBeTrue();
    expect(
      fachada.adicionarCompra(1, {
        descricao: ' ',
        valorTotal: 1200,
        parcelas: 12,
        parcelaAtual: 1,
        parcelaAtualPaga: false,
      }),
    ).toBeFalse();
    expect(
      fachada.adicionarCompra(1, {
        descricao: 'TV',
        valorTotal: 1200,
        parcelas: 0,
        parcelaAtual: 1,
        parcelaAtualPaga: false,
      }),
    ).toBeFalse();
    expect(
      fachada.adicionarCompra(99, {
        descricao: 'TV',
        valorTotal: 1200,
        parcelas: 12,
        parcelaAtual: 1,
        parcelaAtualPaga: false,
      }),
    ).toBeFalse();

    const compra = fachada.cartoes[0].compras[0];
    expect(compra.descricao).toBe('Notebook');
    expect(fachada.faturaProjetadaDoCartao(fachada.cartoes[0])).toBe(300);
    expect(fachada.limiteComprometidoDoCartao(fachada.cartoes[0])).toBe(1400);
    expect(fachada.limiteDisponivelDoCartao(fachada.cartoes[0])).toBe(600);

    fachada.removerCompra(1, compra.id);
    expect(fachada.cartoes[0].compras).toEqual([]);
    fachada.removerCompra(99, compra.id);
  });

  it('redefine todos os cartões e formata datas de edição', () => {
    spyOn(armazenamento, 'salvar').and.returnValue(true);
    fachada.cadastrarCartao(cartaoValido);
    fachada.limparTudo();
    expect(fachada.cartoes).toEqual([]);
    expect(fachada.nextId).toBe(1);
    expect(fachada.nextGastoId).toBe(1);
    expect(fachada.nextCompraId).toBe(1);
    expect(fachada.formatarDataHoraParaEdicao('data inválida')).toBe('');
    expect(fachada.formatarDataHoraParaEdicao('2026-05-27T20:56:00.000Z')).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/,
    );
    expect(fachada.formatarDataHoraParaEdicao()).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/,
    );
  });
});
