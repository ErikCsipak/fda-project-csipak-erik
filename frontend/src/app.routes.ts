import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'login'
  },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/auth-page.component')
      .then(({ AuthPageComponent }) => AuthPageComponent)
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./features/dashboard/dashboard-page.component')
      .then(({ DashboardPageComponent }) => DashboardPageComponent)
  },
  {
    path: '**',
    redirectTo: 'login'
  }
];
