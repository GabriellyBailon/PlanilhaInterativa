import { Injectable, inject } from '@angular/core';
import {
  cartaoCadastroValido,
  classeValorFinanceiro,
  compraCartaoValida,
  gastoCartaoValido,
  limiteComprometido,
  limiteDisponivel,
  normalizarDiaVencimento,
  sanitizarNomeCartao,
  somarFaturas,
  somarGastos,
  somarGastosDosCartoes,
  somarLimites,
  somarLimitesComprometidos,
  valorFaturaProjetada,
} from '../domain/cartao-calculos';
import {
  CartaoCredito,
  CompraCartao,
  EdicaoGastoAtiva,
  GastoCartao,
  NovaCompraCartao,
  NovoCartao,
  NovoGastoCartao,
} from '../domain/cartao.model';
import { CartoesStorageService } from './cartoes-storage.service';

@Injectable()
export class CartoesFacade {
  private readonly storage = inject(CartoesStorageService);

  cartoes: CartaoCredito[] = [];
  nextId = 1;
  nextGastoId = 1;
  nextCompraId = 1;
  erroPersistencia = '';

  get limiteTotal(): number {
    return somarLimites(this.cartoes);
  }

  get faturaTotal(): number {
    return somarFaturas(this.cartoes);
  }

  get gastosTotal(): number {
    return somarGastosDosCartoes(this.cartoes);
  }

  get limiteDisponivelTotal(): number {
    return this.limiteTotal - somarLimitesComprometidos(this.cartoes);
  }

  get classeLimiteDisponivel(): string {
    return classeValorFinanceiro(this.limiteDisponivelTotal);
  }

  carregarDados(): void {
    const estado = this.storage.carregar();
    if (!estado) {
      return;
    }

    this.cartoes = estado.cartoes;
    this.nextId = estado.nextId;
    this.nextGastoId = estado.nextGastoId;
    this.nextCompraId = estado.nextCompraId;
  }

  persistir(): void {
    const salvo = this.storage.salvar({
      cartoes: this.cartoes,
      nextId: this.nextId,
      nextGastoId: this.nextGastoId,
      nextCompraId: this.nextCompraId,
    });
    this.erroPersistencia = salvo
      ? ''
      : 'Não foi possível salvar seus dados neste navegador. Exporte ou anote os cartões para evitar perder as alterações.';
  }

  cadastrarCartao(novo: NovoCartao): boolean {
    if (
      !cartaoCadastroValido(novo.nome, novo.limite, novo.diaVencimento, novo.valorFatura)
    ) {
      return false;
    }

    const diaVencimento = normalizarDiaVencimento(novo.diaVencimento);
    if (diaVencimento === null) {
      return false;
    }

    this.cartoes = [
      ...this.cartoes,
      {
        id: this.nextId++,
        nome: sanitizarNomeCartao(novo.nome),
        limite: this.asNumero(novo.limite),
        diaVencimento,
        valorFatura: this.asNumero(novo.valorFatura),
        gastos: [],
        compras: [],
      },
    ];
    this.persistir();
    return true;
  }

  atualizarCartao(id: number, dados: NovoCartao): boolean {
    if (
      !cartaoCadastroValido(dados.nome, dados.limite, dados.diaVencimento, dados.valorFatura)
    ) {
      return false;
    }

    const indice = this.cartoes.findIndex((cartao) => cartao.id === id);
    if (indice < 0) {
      return false;
    }

    const diaVencimento = normalizarDiaVencimento(dados.diaVencimento);
    if (diaVencimento === null) {
      return false;
    }

    this.cartoes = this.cartoes.map((cartao) =>
      cartao.id === id
        ? {
            ...cartao,
            nome: sanitizarNomeCartao(dados.nome),
            limite: this.asNumero(dados.limite),
            diaVencimento,
            valorFatura: this.asNumero(dados.valorFatura),
          }
        : cartao,
    );
    this.persistir();
    return true;
  }

  removerCartao(id: number): void {
    this.cartoes = this.cartoes.filter((cartao) => cartao.id !== id);
    this.persistir();
  }

  adicionarGasto(cartaoId: number, novo: NovoGastoCartao): boolean {
    if (!gastoCartaoValido(novo.descricao, novo.valor)) {
      return false;
    }

    const cartao = this.obterCartao(cartaoId);
    if (!cartao) {
      return false;
    }

    this.substituirCartao(cartaoId, {
      ...cartao,
      gastos: [...cartao.gastos, this.novoGasto(novo.descricao, novo.valor)],
    });
    this.persistir();
    return true;
  }

  salvarEdicaoGasto(
    edicao: EdicaoGastoAtiva | null,
    descricao: string,
    valor: number,
    dataHora: string,
  ): boolean {
    if (!edicao || !gastoCartaoValido(descricao, valor)) {
      return false;
    }

    const cartao = this.obterCartao(edicao.cartaoId);
    if (!cartao || !cartao.gastos.some((gasto) => gasto.id === edicao.gastoId)) {
      return false;
    }

    const criadoEm = this.converterDataHoraLocalParaIso(dataHora);
    if (!criadoEm) {
      return false;
    }

    this.substituirCartao(edicao.cartaoId, {
      ...cartao,
      gastos: cartao.gastos.map((gasto) =>
        gasto.id === edicao.gastoId
          ? {
              ...gasto,
              descricao: descricao.trim(),
              valor: this.asNumero(valor),
              criadoEm,
            }
          : gasto,
      ),
    });
    this.persistir();
    return true;
  }

