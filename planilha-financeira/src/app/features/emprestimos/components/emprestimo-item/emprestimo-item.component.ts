import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  ViewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgFor, NgIf, PercentPipe } from '@angular/common';
import { BrlCurrencyDirective } from '../../../../shared/directives/brl-currency.directive';
import { BrlPipe } from '../../../../shared/pipes/brl.pipe';
import { classeInstituicaoFinanceira } from '../../../../shared/utils/classe-instituicao-financeira';
import {
  CREDOR_MAXIMO,
  calcularIof,
  cronogramaParcelasEmprestimo,
  diasIofConsiderados,
  jurosTotaisEstimados,
  parcelasRestantes,
  saldoDevedor,
  simularAdiantamentoParcelas,
  PosicaoParcelasAdiantadas,
  SimulacaoAdiantamentoParcelas,
  taxaIofPercentual,
  taxaJurosMensalEstimada,
  valorContratadoComIof,
  valorTotalPagoEstimado,
} from '../../domain/emprestimo-calculos';
import {
  Emprestimo,
  NovoEmprestimo,
  ParcelaEmprestimoProjetada,
} from '../../domain/emprestimo.model';

@Component({
  selector: 'app-emprestimo-item',
  imports: [
    FormsModule,
    NgFor,
    NgIf,
    PercentPipe,
    BrlCurrencyDirective,
    BrlPipe,
  ],
  templateUrl: './emprestimo-item.component.html',
  styleUrls: [
    './emprestimo-item.component.css',
    '../../../../shared/styles/instituicao-financeira.css',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmprestimoItemComponent implements OnChanges {
  @Input({ required: true }) emprestimo!: Emprestimo;
  @Output() atualizar = new EventEmitter<NovoEmprestimo>();
  @Output() remover = new EventEmitter<void>();
  @Output() pagarParcela = new EventEmitter<void>();
  @Output() adicionarParcela = new EventEmitter<void>();

  readonly credorMaximo = CREDOR_MAXIMO;
  credor = '';
  valorInicial = 0;
  valorParcela = 0;
  parcelas = 1;
  parcelasPagas = 0;
  diaVencimento = 1;
  editando = false;
  cronogramaVisivel = false;
  simulacaoVisivel = false;
  quantidadeParcelasAdiantadas = 1;
  posicaoParcelasAdiantadas: PosicaoParcelasAdiantadas = 'ultimas';
  private readonly formatadorMes = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  });

  get restantes(): number {
    return parcelasRestantes(this.emprestimo);
  }

  get classeNomeBanco(): string {
    return classeInstituicaoFinanceira(this.emprestimo.credor);
  }

  get saldoDevedor(): number {
    return saldoDevedor(this.emprestimo);
  }

  get totalPagoEstimado(): number {
    return valorTotalPagoEstimado(this.emprestimo);
  }

  get jurosEstimados(): number {
    return jurosTotaisEstimados(this.emprestimo);
  }

  get taxaMensalEstimada(): number | null {
    return taxaJurosMensalEstimada(this.emprestimo);
  }

  get iofEmprestimo(): number {
    return this.emprestimo.iof ?? 0;
  }

  get taxaIofEmprestimo(): number | null {
    return taxaIofPercentual(this.emprestimo.parcelas);
  }

  get diasIofEmprestimo(): number | null {
    return diasIofConsiderados(this.emprestimo.parcelas);
  }

  get valorInicialEmprestimo(): number {
    return this.emprestimo.valorInicial ?? this.emprestimo.valorContratado;
  }

  get iofEditado(): number | null {
    return calcularIof(this.valorInicial, this.parcelas);
  }

  get taxaIofEditado(): number | null {
    return taxaIofPercentual(this.parcelas);
  }

  get diasIofEditado(): number | null {
    return diasIofConsiderados(this.parcelas);
  }

  get valorContratadoEditado(): number | null {
    return valorContratadoComIof(this.valorInicial, this.parcelas);
  }

  get cronogramaParcelas(): ParcelaEmprestimoProjetada[] {
    return cronogramaParcelasEmprestimo(this.emprestimo);
  }

  get simulacaoAdiantamento(): SimulacaoAdiantamentoParcelas | null {
    return simularAdiantamentoParcelas(
      this.emprestimo,
      this.quantidadeParcelasAdiantadas,
      this.posicaoParcelasAdiantadas,
    );
  }

  get podeSimularAdiantamento(): boolean {
    return this.taxaMensalEstimada !== null && this.restantes > 0 && !this.editando;
  }

  @ViewChild('cronogramaDialog')
  set cronogramaDialog(dialogo: ElementRef<HTMLDialogElement> | undefined) {
    if (dialogo && this.cronogramaVisivel && !dialogo.nativeElement.open) {
      dialogo.nativeElement.showModal();
    }
  }

  @ViewChild('simulacaoDialog')
  set simulacaoDialog(dialogo: ElementRef<HTMLDialogElement> | undefined) {
    if (dialogo && this.simulacaoVisivel && !dialogo.nativeElement.open) {
      dialogo.nativeElement.showModal();
    }
  }

  get podeSalvar(): boolean {
    return (
      this.credor.trim().length > 0 &&
      this.valorInicial > 0 &&
      this.valorParcela > 0 &&
      Number.isInteger(this.parcelas) &&
      this.parcelas > 0 &&
      Number.isInteger(this.parcelasPagas) &&
      this.parcelasPagas >= 0 &&
      this.parcelasPagas <= this.parcelas &&
      Number.isInteger(this.diaVencimento) &&
      this.diaVencimento >= 1 &&
      this.diaVencimento <= 31
    );
  }

  ngOnChanges(): void {
    this.sincronizarCampos();
  }

  alternarEdicao(): void {
    if (this.editando) {
      this.sincronizarCampos();
    }
    this.editando = !this.editando;
  }

  trackByParcela(_index: number, parcela: ParcelaEmprestimoProjetada): number {
    return parcela.numero;
  }

  formatarMesReferencia(data: Date): string {
    return this.formatadorMes.format(data);
  }

  abrirCronograma(): void {
    this.cronogramaVisivel = true;
  }

  fecharCronograma(): void {
    this.cronogramaVisivel = false;
  }

  abrirSimulacao(): void {
    if (!this.podeSimularAdiantamento) {
      return;
    }
    this.quantidadeParcelasAdiantadas = 1;
    this.posicaoParcelasAdiantadas = 'ultimas';
    this.simulacaoVisivel = true;
  }

  fecharSimulacao(): void {
    this.simulacaoVisivel = false;
  }

  private sincronizarCampos(): void {
    this.credor = this.emprestimo.credor;
    this.valorInicial = this.valorInicialEmprestimo;
    this.valorParcela = this.emprestimo.valorParcela;
    this.parcelas = this.emprestimo.parcelas;
    this.parcelasPagas = this.emprestimo.parcelasPagas;
    this.diaVencimento = this.emprestimo.diaVencimento;
  }

  salvar(): void {
    if (!this.podeSalvar) {
      return;
    }
    this.atualizar.emit({
      credor: this.credor,
      valorInicial: this.valorInicial,
      valorParcela: this.valorParcela,
      parcelas: this.parcelas,
      parcelasPagas: this.parcelasPagas,
      diaVencimento: this.diaVencimento,
    });
    this.editando = false;
  }
}
