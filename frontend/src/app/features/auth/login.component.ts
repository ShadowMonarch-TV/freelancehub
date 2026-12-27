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
    <div class="auth-shell">
      <aside class="auth-aside">
        <span class="kicker" style="color:#ff6240;">● MEMBER ACCESS</span>
        <h2>Back to <span class="serif-italic">real</span> work.</h2>
        <p>Sign in to manage projects, track milestones, submit proposals, or update your public Freelancer Passport.</p>
        <div class="aside-note mono">ZERO AI · DETERMINISTIC RULES · RENDER POSTGRESQL</div>
      </aside>

      <div class="auth-panel">
        <div class="auth-box">
          <span class="kicker">[ SIGN IN ]</span>
          <h1>Welcome back.</h1>

          @if (error()) {
            <div class="error-banner" style="margin:1rem 0;">{{ error() }}</div>
          }

          <form [formGroup]="form" (ngSubmit)="submit()" class="auth-form">
            <div>
              <label>Email Address</label>
              <input class="input" type="email" formControlName="email" placeholder="you@domain.com" />
            </div>
            <div>
              <label>Password</label>
              <input class="input" type="password" formControlName="password" placeholder="••••••••" />
            </div>
            <button class="btn btn-primary" type="submit" [disabled]="form.invalid || loading()">
              {{ loading() ? 'AUTHENTICATING...' : 'SIGN IN →' }}
            </button>
          </form>

          <p class="muted" style="margin:1.25rem 0 0; font-size:0.9rem;">
            Need an account? <a routerLink="/auth/register" style="color:var(--color-accent); font-weight:600;">Create one free →</a>
          </p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-shell {
      display: grid;
      grid-template-columns: 1fr 1.15fr;
      min-height: calc(100vh - 110px);
    }
    @media (max-width: 820px) { .auth-shell { grid-template-columns: 1fr; } }
    .auth-aside {
      background: var(--color-ink);
      color: var(--color-bg);
      padding: 4rem 3rem;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 1rem;
    }
    .auth-aside h2 { color: var(--color-bg); font-size: clamp(2rem, 3.6vw, 3rem); margin: 0; }
    .auth-aside h2 .serif-italic { color: var(--color-accent); }
    .auth-aside p { opacity: 0.78; max-width: 400px; margin: 0; }
    .aside-note { margin-top: 2rem; font-size: 0.68rem; letter-spacing: 0.09em; opacity: 0.55; }
    .auth-panel {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 3rem 1.5rem;
    }
    .auth-box { width: 100%; max-width: 400px; }
    .auth-box h1 { margin: 0.35rem 0 1.5rem; font-size: 2.1rem; }
    .auth-form { display: grid; gap: 1rem; }
  `],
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
