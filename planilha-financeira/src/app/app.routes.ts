import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/planilha/pages/planilha-page.component').then(
        (module) => module.PlanilhaPageComponent,
      ),
  },
  {
    path: 'cartoes',
    loadComponent: () =>
      import('./features/cartoes/pages/cartoes-page.component').then(
        (module) => module.CartoesPageComponent,
      ),
  },
  {
    path: 'emprestimos',
    loadComponent: () =>
      import('./features/emprestimos/pages/emprestimos-page.component').then(
        (module) => module.EmprestimosPageComponent,
      ),
  },
  {
    path: 'simulador-emprestimos',
    loadComponent: () =>
      import('./features/emprestimos/pages/simulador-emprestimos-page.component').then(
        (module) => module.SimuladorEmprestimosPageComponent,
      ),
  },
  {
    path: 'saude-financeira',
    loadComponent: () =>
      import('./features/saude-financeira/pages/saude-financeira-page.component').then(
        (module) => module.SaudeFinanceiraPageComponent,
      ),
  },
  { path: '**', redirectTo: '' },
];
