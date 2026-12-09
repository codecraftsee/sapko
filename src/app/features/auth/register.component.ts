import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="auth-card">
      <h1>Registracija</h1>
      <form (ngSubmit)="submit()">
        <div class="field">
          <label>Email</label>
          <input type="email" [(ngModel)]="email" name="email" required />
        </div>
        <div class="field">
          <label>Ime i prezime</label>
          <input [(ngModel)]="fullName" name="fullName" />
        </div>
        <div class="field">
          <label>Grad</label>
          <input [(ngModel)]="city" name="city" />
        </div>
        <div class="field">
          <label>Telefon</label>
          <input [(ngModel)]="phone" name="phone" />
        </div>
        <div class="field">
          <label>Lozinka</label>
          <input type="password" [(ngModel)]="password" name="password" minlength="8" required />
        </div>
        @if (error()) { <p class="error">{{ error() }}</p> }
        <button type="submit" class="btn btn--block" [disabled]="loading()">
          {{ loading() ? 'Učitavanje…' : 'Registruj se' }}
        </button>
      </form>
      <p class="alt">Već imate nalog? <a routerLink="/prijava">Prijavite se</a></p>
    </div>
  `,
  styles: [`
    .auth-card {
      max-width: 460px;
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
export class RegisterComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  fullName = '';
  city = '';
  phone = '';
  loading = signal(false);
  error = signal<string | null>(null);

  submit() {
    this.loading.set(true);
    this.error.set(null);
    this.auth
      .register({ email: this.email, password: this.password, full_name: this.fullName, city: this.city, phone: this.phone })
      .subscribe({
        next: () => {
          this.auth.loadCurrentUser().subscribe();
          this.router.navigate(['/']);
        },
        error: (e) => {
          this.error.set(e?.error?.detail ?? 'Greška pri registraciji');
          this.loading.set(false);
        },
      });
  }
}
