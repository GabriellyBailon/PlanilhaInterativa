import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NgIf, PercentPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BrlCurrencyDirective } from '../../../shared/directives/brl-currency.directive';
import { BrlPipe } from '../../../shared/pipes/brl.pipe';
import {
  calcularIof,
  emprestimoValido,
  parcelasRestantes,
  saldoDevedor,
  simularAdiantamentoParcelas,
  SimulacaoAdiantamentoParcelas,
  taxaJurosMensalEstimada,
  valorContratadoComIof,
  valorTotalPagoEstimado,
  jurosTotaisEstimados,
  PosicaoParcelasAdiantadas,
} from '../domain/emprestimo-calculos';
import { Emprestimo } from '../domain/emprestimo.model';

@Component({
  selector: 'app-simulador-emprestimos-page',
  imports: [FormsModule, NgIf, PercentPipe, BrlCurrencyDirective, BrlPipe],
  templateUrl: './simulador-emprestimos-page.component.html',
  styleUrl: './simulador-emprestimos-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SimuladorEmprestimosPageComponent {
  valorInicial = 0;
  valorParcela = 0;
  parcelas = 12;
  parcelasPagas = 0;
  diaVencimento = 1;
  quantidadeParcelasAdiantadas = 1;
  posicaoParcelasAdiantadas: PosicaoParcelasAdiantadas = 'ultimas';

  get emprestimoSimulado(): Emprestimo | null {
    const dados = {
      credor: 'Simulação',
      valorInicial: this.valorInicial,
      valorParcela: this.valorParcela,
      parcelas: this.parcelas,
      parcelasPagas: this.parcelasPagas,
      diaVencimento: this.diaVencimento,
    };
    const iof = calcularIof(dados.valorInicial, dados.parcelas);
    const valorContratado = valorContratadoComIof(dados.valorInicial, dados.parcelas);

    if (!emprestimoValido(dados) || iof === null || valorContratado === null) {
      return null;
    }

    return { id: 0, ...dados, iof, valorContratado };
  }

  get taxaMensalEstimada(): number | null {
    const emprestimo = this.emprestimoSimulado;
    return emprestimo ? taxaJurosMensalEstimada(emprestimo) : null;
  }

  get parcelasRestantes(): number {
    const emprestimo = this.emprestimoSimulado;
    return emprestimo ? parcelasRestantes(emprestimo) : 0;
  }

  get saldoEstimado(): number | null {
    const emprestimo = this.emprestimoSimulado;
    return emprestimo ? saldoDevedor(emprestimo) : null;
  }

  get totalEstimado(): number | null {
    const emprestimo = this.emprestimoSimulado;
    return emprestimo ? valorTotalPagoEstimado(emprestimo) : null;
  }

  get jurosEstimados(): number | null {
    const emprestimo = this.emprestimoSimulado;
    return emprestimo ? jurosTotaisEstimados(emprestimo) : null;
  }

  get simulacaoAdiantamento(): SimulacaoAdiantamentoParcelas | null {
    const emprestimo = this.emprestimoSimulado;
    return emprestimo
      ? simularAdiantamentoParcelas(
          emprestimo,
          this.quantidadeParcelasAdiantadas,
          this.posicaoParcelasAdiantadas,
        )
      : null;
  }
}
