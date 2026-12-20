import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="container" style="max-width:440px; padding:3.5rem 1.25rem;">
      <div class="card">
        <h1 style="margin:0 0 0.25rem;">Sign In</h1>
        <p class="muted" style="margin:0 0 1.25rem;">Access your FreelanceHub workspace.</p>

        @if (error()) {
          <div class="error-banner" style="margin-bottom:1rem;">{{ error() }}</div>
        }

        <form [formGroup]="form" (ngSubmit)="submit()" style="display:grid; gap:0.85rem;">
          <div>
            <label>Email</label>
            <input class="input" type="email" formControlName="email" placeholder="you@example.com" />
          </div>
          <div>
            <label>Password</label>
            <input class="input" type="password" formControlName="password" placeholder="••••••••" />
          </div>
          <button class="btn btn-primary" type="submit" [disabled]="form.invalid || loading()">
            {{ loading() ? 'Signing in...' : 'Sign In' }}
          </button>
        </form>

        <p class="muted" style="margin:1rem 0 0; font-size:0.9rem;">
          New to FreelanceHub? <a routerLink="/auth/register" style="color:var(--color-accent); font-weight:600;">Create an account</a>
        </p>
      </div>
    </div>
  `,
})
export class LoginComponent {
  form;
  error = signal('');
  loading = signal(false);

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]],
    });
  }

  submit() {
    if (this.form.invalid) return;
    this.error.set('');
    this.loading.set(true);
    this.auth.login(this.form.getRawValue() as { email: string; password: string }).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.message || 'Invalid credentials');
      },
    });
  }
}
