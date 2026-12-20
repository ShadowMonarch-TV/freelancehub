import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, AuthPayload, User } from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly TOKEN_KEY = 'fh_access_token';
  private readonly USER_KEY = 'fh_user';

  currentUser = signal<User | null>(this.loadStoredUser());

  constructor(private http: HttpClient) {}

  private loadStoredUser(): User | null {
    try {
      const raw = localStorage.getItem(this.USER_KEY);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  isAuthenticated(): boolean {
    return !!this.getToken() && !!this.currentUser();
  }

  register(payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    role: 'CLIENT' | 'FREELANCER';
  }) {
    return this.http
      .post<ApiResponse<AuthPayload>>(`${environment.apiUrl}/auth/register`, payload, { withCredentials: true })
      .pipe(tap((res) => this.persistSession(res.data)));
  }

  login(payload: { email: string; password: string }) {
    return this.http
      .post<ApiResponse<AuthPayload>>(`${environment.apiUrl}/auth/login`, payload, { withCredentials: true })
      .pipe(tap((res) => this.persistSession(res.data)));
  }

  logout() {
    this.http.post(`${environment.apiUrl}/auth/logout`, {}, { withCredentials: true }).subscribe({ error: () => {} });
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.currentUser.set(null);
  }

  private persistSession(data: AuthPayload) {
    localStorage.setItem(this.TOKEN_KEY, data.accessToken);
    localStorage.setItem(this.USER_KEY, JSON.stringify(data.user));
    this.currentUser.set(data.user);
  }
}
