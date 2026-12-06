import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnInit,
  ViewChild,
  inject,
} from '@angular/core';
import { NgFor, NgIf, PercentPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BrlCurrencyDirective } from '../../../shared/directives/brl-currency.directive';
import { BrlPipe } from '../../../shared/pipes/brl.pipe';
import { EmprestimoItemComponent } from '../components/emprestimo-item/emprestimo-item.component';
import { EmprestimosFacade } from '../data-access/emprestimos.facade';
import { PlanilhaStorageService } from '../../planilha/data-access/planilha-storage.service';
import {
  calcularIof,
  CREDOR_MAXIMO,
  diasIofConsiderados,
  emprestimoValido,
  parcelasRestantes,
  saldoDevedor,
  taxaIofPercentual,
  valorContratadoComIof,
} from '../domain/emprestimo-calculos';
import { Emprestimo, NovoEmprestimo } from '../domain/emprestimo.model';

@Component({
  selector: 'app-emprestimos-page',
  imports: [
    FormsModule,
    PercentPipe,
    NgFor,
    NgIf,
    BrlCurrencyDirective,
    BrlPipe,
    EmprestimoItemComponent,
  ],
  providers: [EmprestimosFacade],
  templateUrl: './emprestimos-page.component.html',
  styleUrl: './emprestimos-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmprestimosPageComponent implements OnInit {
  private readonly facade = inject(EmprestimosFacade);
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

  readonly credorMaximo = CREDOR_MAXIMO;
  readonly tituloPagina = 'Gerenciamento de empréstimos';
  credorNovo = '';
  valorInicialNovo = 0;
  valorParcelaNova = 0;
  parcelasNovas = 1;
  parcelasPagasNovas = 0;
  diaVencimentoNovo = 1;
  mensagemConfirmacao = '';
  mensagemPlanilha = '';
  modoVisualizacao: 'grade' | 'lista' = 'grade';
  ordenacao: 'credor' | 'saldo' | 'parcela' | 'contratado' = 'credor';
  emprestimoSelecionadoId: number | null = null;
  private acaoConfirmada: (() => void) | null = null;

  get emprestimos(): Emprestimo[] {
    return this.facade.emprestimos;
  }
  set emprestimos(value: Emprestimo[]) {
    this.facade.emprestimos = value;
  }

  get emprestimosOrdenados(): Emprestimo[] {
    return [...this.emprestimos].sort((a, b) => {
      if (this.ordenacao === 'saldo') {
        return (
          this.saldoDoEmprestimo(b) - this.saldoDoEmprestimo(a) ||
          this.comparadorNomes.compare(a.credor, b.credor)
        );
      }

      if (this.ordenacao === 'parcela') {
        return (
          this.parcelaMensalDoEmprestimo(b) - this.parcelaMensalDoEmprestimo(a) ||
          this.comparadorNomes.compare(a.credor, b.credor)
        );
      }

      if (this.ordenacao === 'contratado') {
        return (
          b.valorContratado - a.valorContratado ||
          this.comparadorNomes.compare(a.credor, b.credor)
        );
      }
      return this.comparadorNomes.compare(a.credor, b.credor);
    });
  }

  get emprestimosVisiveis(): Emprestimo[] {
    if (this.modoVisualizacao === 'grade') {
      return this.emprestimosOrdenados;
    }
    const selecionado =
      this.emprestimos.find((item) => item.id === this.emprestimoSelecionadoId) ??
      this.emprestimosOrdenados[0];
    return selecionado ? [selecionado] : [];
  }

  get valorContratadoTotal(): number {
    return this.facade.valorContratadoTotal;
  }

  get saldoDevedorTotal(): number {
    return this.facade.saldoDevedorTotal;
  }

  get parcelasMensaisTotal(): number {
    return this.facade.parcelasMensaisTotal;
  }

  get erroPersistencia(): string {
    return this.facade.erroPersistencia || this.erroPlanilhaPersistencia;
  }

  get podeCadastrar(): boolean {
    return emprestimoValido(this.novoEmprestimo());
  }

  get iofEstimadoNovo(): number | null {
    return calcularIof(this.valorInicialNovo, this.parcelasNovas);
  }

  get valorContratadoNovo(): number | null {
    return valorContratadoComIof(this.valorInicialNovo, this.parcelasNovas);
  }

  get taxaIofEstimadoNovo(): number | null {
    return taxaIofPercentual(this.parcelasNovas);
  }

  get diasIofConsideradosNovo(): number | null {
    return diasIofConsiderados(this.parcelasNovas);
  }

  ngOnInit(): void {
    this.facade.carregarDados();
    this.sincronizarEmprestimosComPlanilha();
  }

  trackByEmprestimo(_index: number, emprestimo: Emprestimo): number {
    return emprestimo.id;
  }

  selecionarEmprestimo(id: number): void {
    this.emprestimoSelecionadoId = id;
  }

  cadastrarEmprestimo(): void {
    if (!this.facade.cadastrarEmprestimo(this.novoEmprestimo())) {
      return;
    }
    this.credorNovo = '';
    this.valorInicialNovo = 0;
    this.valorParcelaNova = 0;
    this.parcelasNovas = 1;
    this.parcelasPagasNovas = 0;
    this.diaVencimentoNovo = 1;
    this.sincronizarEmprestimosComPlanilha();
    this.changeDetector.markForCheck();
  }

  atualizarEmprestimo(id: number, dados: NovoEmprestimo): void {
    if (this.facade.atualizarEmprestimo(id, dados)) {
      this.sincronizarEmprestimosComPlanilha();
    }
    this.changeDetector.markForCheck();
  }

  pagarParcela(emprestimo: Emprestimo): void {
    this.facade.marcarParcelaPaga(emprestimo.id);
    this.sincronizarEmprestimosComPlanilha();
    this.changeDetector.markForCheck();
  }

  removerEmprestimo(emprestimo: Emprestimo): void {
    this.solicitarConfirmacao(
      `Deseja remover o empréstimo de ${emprestimo.credor}? Esta ação não pode ser desfeita.`,
      () => {
        this.facade.removerEmprestimo(emprestimo.id);
        this.sincronizarEmprestimosComPlanilha();
      },
    );
  }

  limparTudo(): void {
    this.solicitarConfirmacao(
      'Deseja apagar todos os empréstimos cadastrados? Esta ação não pode ser desfeita.',
      () => {
        this.facade.limparTudo();
        this.sincronizarEmprestimosComPlanilha();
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

  saldoDoEmprestimo(emprestimo: Emprestimo): number {
    return saldoDevedor(emprestimo);
  }

  parcelaMensalDoEmprestimo(emprestimo: Emprestimo): number {
    return emprestimo.parcelasPagas < emprestimo.parcelas ? emprestimo.valorParcela : 0;
  }

  private novoEmprestimo(): NovoEmprestimo {
    return {
      credor: this.credorNovo,
      valorInicial: this.valorInicialNovo,
      valorParcela: this.valorParcelaNova,
      parcelas: this.parcelasNovas,
      parcelasPagas: this.parcelasPagasNovas,
      diaVencimento: this.diaVencimentoNovo,
    };
  }

  private sincronizarEmprestimosComPlanilha(): boolean {
    const parcelas = this.emprestimos
      .filter((emprestimo) => parcelasRestantes(emprestimo) > 0)
      .map((emprestimo) => ({
        origemId: emprestimo.id,
        descricao: `Parcela - ${emprestimo.credor}`,
        valor: emprestimo.valorParcela,
      }));
    const salvo = this.planilhaStorage.sincronizarSaidas('emprestimos', parcelas);
    this.erroPlanilhaPersistencia = salvo
      ? ''
      : 'Não foi possível sincronizar as parcelas com a planilha neste navegador.';
    this.mensagemPlanilha = salvo && parcelas.length > 0
      ? 'As parcelas em aberto foram sincronizadas automaticamente com a planilha.'
      : '';
    return salvo;
  }

  private solicitarConfirmacao(mensagem: string, acao: () => void): void {
    this.mensagemConfirmacao = mensagem;
    this.acaoConfirmada = acao;
    this.changeDetector.markForCheck();
  }
}
