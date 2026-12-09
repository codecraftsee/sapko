import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="auth-card">
      <h1>Prijava</h1>
      <form (ngSubmit)="submit()">
        <div class="field">
          <label>Email</label>
          <input type="email" [(ngModel)]="email" name="email" required />
        </div>
        <div class="field">
          <label>Lozinka</label>
          <input type="password" [(ngModel)]="password" name="password" required />
        </div>
        @if (error()) { <p class="error">{{ error() }}</p> }
        <button type="submit" class="btn btn--block" [disabled]="loading()">
          {{ loading() ? 'Učitavanje…' : 'Prijavi se' }}
        </button>
      </form>
      <p class="alt">Nemate nalog? <a routerLink="/registracija">Registrujte se</a></p>
    </div>
  `,
  styles: [`
    .auth-card {
      max-width: 420px;
      margin: 3rem auto;
      padding: 2.25rem;
      background: var(--bg-card);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border);
      box-shadow: var(--shadow-md);
    }
    h1 { margin: 0 0 1.5rem; font-size: 1.75rem; }
    .alt { margin-top: 1.25rem; text-align: center; font-size: 0.9rem; color: var(--text-muted); }
    .alt a { color: var(--primary); font-weight: 600; }
  `],
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  loading = signal(false);
  error = signal<string | null>(null);

  submit() {
    this.loading.set(true);
    this.error.set(null);
    this.auth.login(this.email, this.password).subscribe({
      next: () => {
        this.auth.loadCurrentUser().subscribe();
        this.router.navigate(['/']);
      },
      error: (e) => {
        this.error.set(e?.error?.detail ?? 'Greška pri prijavi');
        this.loading.set(false);
      },
    });
  }
}
