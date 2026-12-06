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
  { path: '**', redirectTo: '' },
];
