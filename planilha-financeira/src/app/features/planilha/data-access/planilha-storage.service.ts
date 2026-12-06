import { Injectable } from '@angular/core';
import {
  EstadoPlanilha,
  LancamentoPersistido,
  OrigemLancamento,
  NovoLancamento,
} from '../domain/planilha.model';

export type {
  EstadoPlanilha,
  LancamentoPersistido,
} from '../domain/planilha.model';

const STORAGE_KEY = 'planilha-financeira:v1';

@Injectable({ providedIn: 'root' })
export class PlanilhaStorageService {
  carregar(): EstadoPlanilha | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }

    try {
      const bruto = localStorage.getItem(STORAGE_KEY);
      if (!bruto) {
        return null;
      }

      const parsed = JSON.parse(bruto) as unknown;
      return this.validarEstado(parsed);
    } catch {
      return null;
    }
  }

  salvar(estado: EstadoPlanilha): boolean {
    try {
      if (typeof localStorage === 'undefined') {
        return false;
      }

      localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
      return true;
    } catch {
      return false;
    }
  }

  adicionarSaida(novo: NovoLancamento, origem: OrigemLancamento): boolean {
    if (!novo.descricao.trim() || !Number.isFinite(novo.valor) || novo.valor <= 0) {
      return false;
    }

    let estado = this.carregar();
    if (!estado) {
      try {
        if (typeof localStorage === 'undefined' || localStorage.getItem(STORAGE_KEY) !== null) {
          return false;
        }
      } catch {
        return false;
      }

      estado = {
        entradas: [],
        saidas: [],
        economias: [],
        nextId: 1,
      };
    }

    const saida: LancamentoPersistido = {
      id: estado.nextId,
      descricao: novo.descricao.trim(),
      valor: novo.valor,
      criadoEm: new Date().toISOString(),
      origem,
    };

    return this.salvar({
      ...estado,
      saidas: [saida, ...estado.saidas],
      nextId: estado.nextId + 1,
    });
  }

  private validarEstado(dados: unknown): EstadoPlanilha | null {
    if (!dados || typeof dados !== 'object') {
      return null;
    }

    const obj = dados as Record<string, unknown>;
    const entradas = this.validarLista(obj['entradas']);
    const saidas = this.validarLista(obj['saidas']);

    if (entradas === null || saidas === null) {
      return null;
    }

    const economiasBruto = obj['economias'];
    const economias =
      economiasBruto === undefined || economiasBruto === null
        ? []
        : this.validarLista(economiasBruto);
    if (economias === null) {
      return null;
    }

    const nextIdBruto = obj['nextId'];
    let nextId =
      typeof nextIdBruto === 'number' && Number.isInteger(nextIdBruto) && nextIdBruto > 0
        ? nextIdBruto
        : 1;

    const maiorId = [...entradas, ...saidas, ...economias].reduce(
      (max, item) => Math.max(max, item.id),
      0,
    );
    if (nextId <= maiorId) {
      nextId = maiorId + 1;
    }

    const nomePagina = this.validarNomePagina(obj['nomePagina']);
    const mostrarResumoPercentuais = this.validarMostrarResumoPercentuais(
      obj['mostrarResumoPercentuais'],
    );

    return {
      entradas,
      saidas,
      economias,
      nextId,
      ...(nomePagina ? { nomePagina } : {}),
      ...(mostrarResumoPercentuais === false ? { mostrarResumoPercentuais: false } : {}),
    };
  }

  private validarMostrarResumoPercentuais(valor: unknown): boolean | undefined {
    if (valor === undefined || valor === null) {
      return undefined;
    }
    if (typeof valor !== 'boolean') {
      return undefined;
    }
    return valor;
  }

  private validarNomePagina(valor: unknown): string | undefined {
    if (valor === undefined || valor === null) {
      return undefined;
    }
    if (typeof valor !== 'string') {
      return undefined;
    }
    const nome = valor.trim();
    if (!nome) {
      return undefined;
    }
    return nome.slice(0, 80);
  }

  private validarLista(valor: unknown): LancamentoPersistido[] | null {
    if (!Array.isArray(valor)) {
      return null;
    }

    const lista: LancamentoPersistido[] = [];

    for (const item of valor) {
      if (!item || typeof item !== 'object') {
        return null;
      }

      const registro = item as Record<string, unknown>;
      const id = registro['id'];
      const descricao = registro['descricao'];
      const valorItem = registro['valor'];

      if (
        typeof id !== 'number' ||
        !Number.isInteger(id) ||
        id < 1 ||
        typeof descricao !== 'string' ||
        typeof valorItem !== 'number' ||
        !Number.isFinite(valorItem) ||
        valorItem <= 0
      ) {
        return null;
      }

      const criadoEm = this.validarCriadoEm(registro['criadoEm']);
      if (registro['criadoEm'] !== undefined && registro['criadoEm'] !== null && !criadoEm) {
        return null;
      }
      const origem = this.validarOrigem(registro['origem']);
      if (registro['origem'] !== undefined && registro['origem'] !== null && !origem) {
        return null;
      }

      lista.push({
        id,
        descricao,
        valor: valorItem,
        ...(criadoEm ? { criadoEm } : {}),
        ...(origem ? { origem } : {}),
      });
    }

    return lista;
  }

  private validarCriadoEm(valor: unknown): string | undefined {
    if (valor === undefined || valor === null) {
      return undefined;
    }
    if (typeof valor !== 'string') {
      return undefined;
    }
    const instante = Date.parse(valor);
    if (!Number.isFinite(instante)) {
      return undefined;
    }
    return valor;
  }

  private validarOrigem(valor: unknown): OrigemLancamento | undefined {
    if (valor === 'cartoes' || valor === 'emprestimos') {
      return valor;
    }
    return undefined;
  }
}