  removerGasto(cartaoId: number, gastoId: number): void {
    const cartao = this.obterCartao(cartaoId);
    if (!cartao) {
      return;
    }

    this.substituirCartao(cartaoId, {
      ...cartao,
      gastos: cartao.gastos.filter((gasto) => gasto.id !== gastoId),
    });
    this.persistir();
  }

  limparGastos(cartaoId: number): void {
    const cartao = this.obterCartao(cartaoId);
    if (!cartao) {
      return;
    }

    this.substituirCartao(cartaoId, { ...cartao, gastos: [] });
    this.persistir();
  }

  adicionarCompra(cartaoId: number, nova: NovaCompraCartao): boolean {
    if (
      !compraCartaoValida(
        nova.descricao,
        nova.valorTotal,
        nova.parcelas,
        nova.parcelaAtual,
        nova.parcelaAtualPaga,
      )
    ) {
      return false;
    }

    const cartao = this.obterCartao(cartaoId);
    if (!cartao) {
      return false;
    }

    const compra: CompraCartao = {
      id: this.nextCompraId++,
      descricao: nova.descricao.trim(),
      valorTotal: this.asNumero(nova.valorTotal),
      parcelas: nova.parcelas,
      parcelaAtual: nova.parcelaAtual,
      parcelaAtualPaga: nova.parcelaAtualPaga,
      mesReferencia: this.mesAtual(),
      criadoEm: new Date().toISOString(),
    };
    this.substituirCartao(cartaoId, { ...cartao, compras: [...cartao.compras, compra] });
    this.persistir();
    return true;
  }

  removerCompra(cartaoId: number, compraId: number): void {
    const cartao = this.obterCartao(cartaoId);
    if (!cartao) {
      return;
    }

    this.substituirCartao(cartaoId, {
      ...cartao,
      compras: cartao.compras.filter((compra) => compra.id !== compraId),
    });
    this.persistir();
  }

  limparTudo(): void {
    this.cartoes = [];
    this.nextId = 1;
    this.nextGastoId = 1;
    this.nextCompraId = 1;
    this.persistir();
  }

  obterCartao(id: number): CartaoCredito | undefined {
    return this.cartoes.find((cartao) => cartao.id === id);
  }

  totalGastosDoCartao(cartao: CartaoCredito): number {
    return somarGastos(cartao.gastos);
  }

  limiteDisponivelDoCartao(cartao: CartaoCredito): number {
    return limiteDisponivel(cartao);
  }

  limiteComprometidoDoCartao(cartao: CartaoCredito): number {
    return limiteComprometido(cartao);
  }

  faturaProjetadaDoCartao(cartao: CartaoCredito): number {
    return valorFaturaProjetada(cartao);
  }

  classeLimiteDoCartao(cartao: CartaoCredito): string {
    return classeValorFinanceiro(limiteDisponivel(cartao));
  }

  formatarDataHoraParaEdicao(data?: string): string {
    const valor = data ? new Date(data) : new Date();
    if (Number.isNaN(valor.getTime())) {
      return '';
    }

    return [
      `${String(valor.getFullYear()).padStart(4, '0')}-${String(valor.getMonth() + 1).padStart(2, '0')}-${String(valor.getDate()).padStart(2, '0')}`,
      `${String(valor.getHours()).padStart(2, '0')}:${String(valor.getMinutes()).padStart(2, '0')}:${String(valor.getSeconds()).padStart(2, '0')}`,
    ].join('T');
  }

  private substituirCartao(id: number, atualizado: CartaoCredito): void {
    this.cartoes = this.cartoes.map((cartao) => (cartao.id === id ? atualizado : cartao));
  }

  private novoGasto(descricao: string, valor: unknown): GastoCartao {
    return {
      id: this.nextGastoId++,
      descricao: descricao.trim(),
      valor: this.asNumero(valor),
      criadoEm: new Date().toISOString(),
    };
  }

  private asNumero(valor: unknown): number {
    const numero = typeof valor === 'number' ? valor : Number(valor);
    return Number.isFinite(numero) && numero >= 0 ? numero : 0;
  }

  private mesAtual(): string {
    const hoje = new Date();
    return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
  }

  private converterDataHoraLocalParaIso(valor: string): string | null {
    const correspondencia = valor.match(
      /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/,
    );
    if (!correspondencia) {
      return null;
    }

    const [, anoTexto, mesTexto, diaTexto, horaTexto, minutoTexto, segundoTexto = '0'] =
      correspondencia;
    const partes = [anoTexto, mesTexto, diaTexto, horaTexto, minutoTexto, segundoTexto].map(
      Number,
    );
    const data = new Date(partes[0], partes[1] - 1, partes[2], partes[3], partes[4], partes[5]);

    if (
      data.getFullYear() !== partes[0] ||
      data.getMonth() !== partes[1] - 1 ||
      data.getDate() !== partes[2] ||
      data.getHours() !== partes[3] ||
      data.getMinutes() !== partes[4] ||
      data.getSeconds() !== partes[5]
    ) {
      return null;
    }

    return data.toISOString();
  }
}
