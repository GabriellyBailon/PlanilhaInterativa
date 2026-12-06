import { EMPRESTIMOS_STORAGE_KEY, EmprestimosStorageService } from './emprestimos-storage.service';

describe('Armazenamento de empréstimos', () => {
  let armazenamento: EmprestimosStorageService;

  beforeEach(() => {
    armazenamento = new EmprestimosStorageService();
    localStorage.removeItem(EMPRESTIMOS_STORAGE_KEY);
  });

  afterEach(() => {
    localStorage.removeItem(EMPRESTIMOS_STORAGE_KEY);
  });

  it('salva e carrega empréstimos com IDs únicos', () => {
    expect(
      armazenamento.salvar({
        emprestimos: [
          {
            id: 1,
            credor: 'Banco',
            valorContratado: 1000,
            valorParcela: 100,
            parcelas: 10,
            parcelasPagas: 2,
            diaVencimento: 15,
          },
        ],
        nextId: 2,
      }),
    ).toBeTrue();

    expect(armazenamento.carregar()?.emprestimos[0].parcelasPagas).toBe(2);
  });

  it('rejeita dados persistidos inválidos', () => {
    localStorage.setItem(
      EMPRESTIMOS_STORAGE_KEY,
      JSON.stringify({
        emprestimos: [
          {
            id: 1,
            credor: 'Banco',
            valorContratado: 1000,
            valorParcela: 100,
            parcelas: 10,
            parcelasPagas: 11,
            diaVencimento: 15,
          },
        ],
        nextId: 2,
      }),
    );

    expect(armazenamento.carregar()).toBeNull();
  });
});
