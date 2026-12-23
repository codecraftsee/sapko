import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent) },
  {
    path: 'udomi',
    loadComponent: () => import('./features/adoption/adoption-list.component').then((m) => m.AdoptionListComponent),
  },
  {
    path: 'urgentno',
    loadComponent: () => import('./features/urgent/urgent-board.component').then((m) => m.UrgentBoardComponent),
  },
  {
    path: 'udomi/novi',
    title: 'Ljubimac za udomljavanje — Šapko',
    canActivate: [authGuard],
    loadComponent: () => import('./features/adoption/adoption-form.component').then((m) => m.AdoptionFormComponent),
  },
  {
    path: 'udomi/:id',
    loadComponent: () => import('./features/adoption/adoption-detail.component').then((m) => m.AdoptionDetailComponent),
  },
  {
    path: 'urgentno/novi',
    title: 'Zatražite hitnu pomoć — Šapko',
    canActivate: [authGuard],
    loadComponent: () => import('./features/urgent/urgent-form.component').then((m) => m.UrgentFormComponent),
  },
  {
    // Lost/found reports opened here are sent on to /izgubljeno-nadjeno/:id.
    path: 'urgentno/:id',
    loadComponent: () => import('./features/urgent/urgent-detail.component').then((m) => m.UrgentDetailComponent),
  },
  {
    path: 'izgubljeno-nadjeno',
    title: 'Izgubljeno & Nađeno — Šapko',
    loadComponent: () => import('./features/reports/lost-found.component').then((m) => m.LostFoundComponent),
  },
  {
    path: 'izgubljeno-nadjeno/:id',
    loadComponent: () => import('./features/reports/report-detail.component').then((m) => m.ReportDetailComponent),
  },
  { path: 'izgubljeni', redirectTo: '/izgubljeno-nadjeno?tab=lost', pathMatch: 'full' },
  { path: 'pronadjeni', redirectTo: '/izgubljeno-nadjeno?tab=found', pathMatch: 'full' },
  {
    path: 'prijavi',
    canActivate: [authGuard],
    loadComponent: () => import('./features/reports/report-hub.component').then((m) => m.ReportHubComponent),
  },
  {
    path: 'prijavi/izgubljen',
    canActivate: [authGuard],
    data: { kind: 'lost' },
    loadComponent: () => import('./features/reports/report-form.component').then((m) => m.ReportFormComponent),
  },
  {
    path: 'prijavi/pronadjen',
    canActivate: [authGuard],
    data: { kind: 'found' },
    loadComponent: () => import('./features/reports/report-form.component').then((m) => m.ReportFormComponent),
  },
  { path: 'prijavi/udomi', redirectTo: 'udomi/novi', pathMatch: 'full' },
  { path: 'prijavi/hitno', redirectTo: 'urgentno/novi', pathMatch: 'full' },
  {
    path: 'donori',
    loadComponent: () => import('./features/donors/donors-info.component').then((m) => m.DonorsInfoComponent),
  },
  {
    path: 'donori/prijava',
    title: 'Prijava donora krvi — Šapko',
    canActivate: [authGuard],
    loadComponent: () => import('./features/donors/donor-form.component').then((m) => m.DonorFormComponent),
  },
  {
    path: 'kako-radi',
    loadComponent: () => import('./features/how-it-works/how-it-works.component').then((m) => m.HowItWorksComponent),
  },
  {
    path: 'privatnost',
    title: 'Politika privatnosti — Šapko',
    loadComponent: () => import('./features/privacy/privacy.component').then((m) => m.PrivacyComponent),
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
    path: 'potvrda-emaila',
    title: 'Potvrda email adrese — Šapko',
    loadComponent: () => import('./features/auth/verify-email.component').then((m) => m.VerifyEmailComponent),
  },
  // Links in verification emails sent before the page got its Serbian path (keeps ?token=).
  { path: 'verify-email', redirectTo: 'potvrda-emaila', pathMatch: 'full' },
  {
    path: 'moj-nalog',
    canActivate: [authGuard],
    loadComponent: () => import('./features/account/account.component').then((m) => m.AccountComponent),
  },
  { path: '**', redirectTo: '' },
];
