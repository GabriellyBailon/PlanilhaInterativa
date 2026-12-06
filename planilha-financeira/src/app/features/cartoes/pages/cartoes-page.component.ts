import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnInit,
  ViewChild,
  inject,
} from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BrlCurrencyDirective } from '../../../shared/directives/brl-currency.directive';
import { BrlPipe } from '../../../shared/pipes/brl.pipe';
import { CartaoItemComponent } from '../components/cartao-item/cartao-item.component';
import { CartoesFacade } from '../data-access/cartoes.facade';
import { PlanilhaStorageService } from '../../planilha/data-access/planilha-storage.service';
import {
  cartaoCadastroValido,
  NOME_CARTAO_MAXIMO,
  valorParcelaCompra,
} from '../domain/cartao-calculos';
import {
  CartaoCredito,
  CompraCartao,
  NovaCompraCartao,
  NovoCartao,
} from '../domain/cartao.model';

@Component({
  selector: 'app-cartoes-page',
  imports: [FormsModule, NgIf, NgFor, BrlCurrencyDirective, BrlPipe, CartaoItemComponent],
  providers: [CartoesFacade],
  templateUrl: './cartoes-page.component.html',
  styleUrls: ['./cartoes-page.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartoesPageComponent implements OnInit {
  private readonly facade = inject(CartoesFacade);
  private readonly planilhaStorage = inject(PlanilhaStorageService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private erroPlanilhaPersistencia = '';
  private readonly comparadorNomes = new Intl.Collator('pt-BR', {
    sensitivity: 'base',
    numeric: true,
  });

  @ViewChild('modalAviso')
  set modalAviso(dialogo: ElementRef<HTMLDialogElement> | undefined) {
    if (dialogo && !dialogo.nativeElement.open) {
      dialogo.nativeElement.showModal();
    }
  }

  @ViewChild('modalConfirmacao')
  set modalConfirmacao(dialogo: ElementRef<HTMLDialogElement> | undefined) {
    if (dialogo && !dialogo.nativeElement.open) {
      dialogo.nativeElement.showModal();
    }
  }

  readonly nomeMaximo = NOME_CARTAO_MAXIMO;
  readonly tituloPagina = 'Cartões de crédito';

  nomeNovo = '';
  limiteNovo = 0;
  diaVencimentoNovo = 1;
  mensagemConfirmacao = '';
  mensagemPlanilha = '';
  modoVisualizacao: 'grade' | 'lista' = 'grade';
  ordenacaoCartoes: 'nome' | 'fatura' | 'limite' = 'nome';
  cartaoSelecionadoId: number | null = null;
  cartaoIdModalCompras: number | null = null;
  private acaoConfirmada: (() => void) | null = null;

  get cartoes(): CartaoCredito[] {
    return this.facade.cartoes;
  }
  set cartoes(value: CartaoCredito[]) {
    this.facade.cartoes = value;
  }

  get cartaoSelecionado(): CartaoCredito | undefined {
    return (
      this.cartoes.find((cartao) => cartao.id === this.cartaoSelecionadoId) ??
      this.cartoesOrdenados[0]
    );
  }

  get cartoesOrdenados(): CartaoCredito[] {
    return [...this.cartoes].sort((a, b) => {
      if (this.ordenacaoCartoes === 'fatura') {
        return (
          this.faturaProjetadaDoCartao(b) - this.faturaProjetadaDoCartao(a) ||
          this.comparadorNomes.compare(a.nome, b.nome)
        );
      }

      if (this.ordenacaoCartoes === 'limite') {
        return b.limite - a.limite || this.comparadorNomes.compare(a.nome, b.nome);
      }

      return this.comparadorNomes.compare(a.nome, b.nome);
    });
  }

  get cartoesVisiveis(): CartaoCredito[] {
    if (this.modoVisualizacao === 'grade') {
      return this.cartoesOrdenados;
    }

    return this.cartaoSelecionado ? [this.cartaoSelecionado] : [];
  }

  get limiteTotal(): number {
    return this.facade.limiteTotal;
  }

  get faturaTotal(): number {
    return this.facade.faturaTotal;
  }

  get limiteDisponivelTotal(): number {
    return this.facade.limiteDisponivelTotal;
  }

  get classeLimiteDisponivel(): string {
    return this.facade.classeLimiteDisponivel;
  }

  get erroPersistencia(): string {
    return this.facade.erroPersistencia || this.erroPlanilhaPersistencia;
  }

  get podeCadastrar(): boolean {
    return cartaoCadastroValido(
      this.nomeNovo,
      this.limiteNovo,
      this.diaVencimentoNovo,
      0,
    );
  }

  ngOnInit(): void {
    this.facade.carregarDados();
    this.sincronizarComprasComPlanilha();
  }

  trackByCartao(_index: number, cartao: CartaoCredito): number {
    return cartao.id;
  }

  selecionarCartao(id: number): void {
    this.cartaoSelecionadoId = id;
  }

  cadastrarCartao(): void {
    if (!this.facade.cadastrarCartao(this.obterNovoCartao())) {
      return;
    }

    this.nomeNovo = '';
    this.limiteNovo = 0;
    this.diaVencimentoNovo = 1;
    const cartao = this.cartoes[this.cartoes.length - 1];
    if (cartao) {
      this.cartaoSelecionadoId = cartao.id;
      this.cartaoIdModalCompras = cartao.id;
    }
    this.changeDetector.markForCheck();
  }

  atualizarCartao(id: number, dados: NovoCartao): void {
    this.facade.atualizarCartao(id, dados);
    this.changeDetector.markForCheck();
  }

  removerCartao(cartao: CartaoCredito): void {
    this.solicitarConfirmacao(
      `Deseja remover o cartão ${cartao.nome}? Esta ação não pode ser desfeita.`,
      () => {
        this.facade.removerCartao(cartao.id);
        this.sincronizarComprasComPlanilha();
      },
    );
  }

  adicionarCompra(cartaoId: number, compra: NovaCompraCartao): void {
    if (this.facade.adicionarCompra(cartaoId, compra)) {
      const compras = this.facade.obterCartao(cartaoId)?.compras ?? [];
      const compraAdicionada = compras[compras.length - 1];
      const salvo = this.sincronizarComprasComPlanilha();
      this.mensagemPlanilha =
        salvo && compraAdicionada
          ? `Compra ${compraAdicionada.descricao} adicionada à planilha.`
          : '';
    }
    this.changeDetector.markForCheck();
  }

  fecharModalCompras(): void {
    this.cartaoIdModalCompras = null;
    this.changeDetector.markForCheck();
  }

  removerCompra(cartaoId: number, compra: CompraCartao): void {
    this.solicitarConfirmacao(
      `Deseja remover a compra ${compra.descricao}? Esta ação não pode ser desfeita.`,
      () => {
        this.facade.removerCompra(cartaoId, compra.id);
        this.sincronizarComprasComPlanilha();
      },
    );
  }

  limparTudo(): void {
    this.solicitarConfirmacao(
      'Deseja apagar todos os cartões cadastrados? Esta ação não pode ser desfeita.',
      () => {
        this.facade.limparTudo();
        this.sincronizarComprasComPlanilha();
      },
    );
  }

  confirmarAcao(): void {
    const acao = this.acaoConfirmada;
    this.cancelarConfirmacao();
    acao?.();
  }

  cancelarConfirmacao(): void {
    this.mensagemConfirmacao = '';
    this.acaoConfirmada = null;
  }

  fecharAvisos(): void {
    this.facade.erroPersistencia = '';
    this.erroPlanilhaPersistencia = '';
    this.changeDetector.markForCheck();
  }

  limiteDisponivelDoCartao(cartao: CartaoCredito): number {
    return this.facade.limiteDisponivelDoCartao(cartao);
  }

  limiteComprometidoDoCartao(cartao: CartaoCredito): number {
    return this.facade.limiteComprometidoDoCartao(cartao);
  }

  faturaProjetadaDoCartao(cartao: CartaoCredito): number {
    return this.facade.faturaProjetadaDoCartao(cartao);
  }

  classeLimiteDoCartao(cartao: CartaoCredito): string {
    return this.facade.classeLimiteDoCartao(cartao);
  }

  private obterNovoCartao(): NovoCartao {
    return {
      nome: this.nomeNovo,
      limite: this.limiteNovo,
      diaVencimento: this.diaVencimentoNovo,
      valorFatura: 0,
    };
  }

  private sincronizarComprasComPlanilha(): boolean {
    const compras = this.cartoes.flatMap((cartao) =>
      cartao.compras.map((compra) => ({
        origemId: compra.id,
        descricao: compra.descricao,
        valor: valorParcelaCompra(compra),
      })),
    );
    const salvo = this.planilhaStorage.sincronizarSaidas('cartoes', compras);
    this.erroPlanilhaPersistencia = salvo
      ? ''
      : 'Não foi possível sincronizar as compras com a planilha neste navegador.';
    return salvo;
  }

  private solicitarConfirmacao(mensagem: string, acao: () => void): void {
    this.mensagemConfirmacao = mensagem;
    this.acaoConfirmada = acao;
    this.changeDetector.markForCheck();
  }
}
