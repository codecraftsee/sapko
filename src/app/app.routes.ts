import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { profileCompleteGuard } from './core/guards/profile-complete.guard';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent) },
  {
    path: 'udomi',
    loadComponent: () => import('./features/adoption/adoption-list.component').then((m) => m.AdoptionListComponent),
  },
  {
    path: 'udomi/dodaj',
    canActivate: [authGuard, profileCompleteGuard],
    loadComponent: () => import('./features/adoption/adoption-form.component').then((m) => m.AdoptionFormComponent),
  },
  {
    path: 'udomi/:id',
    loadComponent: () => import('./features/adoption/adoption-detail.component').then((m) => m.AdoptionDetailComponent),
  },
  {
    path: 'urgentno',
    loadComponent: () => import('./features/urgent/urgent-board.component').then((m) => m.UrgentBoardComponent),
  },
  {
    path: 'urgentno/novo',
    canActivate: [authGuard, profileCompleteGuard],
    loadComponent: () => import('./features/urgent/urgent-form.component').then((m) => m.UrgentFormComponent),
  },
  {
    path: 'urgentno/:id',
    loadComponent: () => import('./features/urgent/urgent-detail.component').then((m) => m.UrgentDetailComponent),
  },
  {
    path: 'donori',
    loadComponent: () => import('./features/donors/donors-info.component').then((m) => m.DonorsInfoComponent),
  },
  {
    path: 'donori/registruj',
    canActivate: [authGuard, profileCompleteGuard],
    loadComponent: () => import('./features/donors/donor-form.component').then((m) => m.DonorFormComponent),
  },
  {
    path: 'prijava',
    loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'registracija',
    loadComponent: () => import('./features/auth/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'moj-nalog',
    canActivate: [authGuard],
    loadComponent: () => import('./features/account/account.component').then((m) => m.AccountComponent),
  },
  { path: '**', redirectTo: '' },
];
