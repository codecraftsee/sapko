import { Service, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiMessage, TokenResponse, User } from '../models/api.models';

const ACCESS_KEY = 'sapko.access';
const REFRESH_KEY = 'sapko.refresh';

@Service()
export class AuthService {
  #http = inject(HttpClient);
  readonly #base = environment.apiUrl;

  #user = signal<User | null>(null);
  readonly user = this.#user.asReadonly();
  readonly isLoggedIn = computed(() => this.#user() !== null);
  readonly isAdmin = computed(() => this.#user()?.role === 'admin');

  get accessToken(): string | null {
    return localStorage.getItem(ACCESS_KEY);
  }
  get refreshToken(): string | null {
    return localStorage.getItem(REFRESH_KEY);
  }

  loadCurrentUser(): Observable<User> {
    return this.#http.get<User>(`${this.#base}/api/auth/me`).pipe(
      tap((u) => this.#user.set(u)),
    );
  }

  login(email: string, password: string): Observable<TokenResponse> {
    const body = new HttpParams().set('username', email).set('password', password);
    return this.#http
      .post<TokenResponse>(`${this.#base}/api/auth/login`, body.toString(), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      })
      .pipe(tap((res) => this.#storeTokens(res)));
  }

  register(payload: {
    email: string;
    password: string;
    full_name?: string;
    phone?: string;
    city?: string;
    /** The privacy policy checkbox; the API refuses registration without it. */
    accept_privacy: true;
  }) {
    return this.#http
      .post<TokenResponse>(`${this.#base}/api/auth/register`, payload)
      .pipe(tap((res) => this.#storeTokens(res)));
  }

  /** Confirm the email address with the token from the verification link. */
  verifyEmail(token: string): Observable<ApiMessage> {
    return this.#http.get<ApiMessage>(`${this.#base}/api/auth/verify-email`, { params: { token } });
  }

  /** Send the logged-in user a new verification link (the API allows one a minute). */
  resendVerification(): Observable<ApiMessage> {
    return this.#http.post<ApiMessage>(`${this.#base}/api/auth/resend-verification`, null);
  }

  /** Update the logged-in user's name, phone or city (shown as contact on their posts). */
  updateProfile(payload: { full_name?: string; phone?: string; city?: string }): Observable<User> {
    return this.#http.put<User>(`${this.#base}/api/users/me`, payload).pipe(tap((u) => this.#user.set(u)));
  }

  /** Delete the account and all its data. The API asks for the password again. */
  deleteAccount(password: string): Observable<void> {
    return this.#http.delete<void>(`${this.#base}/api/users/me`, { body: { password } });
  }

  logout() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
    this.#user.set(null);
  }

  #storeTokens(res: TokenResponse) {
    localStorage.setItem(ACCESS_KEY, res.access_token);
    localStorage.setItem(REFRESH_KEY, res.refresh_token);
  }
}
