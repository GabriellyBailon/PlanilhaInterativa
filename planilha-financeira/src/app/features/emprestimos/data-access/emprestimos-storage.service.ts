import { Injectable } from '@angular/core';
import {
  calcularIof,
  emprestimoValido,
  valorContratadoComIof,
} from '../domain/emprestimo-calculos';
import { Emprestimo, EstadoEmprestimos } from '../domain/emprestimo.model';

export const EMPRESTIMOS_STORAGE_KEY = 'emprestimos:v1';

@Injectable({ providedIn: 'root' })
export class EmprestimosStorageService {
  carregar(): EstadoEmprestimos | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }

    try {
      const bruto = localStorage.getItem(EMPRESTIMOS_STORAGE_KEY);
      return bruto ? this.validarEstado(JSON.parse(bruto) as unknown) : null;
    } catch {
      return null;
    }
  }

  salvar(estado: EstadoEmprestimos): boolean {
    try {
      if (typeof localStorage === 'undefined') {
        return false;
      }

      localStorage.setItem(EMPRESTIMOS_STORAGE_KEY, JSON.stringify(estado));
      return true;
    } catch {
      return false;
    }
  }

  private validarEstado(dados: unknown): EstadoEmprestimos | null {
    if (!dados || typeof dados !== 'object') {
      return null;
    }

    const registro = dados as Record<string, unknown>;
    if (!Array.isArray(registro['emprestimos'])) {
      return null;
    }

    const emprestimos: Emprestimo[] = [];
    const ids = new Set<number>();
    for (const item of registro['emprestimos']) {
      const emprestimo = this.validarEmprestimo(item);
      if (!emprestimo || ids.has(emprestimo.id)) {
        return null;
      }
      ids.add(emprestimo.id);
      emprestimos.push(emprestimo);
    }

    const maiorId = emprestimos.reduce((maior, item) => Math.max(maior, item.id), 0);
    const nextId =
      typeof registro['nextId'] === 'number' &&
      Number.isInteger(registro['nextId']) &&
      registro['nextId'] > maiorId
        ? registro['nextId']
        : maiorId + 1;
    return { emprestimos, nextId };
  }

  private validarEmprestimo(item: unknown): Emprestimo | null {
    if (!item || typeof item !== 'object') {
      return null;
    }

    const registro = item as Record<string, unknown>;
    const dados = {
      credor: registro['credor'],
      valorContratado: registro['valorContratado'],
      valorParcela: registro['valorParcela'],
      parcelas: registro['parcelas'],
      parcelasPagas: registro['parcelasPagas'],
      diaVencimento: registro['diaVencimento'],
    };
    const temValorInicial = Object.prototype.hasOwnProperty.call(registro, 'valorInicial');
    const temIof = Object.prototype.hasOwnProperty.call(registro, 'iof');
    const valorInicialPersistido = registro['valorInicial'];
    const iofPersistido = registro['iof'];
    const id = registro['id'];
    if (
      typeof id !== 'number' ||
      !Number.isInteger(id) ||
      id < 1 ||
      typeof dados.credor !== 'string' ||
      typeof dados.valorContratado !== 'number' ||
      !Number.isFinite(dados.valorContratado) ||
      typeof dados.valorParcela !== 'number' ||
      typeof dados.parcelas !== 'number' ||
      typeof dados.parcelasPagas !== 'number' ||
      typeof dados.diaVencimento !== 'number' ||
      temValorInicial !== temIof ||
      (temValorInicial && typeof valorInicialPersistido !== 'number') ||
      (temIof && typeof iofPersistido !== 'number')
    ) {
      return null;
    }

    const valorInicial =
      typeof valorInicialPersistido === 'number'
        ? valorInicialPersistido
        : dados.valorContratado;
    const iof = calcularIof(valorInicial, dados.parcelas);
    const valorContratado = valorContratadoComIof(valorInicial, dados.parcelas);
    if (
      iof === null ||
      valorContratado === null ||
      (temIof && (iofPersistido !== iof || dados.valorContratado !== valorContratado)) ||
      !emprestimoValido({
        credor: dados.credor,
        valorInicial,
        valorParcela: dados.valorParcela,
        parcelas: dados.parcelas,
        parcelasPagas: dados.parcelasPagas,
        diaVencimento: dados.diaVencimento,
      })
    ) {
      return null;
    }

    return {
      id,
      credor: dados.credor.trim(),
      valorContratado,
      valorInicial,
      iof,
      valorParcela: dados.valorParcela,
      parcelas: dados.parcelas,
      parcelasPagas: dados.parcelasPagas,
      diaVencimento: dados.diaVencimento,
    };
  }
}
