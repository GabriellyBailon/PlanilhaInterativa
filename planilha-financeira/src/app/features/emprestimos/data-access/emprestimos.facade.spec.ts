import { TestBed } from '@angular/core/testing';
import { EmprestimosFacade } from './emprestimos.facade';
import { EmprestimosStorageService } from './emprestimos-storage.service';

describe('Fachada de empréstimos', () => {
  let fachada: EmprestimosFacade;
  let armazenamento: EmprestimosStorageService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [EmprestimosFacade, EmprestimosStorageService],
    });
    fachada = TestBed.inject(EmprestimosFacade);
    armazenamento = TestBed.inject(EmprestimosStorageService);
  });

  it('cadastra, valida e calcula os valores dos empréstimos', () => {
    spyOn(armazenamento, 'salvar').and.returnValue(true);

    expect(
      fachada.cadastrarEmprestimo({
        credor: ' Banco A ',
        valorInicial: 1000,
        valorParcela: 100,
        parcelas: 10,
        parcelasPagas: 2,
        diaVencimento: 15,
      }),
    ).toBeTrue();
    expect(
      fachada.cadastrarEmprestimo({
        credor: 'Financeira B',
        valorInicial: 600,
        valorParcela: 100,
        parcelas: 6,
        parcelasPagas: 6,
        diaVencimento: 20,
      }),
    ).toBeTrue();
    expect(fachada.cadastrarEmprestimo({
      credor: 'Inválido',
      valorInicial: 100,
      valorParcela: 20,
      parcelas: 3,
      parcelasPagas: 4,
      diaVencimento: 10,
    })).toBeFalse();

    expect(fachada.emprestimos[0].credor).toBe('Banco A');
    expect(fachada.emprestimos[0].valorInicial).toBe(1000);
    expect(fachada.emprestimos[0].iof).toBe(28.4);
    expect(fachada.emprestimos[0].valorContratado).toBe(1028.4);
    expect(fachada.valorContratadoTotal).toBe(1639.54);
    expect(fachada.saldoDevedorTotal).toBe(800);
    expect(fachada.parcelasMensaisTotal).toBe(100);
  });

  it('marca parcelas como pagas sem ultrapassar o total e permite atualizar e remover', () => {
    spyOn(armazenamento, 'salvar').and.returnValue(true);
    fachada.cadastrarEmprestimo({
      credor: 'Banco',
      valorInicial: 300,
      valorParcela: 100,
      parcelas: 3,
      parcelasPagas: 1,
      diaVencimento: 10,
    });

    fachada.marcarParcelaPaga(1);
    fachada.marcarParcelaPaga(1);
    fachada.marcarParcelaPaga(1);
    expect(fachada.emprestimos[0].parcelasPagas).toBe(3);
    expect(fachada.saldoDevedorTotal).toBe(0);

    expect(
      fachada.atualizarEmprestimo(1, {
        credor: 'Banco atualizado',
        valorInicial: 500,
        valorParcela: 100,
        parcelas: 2,
        parcelasPagas: 0,
        diaVencimento: 12,
      }),
    ).toBeTrue();
    expect(fachada.emprestimos[0].iof).toBe(4.36);
    expect(fachada.emprestimos[0].valorContratado).toBe(504.36);
    fachada.removerEmprestimo(1);
    expect(fachada.emprestimos).toEqual([]);
  });
});
