import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AppComponent } from './app.component';
import { routes } from './app.routes';
import { CartoesPageComponent } from './features/cartoes/pages/cartoes-page.component';
import { EmprestimosPageComponent } from './features/emprestimos/pages/emprestimos-page.component';
import { SimuladorEmprestimosPageComponent } from './features/emprestimos/pages/simulador-emprestimos-page.component';
import { PlanilhaPageComponent } from './features/planilha/pages/planilha-page.component';
import { SaudeFinanceiraPageComponent } from './features/saude-financeira/pages/saude-financeira-page.component';

describe('Aplicação principal', () => {
  it('cria a estrutura principal da aplicação', async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter(routes)],
    }).compileComponents();

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
    expect(fixture.nativeElement.querySelector('router-outlet')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('app-menu-principal')).toBeTruthy();
  });

  it('carrega a planilha ao acessar a rota inicial', async () => {
    await TestBed.configureTestingModule({
      providers: [provideRouter(routes)],
    }).compileComponents();

    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/', PlanilhaPageComponent);

    expect(page).toBeTruthy();
  });

  it('carrega a página de cartões na rota correspondente', async () => {
    await TestBed.configureTestingModule({
      providers: [provideRouter(routes)],
    }).compileComponents();

    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/cartoes', CartoesPageComponent);

    expect(page).toBeTruthy();
  });

  it('carrega a página de empréstimos na rota correspondente', async () => {
    await TestBed.configureTestingModule({
      providers: [provideRouter(routes)],
    }).compileComponents();

    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/emprestimos', EmprestimosPageComponent);

    expect(page).toBeTruthy();
  });

  it('carrega o simulador de empréstimos na rota correspondente', async () => {
    await TestBed.configureTestingModule({
      providers: [provideRouter(routes)],
    }).compileComponents();

    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl(
      '/simulador-emprestimos',
      SimuladorEmprestimosPageComponent,
    );

    expect(page).toBeTruthy();
  });

  it('carrega a página de saúde financeira na rota correspondente', async () => {
    await TestBed.configureTestingModule({
      providers: [provideRouter(routes)],
    }).compileComponents();

    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/saude-financeira', SaudeFinanceiraPageComponent);

    expect(page).toBeTruthy();
  });
});
