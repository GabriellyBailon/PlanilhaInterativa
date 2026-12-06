import { CARTOES_STORAGE_KEY, CartoesStorageService } from './cartoes-storage.service';
import { EstadoCartoes } from '../domain/cartao.model';

describe('Armazenamento de cartões de crédito', () => {
  let service: CartoesStorageService;

  const estadoValido: EstadoCartoes = {
    cartoes: [
      {
        id: 1,
        nome: 'Nubank',
        limite: 2000,
        diaVencimento: 10,
        valorFatura: 150,
        gastos: [{ id: 1, descricao: 'Mercado', valor: 80, criadoEm: '2026-12-01T12:00:00.000Z' }],
        compras: [
          {
            id: 1,
            descricao: 'Notebook',
            valorTotal: 1200,
            parcelas: 12,
            parcelaAtual: 1,
            parcelaAtualPaga: false,
            mesReferencia: '2026-01',
          },
        ],
      },
    ],
    nextId: 2,
    nextGastoId: 2,
    nextCompraId: 2,
  };

  beforeEach(() => {
    localStorage.clear();
    service = new CartoesStorageService();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('retorna nulo quando o armazenamento está vazio', () => {
    expect(service.carregar()).toBeNull();
  });

  it('salva e carrega o estado dos cartões', () => {
    expect(service.salvar(estadoValido)).toBeTrue();
    expect(service.carregar()).toEqual(estadoValido);
  });

  it('informa quando não consegue salvar o estado', () => {
    spyOn(localStorage, 'setItem').and.throwError('quota exceeded');
    expect(service.salvar(estadoValido)).toBeFalse();
  });

  it('ignora JSON inválido ou estado corrompido', () => {
    localStorage.setItem(CARTOES_STORAGE_KEY, '{invalido');
    expect(service.carregar()).toBeNull();

    localStorage.setItem(CARTOES_STORAGE_KEY, JSON.stringify(null));
    expect(service.carregar()).toBeNull();

    localStorage.setItem(CARTOES_STORAGE_KEY, JSON.stringify({ cartoes: 'x' }));
    expect(service.carregar()).toBeNull();
  });

  it('trata gastos ausentes como lista vazia e ajusta os próximos IDs', () => {
    localStorage.setItem(
      CARTOES_STORAGE_KEY,
      JSON.stringify({
        cartoes: [
          {
            id: 4,
            nome: '  Visa  ',
            limite: 1000,
            diaVencimento: 8,
            valorFatura: 0,
          },
        ],
        nextId: 1,
        nextGastoId: 0,
      }),
    );

    expect(service.carregar()).toEqual({
      cartoes: [
        {
          id: 4,
          nome: 'Visa',
          limite: 1000,
          diaVencimento: 8,
          valorFatura: 0,
          gastos: [],
          compras: [],
        },
      ],
      nextId: 5,
      nextGastoId: 1,
      nextCompraId: 1,
    });
  });

  it('migra compras antigas para a primeira parcela e usa a data de cadastro como referência', () => {
    localStorage.setItem(
      CARTOES_STORAGE_KEY,
      JSON.stringify({
        cartoes: [
          {
            id: 1,
            nome: 'Visa',
            limite: 1000,
            diaVencimento: 10,
            valorFatura: 0,
            compras: [
              {
                id: 1,
                descricao: 'Compra antiga',
                valorTotal: 120,
                parcelas: 12,
                criadoEm: '2026-01-15T12:00:00.000Z',
              },
            ],
          },
        ],
      }),
    );

    expect(service.carregar()?.cartoes[0].compras[0]).toEqual({
      id: 1,
      descricao: 'Compra antiga',
      valorTotal: 120,
      parcelas: 12,
      parcelaAtual: 1,
      parcelaAtualPaga: false,
      mesReferencia: '2026-01',
      criadoEm: '2026-01-15T12:00:00.000Z',
    });
  });

  it('rejeita cartão com dados inválidos', () => {
    const rejeitados = [
      null,
      { id: 0, nome: 'Visa', limite: 1000, diaVencimento: 10, valorFatura: 0, gastos: [] },
      { id: 1, nome: '   ', limite: 1000, diaVencimento: 10, valorFatura: 0, gastos: [] },
      { id: 1, nome: 'Visa', limite: 0, diaVencimento: 10, valorFatura: 0, gastos: [] },
      { id: 1, nome: 'Visa', limite: 1000, diaVencimento: 40, valorFatura: 0, gastos: [] },
      { id: 1, nome: 'Visa', limite: 1000, diaVencimento: 10, valorFatura: -1, gastos: [] },
      { id: 1, nome: 'Visa', limite: 1000, diaVencimento: 10, valorFatura: 0, gastos: 'x' },
      { id: 1, nome: 'Visa', limite: 1000, diaVencimento: 10, valorFatura: 0, gastos: [null] },
      { id: 1, nome: 'Visa', limite: 1000, diaVencimento: 10, valorFatura: 0, gastos: [{ id: 1 }] },
      {
        id: 1,
        nome: 'Visa',
        limite: 1000,
        diaVencimento: 10,
        valorFatura: 0,
        gastos: [{ id: 1, descricao: 'Uber', valor: 20, criadoEm: 123 }],
      },
    ];

    for (const cartao of rejeitados) {
      localStorage.setItem(
        CARTOES_STORAGE_KEY,
        JSON.stringify({ cartoes: [cartao], nextId: 2, nextGastoId: 1 }),
      );
      expect(service.carregar()).toBeNull();
    }
  });

  it('rejeita gasto com data inválida e aceita gasto sem data', () => {
    localStorage.setItem(
      CARTOES_STORAGE_KEY,
      JSON.stringify({
        cartoes: [
          {
            id: 1,
            nome: 'Visa',
            limite: 1000,
            diaVencimento: 10,
            valorFatura: 0,
            gastos: [{ id: 1, descricao: 'Uber', valor: 20, criadoEm: 'ontem' }],
          },
        ],
        nextId: 2,
        nextGastoId: 2,
      }),
    );
    expect(service.carregar()).toBeNull();

    localStorage.setItem(
      CARTOES_STORAGE_KEY,
      JSON.stringify({
        cartoes: [
          {
            id: 1,
            nome: 'Visa',
            limite: 1000,
            diaVencimento: 10,
            valorFatura: 0,
            gastos: [{ id: 1, descricao: 'Uber', valor: 20 }],
          },
        ],
        nextId: 2,
        nextGastoId: 2,
      }),
    );
    expect(service.carregar()?.cartoes[0].gastos[0]).toEqual({
      id: 1,
      descricao: 'Uber',
      valor: 20,
    });
  });

  it('rejeita IDs duplicados no estado persistido', () => {
    localStorage.setItem(
      CARTOES_STORAGE_KEY,
      JSON.stringify({
        ...estadoValido,
        cartoes: [estadoValido.cartoes[0], { ...estadoValido.cartoes[0], nome: 'Inter' }],
      }),
    );
    expect(service.carregar()).toBeNull();

    localStorage.setItem(
      CARTOES_STORAGE_KEY,
      JSON.stringify({
        ...estadoValido,
        cartoes: [
          estadoValido.cartoes[0],
          {
            ...estadoValido.cartoes[0],
            id: 2,
            nome: 'Inter',
            gastos: [{ id: 1, descricao: 'Uber', valor: 20 }],
          },
        ],
      }),
    );
    expect(service.carregar()).toBeNull();
  });

  it('retorna nulo quando ocorre falha ao ler o armazenamento', () => {
    spyOn(localStorage, 'getItem').and.throwError('acesso negado');
    expect(service.carregar()).toBeNull();
  });

  it('trata a ausência de armazenamento local como indisponibilidade', () => {
    const armazenamentoLocal = spyOnProperty(window, 'localStorage', 'get').and.returnValue(
      undefined as unknown as Storage,
    );

    try {
      expect(service.carregar()).toBeNull();
      expect(service.salvar(estadoValido)).toBeFalse();
    } finally {
      armazenamentoLocal.and.callThrough();
    }
  });
});
