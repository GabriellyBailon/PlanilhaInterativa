import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BrlCurrencyDirective } from '../../../../shared/directives/brl-currency.directive';
import { BrlPipe } from '../../../../shared/pipes/brl.pipe';
import {
  cartaoCadastroValido,
  compraCartaoValida,
  mesQuitacaoCompra,
  NOME_CARTAO_MAXIMO,
  parcelaAtualCompra,
  parcelasRestantesCompra,
} from '../../domain/cartao-calculos';
import {
  CartaoCredito,
  CompraCartao,
  NovaCompraCartao,
  NovoCartao,
} from '../../domain/cartao.model';

@Component({
  selector: 'app-cartao-item',
  imports: [FormsModule, NgIf, NgFor, BrlCurrencyDirective, BrlPipe],
  templateUrl: './cartao-item.component.html',
  styleUrls: ['./cartao-item.component.css', './cartao-item.responsive.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartaoItemComponent implements OnChanges {
  @Input({ required: true }) cartao!: CartaoCredito;
  @Input() limiteDisponivel = 0;
  @Input() classeLimite = 'saldo-alerta';
  @Input() limiteComprometido = 0;
  @Input() faturaProjetada = 0;

  @Output() atualizarCartao = new EventEmitter<NovoCartao>();
  @Output() removerCartao = new EventEmitter<void>();
  @Output() adicionarCompra = new EventEmitter<NovaCompraCartao>();
  @Output() removerCompra = new EventEmitter<CompraCartao>();

  readonly nomeMaximo = NOME_CARTAO_MAXIMO;

  nome = '';
  limite = 0;
  diaVencimento = 1;
  valorFatura = 0;
  descricaoNovaCompra = '';
  valorTotalNovaCompra = 0;
  parcelasNovaCompra = 1;
  parcelaAtualNovaCompra = 1;
  parcelaAtualPagaNovaCompra = false;

  get vencimentoPassou(): boolean {
    return this.cartao.diaVencimento < new Date().getDate();
  }

  get classeNomeCartao(): string {
    const nomeNormalizado = this.cartao.nome
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

    if (nomeNormalizado.includes('nubank') || /(?:^|\W)nu(?:\W|$)/.test(nomeNormalizado)) {
      return 'nome-cartao--nubank';
    }
    if (nomeNormalizado.includes('itau')) {
      return 'nome-cartao--itau';
    }
    if (/(?:^|\W)inter(?:\W|$)/.test(nomeNormalizado)) {
      return 'nome-cartao--inter';
    }
    if (nomeNormalizado.includes('santander') || nomeNormalizado.includes('bradesco')) {
      return 'nome-cartao--vermelho';
    }
    if (/(?:^|\W)caixa(?:\W|$)/.test(nomeNormalizado)) {
      return 'nome-cartao--caixa';
    }
    if (/(?:^|\W)c6(?:\W|$)/.test(nomeNormalizado)) {
      return 'nome-cartao--c6';
    }
    if (nomeNormalizado.includes('neon')) {
      return 'nome-cartao--neon';
    }
    if (nomeNormalizado.includes('sicoob') || nomeNormalizado.includes('sicredi')) {
      return 'nome-cartao--cooperativa';
    }
    if (nomeNormalizado.includes('banco do brasil') || nomeNormalizado.includes('ourocard')) {
      return 'nome-cartao--banco-do-brasil';
    }
    if (nomeNormalizado.includes('mercado pago') || nomeNormalizado.includes('mercadopago')) {
      return 'nome-cartao--mercado-pago';
    }
    if (nomeNormalizado.includes('picpay')) {
      return 'nome-cartao--picpay';
    }
    if (nomeNormalizado.includes('sofisa')) {
      return 'nome-cartao--sofisa';
    }
    return '';
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['cartao']) {
      this.sincronizarCamposDoCartao();
    }

  }

  get podeSalvarCartao(): boolean {
    return cartaoCadastroValido(this.nome, this.limite, this.diaVencimento, this.valorFatura);
  }

  get podeAdicionarCompra(): boolean {
    return compraCartaoValida(
      this.descricaoNovaCompra,
      this.valorTotalNovaCompra,
      this.parcelasNovaCompra,
      this.parcelaAtualNovaCompra,
      this.parcelaAtualPagaNovaCompra,
    );
  }

  get percentualFatura(): number {
    return this.calcularPercentual(this.faturaProjetada);
  }

  get percentualLimite(): number {
    return this.calcularPercentual(this.limiteComprometido);
  }

  get classeBarraFatura(): string {
    return this.calcularClasseBarra(this.faturaProjetada);
  }

  get classeBarraLimite(): string {
    return this.calcularClasseBarra(this.limiteComprometido);
  }

  get larguraBarraFatura(): number {
    return Math.min(this.percentualFatura, 100);
  }

  get larguraBarraLimite(): number {
    return Math.min(this.percentualLimite, 100);
  }

  aoSalvarCartao(): void {
    if (!this.podeSalvarCartao) {
      return;
    }

    this.atualizarCartao.emit({
      nome: this.nome,
      limite: this.limite,
      diaVencimento: this.diaVencimento,
      valorFatura: this.valorFatura,
    });
  }

  aoAdicionarCompra(): void {
    if (!this.podeAdicionarCompra) {
      return;
    }

    this.adicionarCompra.emit({
      descricao: this.descricaoNovaCompra,
      valorTotal: this.valorTotalNovaCompra,
      parcelas: this.parcelasNovaCompra,
      parcelaAtual: this.parcelaAtualNovaCompra,
      parcelaAtualPaga: this.parcelaAtualPagaNovaCompra,
    });
    this.descricaoNovaCompra = '';
    this.valorTotalNovaCompra = 0;
    this.parcelasNovaCompra = 1;
    this.parcelaAtualNovaCompra = 1;
    this.parcelaAtualPagaNovaCompra = false;
  }

  trackByCompra(_index: number, compra: CompraCartao): number {
    return compra.id;
  }

  parcelaAtual(compra: CompraCartao): number {
    return parcelaAtualCompra(compra);
  }

  parcelasRestantes(compra: CompraCartao): number {
    return parcelasRestantesCompra(compra);
  }

  previsaoQuitacao(compra: CompraCartao): string {
    return new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(
      mesQuitacaoCompra(compra),
    );
  }

  private sincronizarCamposDoCartao(): void {
    this.nome = this.cartao.nome;
    this.limite = this.cartao.limite;
    this.diaVencimento = this.cartao.diaVencimento;
    this.valorFatura = this.cartao.valorFatura;
  }

  private calcularPercentual(valor: number): number {
    if (this.cartao.limite <= 0) {
      return 0;
    }
    return Math.round((valor / this.cartao.limite) * 100);
  }

  private calcularClasseBarra(valor: number): string {
    if (this.cartao.limite <= 0 || (valor / this.cartao.limite) * 100 <= 70) {
      return 'uso-baixo';
    }
    if ((valor / this.cartao.limite) * 100 <= 90) {
      return 'uso-moderado';
    }
    return 'uso-alto';
  }
}
