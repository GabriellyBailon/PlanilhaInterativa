import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { RouterLink } from '@angular/router';
import { BrlPipe } from '../../../shared/pipes/brl.pipe';
import { CartoesStorageService } from '../../cartoes/data-access/cartoes-storage.service';
import { somarFaturas } from '../../cartoes/domain/cartao-calculos';
import { EmprestimosStorageService } from '../../emprestimos/data-access/emprestimos-storage.service';
import { parcelasMensaisTotal } from '../../emprestimos/domain/emprestimo-calculos';
import { PlanilhaStorageService } from '../../planilha/data-access/planilha-storage.service';
import { somarLancamentos } from '../../planilha/domain/planilha-calculos';

const META_ECONOMIAS_PERCENTUAL = 20;
const LIMITE_FATURA_PERCENTUAL = 30;
const LIMITE_PARCELAS_PERCENTUAL = 30;

type EstadoCheck = 'adequado' | 'atencao' | 'sem-renda';

interface CheckFinanceiro {
  titulo: string;
  descricao: string;
  valor: number;
  percentual: number | null;
  referencia: string;
  estado: EstadoCheck;
  mensagemEstado: string;
}

@Component({
  selector: 'app-saude-financeira-page',
  imports: [NgFor, NgIf, RouterLink, BrlPipe],
  templateUrl: './saude-financeira-page.component.html',
  styleUrl: './saude-financeira-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SaudeFinanceiraPageComponent implements OnInit {
  private readonly planilhaStorage = inject(PlanilhaStorageService);
  private readonly cartoesStorage = inject(CartoesStorageService);
  private readonly emprestimosStorage = inject(EmprestimosStorageService);

  rendaMensal = 0;
  totalEconomias = 0;
  totalFaturas = 0;
  totalParcelasEmprestimos = 0;

  ngOnInit(): void {
    const planilha = this.planilhaStorage.carregar();
    this.rendaMensal = somarLancamentos(planilha?.entradas ?? []);
    this.totalEconomias = somarLancamentos(planilha?.economias ?? []);

    const cartoes = this.cartoesStorage.carregar();
    this.totalFaturas = somarFaturas(cartoes?.cartoes ?? []);

    const emprestimos = this.emprestimosStorage.carregar();
    this.totalParcelasEmprestimos = parcelasMensaisTotal(emprestimos?.emprestimos ?? []);
  }

  get checks(): CheckFinanceiro[] {
    return [
      this.criarCheck(
        'Economias',
        'Parte da renda que está sendo direcionada para suas economias.',
        this.totalEconomias,
        META_ECONOMIAS_PERCENTUAL,
        'Meta: guardar pelo menos',
        true,
      ),
      this.criarCheck(
        'Faturas de cartão',
        'Total das faturas previstas neste mês, incluindo as parcelas de compras.',
        this.totalFaturas,
        LIMITE_FATURA_PERCENTUAL,
        'Referência: até',
        false,
      ),
      this.criarCheck(
        'Parcelas de empréstimos',
        'Soma mensal das parcelas que ainda estão em aberto.',
        this.totalParcelasEmprestimos,
        LIMITE_PARCELAS_PERCENTUAL,
        'Referência: até',
        false,
      ),
    ];
  }

  formatarPercentual(percentual: number | null): string {
    if (percentual === null) {
      return '—';
    }

    return `${percentual.toLocaleString('pt-BR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 1,
    })}%`;
  }

  private criarCheck(
    titulo: string,
    descricao: string,
    valor: number,
    limitePercentual: number,
    rotuloReferencia: string,
    minimo: boolean,
  ): CheckFinanceiro {
    const percentual = this.rendaMensal > 0 ? (valor / this.rendaMensal) * 100 : null;
    const adequado =
      percentual !== null &&
      (minimo ? percentual >= limitePercentual : percentual <= limitePercentual);
    const estado: EstadoCheck =
      percentual === null ? 'sem-renda' : adequado ? 'adequado' : 'atencao';

    return {
      titulo,
      descricao,
      valor,
      percentual,
      referencia: `${rotuloReferencia} ${limitePercentual}% da renda`,
      estado,
      mensagemEstado:
        estado === 'sem-renda'
          ? 'Informe sua renda na planilha para avaliar este indicador.'
          : estado === 'adequado'
            ? 'Dentro da referência'
            : 'Fora da referência',
    };
  }
}
