import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { API_URL } from '../core/api.config';
import {
  AuthResponse,
  LoginRequest,
  SignupRequest,
  UserSession
} from '../models/auth.model';

const KEY = 'medora_user';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private http = inject(HttpClient);
  private router = inject(Router);

  readonly user = signal<UserSession | null>(this.read());

  readonly isLoggedIn = computed(() => !!this.user());

  readonly userId = computed(() => this.user()?.id ?? 0);

  signup(body: SignupRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(
      `${API_URL}/api/signup`,
      body
    );
  }

  login(body: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(
      `${API_URL}/api/login`,
      body
    ).pipe(
      tap((r) => {

        const data = r.data;

        const session: UserSession = {
          id: data.id,
          name: data.name,
          email: data.email,
          token: r.token ?? r.accessToken
        };

        localStorage.setItem(
          KEY,
          JSON.stringify(session)
        );

        this.user.set(session);
      })
    );
  }

  logout() {
    localStorage.removeItem(KEY);
    this.user.set(null);
    this.router.navigate(['/login']);
  }

  private read(): UserSession | null {
    try {
      return JSON.parse(
        localStorage.getItem(KEY) ?? 'null'
      );
    } catch {
      return null;
    }
  }
}