import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIf, PercentPipe } from '@angular/common';
import { BrlCurrencyDirective } from '../../../../shared/directives/brl-currency.directive';
import { BrlPipe } from '../../../../shared/pipes/brl.pipe';
import { classeInstituicaoFinanceira } from '../../../../shared/utils/classe-instituicao-financeira';
import {
  CREDOR_MAXIMO,
  jurosTotaisEstimados,
  parcelasRestantes,
  saldoDevedor,
  taxaJurosMensalEstimada,
  valorTotalPagoEstimado,
} from '../../domain/emprestimo-calculos';
import { Emprestimo, NovoEmprestimo } from '../../domain/emprestimo.model';

@Component({
  selector: 'app-emprestimo-item',
  imports: [FormsModule, NgIf, PercentPipe, BrlCurrencyDirective, BrlPipe],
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

  readonly credorMaximo = CREDOR_MAXIMO;
  credor = '';
  valorContratado = 0;
  valorParcela = 0;
  parcelas = 1;
  parcelasPagas = 0;
  diaVencimento = 1;
  editando = false;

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

  get podeSalvar(): boolean {
    return (
      this.credor.trim().length > 0 &&
      this.valorContratado > 0 &&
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

  private sincronizarCampos(): void {
    this.credor = this.emprestimo.credor;
    this.valorContratado = this.emprestimo.valorContratado;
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
      valorContratado: this.valorContratado,
      valorParcela: this.valorParcela,
      parcelas: this.parcelas,
      parcelasPagas: this.parcelasPagas,
      diaVencimento: this.diaVencimento,
    });
    this.editando = false;
  }
}
