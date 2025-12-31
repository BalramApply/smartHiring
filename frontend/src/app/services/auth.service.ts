import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { LoginResponse, User } from '../models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private apiUrl = environment.apiUrl;

  // Angular 21 Signals for state management
  private currentUserSignal = signal<User | null>(this.getUserFromStorage());
  
  // Public computed signals
  currentUser = this.currentUserSignal.asReadonly();
  isLoggedIn = computed(() => !!this.currentUserSignal());
  isAdmin = computed(() => this.currentUserSignal()?.role === 'admin');
  isCandidate = computed(() => this.currentUserSignal()?.role === 'candidate');

  private getUserFromStorage(): User | null {
    const storedUser = localStorage.getItem('currentUser');
    return storedUser ? JSON.parse(storedUser) : null;
  }

  login(email: string, password: string): Observable<LoginResponse> {
  return this.http.post<LoginResponse>(
    `${this.apiUrl}/auth/login`,
    { email, password },
    { headers: { 'Content-Type': 'application/json' } }
  ).pipe(
    tap(response => {
      localStorage.setItem('token', response.access_token);
    })
  );
}

  getCurrentUserInfo(): Observable<User> {
  return this.http.get<User>(`${this.apiUrl}/auth/me`).pipe(
    tap(user => {
      localStorage.setItem('currentUser', JSON.stringify(user));
      this.currentUserSignal.set(user); // 🔥 IMPORTANT
    })
  );
}


  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    this.currentUserSignal.set(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }
}