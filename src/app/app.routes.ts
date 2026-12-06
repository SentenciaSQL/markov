import { Routes } from '@angular/router';
import { ShellComponent } from './layout/shell.component';

export const routes: Routes = [
  {
    path: '',
    component: ShellComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'resumen' },
      {
        path: 'resumen',
        loadComponent: () =>
          import('./features/resumen/resumen.page').then((m) => m.ResumenPage),
      },
      {
        path: 'dinamica',
        loadComponent: () =>
          import('./features/dinamica/dinamica.page').then((m) => m.DinamicaPage),
      },
      {
        path: 'variables',
        loadComponent: () =>
          import('./features/variables/variables.page').then((m) => m.VariablesPage),
      },
      {
        path: 'montecarlo',
        loadComponent: () =>
          import('./features/montecarlo/montecarlo.page').then((m) => m.MontecarloPage),
      },
      {
        path: 'sensibilidad',
        loadComponent: () =>
          import('./features/sensibilidad/sensibilidad.page').then((m) => m.SensibilidadPage),
      },
      {
        path: 'ejes',
        loadComponent: () => import('./features/ejes/ejes.page').then((m) => m.EjesPage),
      },
      {
        path: 'simulacion',
        loadComponent: () =>
          import('./features/simulacion/simulacion.page').then((m) => m.SimulacionPage),
      },
    ],
  },
  { path: '**', redirectTo: 'resumen' },
];
