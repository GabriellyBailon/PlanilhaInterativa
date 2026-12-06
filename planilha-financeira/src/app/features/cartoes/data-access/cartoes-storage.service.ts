import { Injectable } from '@angular/core';
import {
  normalizarDiaVencimento,
  numeroNaoNegativo,
  numeroPositivo,
  sanitizarNomeCartao,
} from '../domain/cartao-calculos';
import { CartaoCredito, CompraCartao, EstadoCartoes, GastoCartao } from '../domain/cartao.model';

export const CARTOES_STORAGE_KEY = 'cartoes-credito:v1';

@Injectable({ providedIn: 'root' })
export class CartoesStorageService {
  carregar(): EstadoCartoes | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }

    try {
      const bruto = localStorage.getItem(CARTOES_STORAGE_KEY);
      if (!bruto) {
        return null;
      }

      const parsed = JSON.parse(bruto) as unknown;
      return this.validarEstado(parsed);
    } catch {
      return null;
    }
  }

  salvar(estado: EstadoCartoes): boolean {
    try {
      if (typeof localStorage === 'undefined') {
        return false;
      }

      localStorage.setItem(CARTOES_STORAGE_KEY, JSON.stringify(estado));
      return true;
    } catch {
      return false;
    }
  }

  private validarEstado(dados: unknown): EstadoCartoes | null {
    if (!dados || typeof dados !== 'object') {
      return null;
    }

    const obj = dados as Record<string, unknown>;
    const cartoes = this.validarCartoes(obj['cartoes']);
    if (cartoes === null) {
      return null;
    }

    const nextId = this.validarProximoId(obj['nextId'], cartoes.map((cartao) => cartao.id));
    const idsGastos = cartoes.flatMap((cartao) => cartao.gastos.map((gasto) => gasto.id));
    const nextGastoId = this.validarProximoId(obj['nextGastoId'], idsGastos);
    const idsCompras = cartoes.flatMap((cartao) => cartao.compras.map((compra) => compra.id));
    const nextCompraId = this.validarProximoId(obj['nextCompraId'], idsCompras);

    return { cartoes, nextId, nextGastoId, nextCompraId };
  }

  private validarProximoId(valor: unknown, idsExistentes: number[]): number {
    const maiorId = idsExistentes.reduce((max, id) => Math.max(max, id), 0);
    const candidato =
      typeof valor === 'number' && Number.isInteger(valor) && valor > 0 ? valor : 1;
    return candidato <= maiorId ? maiorId + 1 : candidato;
  }

  private validarCartoes(valor: unknown): CartaoCredito[] | null {
    if (!Array.isArray(valor)) {
      return null;
    }

    const lista: CartaoCredito[] = [];
    const idsCartoes = new Set<number>();
    const idsGastos = new Set<number>();
    const idsCompras = new Set<number>();

    for (const item of valor) {
      const cartao = this.validarCartao(item);
      if (
        !cartao ||
        idsCartoes.has(cartao.id) ||
        cartao.gastos.some((gasto) => idsGastos.has(gasto.id)) ||
        cartao.compras.some((compra) => idsCompras.has(compra.id))
      ) {
        return null;
      }

      idsCartoes.add(cartao.id);
      for (const gasto of cartao.gastos) {
        idsGastos.add(gasto.id);
      }
      for (const compra of cartao.compras) {
        idsCompras.add(compra.id);
      }
      lista.push(cartao);
    }

    return lista;
  }

  private validarCartao(item: unknown): CartaoCredito | null {
    if (!item || typeof item !== 'object') {
      return null;
    }

    const registro = item as Record<string, unknown>;
    const id = registro['id'];
    const nomeBruto = registro['nome'];
    const limite = registro['limite'];
    const diaVencimento = normalizarDiaVencimento(registro['diaVencimento']);
    const valorFatura = registro['valorFatura'];
    const gastos = this.validarGastos(registro['gastos']);
    const compras = this.validarCompras(registro['compras']);

    if (
      typeof id !== 'number' ||
      !Number.isInteger(id) ||
      id < 1 ||
      typeof nomeBruto !== 'string' ||
      !numeroPositivo(limite) ||
      diaVencimento === null ||
      !numeroNaoNegativo(valorFatura) ||
      gastos === null ||
      compras === null
    ) {
      return null;
    }

    const nome = sanitizarNomeCartao(nomeBruto);
    if (!nome) {
      return null;
    }

    return {
      id,
      nome,
      limite,
      diaVencimento,
      valorFatura,
      gastos,
      compras,
    };
  }

  private validarCompras(valor: unknown): CompraCartao[] | null {
    if (valor === undefined || valor === null) {
      return [];
    }
    if (!Array.isArray(valor)) {
      return null;
    }

    const lista: CompraCartao[] = [];

    for (const item of valor) {
      if (!item || typeof item !== 'object') {
        return null;
      }

      const registro = item as Record<string, unknown>;
      const id = registro['id'];
      const descricao = registro['descricao'];
      const valorTotal = registro['valorTotal'];
      const parcelas = registro['parcelas'];
      const criadoEm = this.validarCriadoEm(registro['criadoEm']);
      const parcelaAtual = registro['parcelaAtual'] ?? 1;
      const parcelaAtualPaga = registro['parcelaAtualPaga'] ?? false;
      const mesReferencia = this.validarMesReferencia(registro['mesReferencia'], criadoEm);

      if (
        typeof id !== 'number' ||
        !Number.isInteger(id) ||
        id < 1 ||
        typeof descricao !== 'string' ||
        descricao.trim().length === 0 ||
        !numeroPositivo(valorTotal) ||
        typeof parcelas !== 'number' ||
        !Number.isInteger(parcelas) ||
        parcelas < 1 ||
        typeof parcelaAtual !== 'number' ||
        !Number.isInteger(parcelaAtual) ||
        parcelaAtual < 1 ||
        parcelaAtual > parcelas ||
        typeof parcelaAtualPaga !== 'boolean' ||
        !mesReferencia ||
        (registro['criadoEm'] !== undefined && registro['criadoEm'] !== null && !criadoEm)
      ) {
        return null;
      }

      lista.push({
        id,
        descricao: descricao.trim(),
        valorTotal,
        parcelas,
        parcelaAtual,
        parcelaAtualPaga,
        mesReferencia,
        ...(criadoEm ? { criadoEm } : {}),
      });
    }

    return lista;
  }

  private validarGastos(valor: unknown): GastoCartao[] | null {
    if (valor === undefined || valor === null) {
      return [];
    }
    if (!Array.isArray(valor)) {
      return null;
    }

    const lista: GastoCartao[] = [];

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
        descricao.trim().length === 0 ||
        !numeroPositivo(valorItem)
      ) {
        return null;
      }

      const criadoEm = this.validarCriadoEm(registro['criadoEm']);
      if (registro['criadoEm'] !== undefined && registro['criadoEm'] !== null && !criadoEm) {
        return null;
      }

      lista.push({
        id,
        descricao: descricao.trim(),
        valor: valorItem,
        ...(criadoEm ? { criadoEm } : {}),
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

  private validarMesReferencia(valor: unknown, criadoEm?: string): string | null {
    if (valor !== undefined && valor !== null) {
      if (typeof valor !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(valor)) {
        return null;
      }
      return valor;
    }

    if (criadoEm) {
      const data = new Date(criadoEm);
      return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}`;
    }

    const hoje = new Date();
    return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
  }
}
