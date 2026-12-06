import { Injectable, inject } from '@angular/core';
import {
  emprestimoValido,
  calcularIof,
  parcelasMensaisTotal,
  saldoDevedorTotal,
  valorContratadoComIof,
  valorContratadoTotal,
} from '../domain/emprestimo-calculos';
import { Emprestimo, NovoEmprestimo } from '../domain/emprestimo.model';
import { EmprestimosStorageService } from './emprestimos-storage.service';

@Injectable()
export class EmprestimosFacade {
  private readonly storage = inject(EmprestimosStorageService);

  emprestimos: Emprestimo[] = [];
  nextId = 1;
  erroPersistencia = '';

  get valorContratadoTotal(): number {
    return valorContratadoTotal(this.emprestimos);
  }

  get saldoDevedorTotal(): number {
    return saldoDevedorTotal(this.emprestimos);
  }

  get parcelasMensaisTotal(): number {
    return parcelasMensaisTotal(this.emprestimos);
  }

  carregarDados(): void {
    const estado = this.storage.carregar();
    if (!estado) {
      return;
    }
    this.emprestimos = estado.emprestimos;
    this.nextId = estado.nextId;
  }

  cadastrarEmprestimo(dados: NovoEmprestimo): boolean {
    const iof = calcularIof(dados.valorInicial, dados.parcelas);
    const valorContratado = valorContratadoComIof(dados.valorInicial, dados.parcelas);
    if (!emprestimoValido(dados) || iof === null || valorContratado === null) {
      return false;
    }

    this.emprestimos = [
      ...this.emprestimos,
      {
        id: this.nextId++,
        ...dados,
        iof,
        valorContratado,
        credor: dados.credor.trim(),
      },
    ];
    this.persistir();
    return true;
  }

  atualizarEmprestimo(id: number, dados: NovoEmprestimo): boolean {
    const iof = calcularIof(dados.valorInicial, dados.parcelas);
    const valorContratado = valorContratadoComIof(dados.valorInicial, dados.parcelas);
    if (
      !emprestimoValido(dados) ||
      iof === null ||
      valorContratado === null ||
      !this.emprestimos.some((item) => item.id === id)
    ) {
      return false;
    }

    this.emprestimos = this.emprestimos.map((item) =>
      item.id === id
        ? {
            ...dados,
            iof,
            valorContratado,
            credor: dados.credor.trim(),
            id,
          }
        : item,
    );
    this.persistir();
    return true;
  }

  marcarParcelaPaga(id: number): void {
    this.emprestimos = this.emprestimos.map((item) =>
      item.id === id && item.parcelasPagas < item.parcelas
        ? { ...item, parcelasPagas: item.parcelasPagas + 1 }
        : item,
    );
    this.persistir();
  }

  removerEmprestimo(id: number): void {
    this.emprestimos = this.emprestimos.filter((item) => item.id !== id);
    this.persistir();
  }

  limparTudo(): void {
    this.emprestimos = [];
    this.nextId = 1;
    this.persistir();
  }

  persistir(): void {
    this.erroPersistencia = this.storage.salvar({
      emprestimos: this.emprestimos,
      nextId: this.nextId,
    })
      ? ''
      : 'Não foi possível salvar seus empréstimos neste navegador. Anote os dados para evitar perdê-los.';
  }
}
