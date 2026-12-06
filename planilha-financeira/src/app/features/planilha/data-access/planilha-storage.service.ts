import { Injectable } from '@angular/core';
import {
  EstadoPlanilha,
  LancamentoPersistido,
  OrigemLancamento,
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

  sincronizarSaidas(
    origem: OrigemLancamento,
    lancamentos: Array<{ origemId: number; descricao: string; valor: number }>,
  ): boolean {
    const idsNovos = new Set<number>();
    for (const lancamento of lancamentos) {
      if (
        !Number.isInteger(lancamento.origemId) ||
        lancamento.origemId < 1 ||
        idsNovos.has(lancamento.origemId) ||
        !lancamento.descricao.trim() ||
        !Number.isFinite(lancamento.valor) ||
        lancamento.valor < 0
      ) {
        return false;
      }
      idsNovos.add(lancamento.origemId);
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

      if (lancamentos.length === 0) {
        return true;
      }

      estado = {
        entradas: [],
        saidas: [],
        economias: [],
        nextId: 1,
      };
    }

    const existentes = new Map<number, LancamentoPersistido>();
    for (const saida of estado.saidas) {
      if (saida.origem === origem && saida.origemId !== undefined) {
        existentes.set(saida.origemId, existentes.get(saida.origemId) ?? saida);
      }
    }

    let nextId = estado.nextId;
    const agora = new Date().toISOString();
    const saidasSincronizadas: LancamentoPersistido[] = [];
    for (const lancamento of lancamentos) {
      if (lancamento.valor === 0) {
        continue;
      }

      const existente = existentes.get(lancamento.origemId);
      saidasSincronizadas.push({
        id: existente?.id ?? nextId++,
        descricao: lancamento.descricao.trim(),
        valor: lancamento.valor,
        criadoEm: existente?.criadoEm ?? agora,
        origem,
        origemId: lancamento.origemId,
      });
    }

    return this.salvar({
      ...estado,
      saidas: [
        ...saidasSincronizadas,
        ...estado.saidas.filter((saida) => saida.origem !== origem),
      ],
      nextId,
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
      const origemId = registro['origemId'];
      if (
        origemId !== undefined &&
        origemId !== null &&
        (typeof origemId !== 'number' || !Number.isInteger(origemId) || origemId < 1)
      ) {
        return null;
      }

      lista.push({
        id,
        descricao,
        valor: valorItem,
        ...(criadoEm ? { criadoEm } : {}),
        ...(origem ? { origem } : {}),
        ...(typeof origemId === 'number' ? { origemId } : {}),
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
