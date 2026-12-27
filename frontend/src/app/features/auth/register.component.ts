import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-shell">
      <aside class="auth-aside">
        <span class="kicker" style="color:#ff6240;">● NEW MEMBERSHIP</span>
        <h2>Build a <span class="serif-italic">verifiable</span> track record.</h2>
        <p>Freelancers get an instant public Passport URL. Clients get transactional contracts, paid trials, and zero noise.</p>
        <div class="aside-note mono">CLIENT · FREELANCER · ADMIN ROLES</div>
      </aside>

      <div class="auth-panel">
        <div class="auth-box">
          <span class="kicker">[ REGISTER ]</span>
          <h1>Create account.</h1>

          @if (error()) {
            <div class="error-banner" style="margin:1rem 0;">{{ error() }}</div>
          }

          <form [formGroup]="form" (ngSubmit)="submit()" class="auth-form">
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;">
              <div>
                <label>First Name</label>
                <input class="input" formControlName="firstName" />
              </div>
              <div>
                <label>Last Name</label>
                <input class="input" formControlName="lastName" />
              </div>
            </div>
            <div>
              <label>Email</label>
              <input class="input" type="email" formControlName="email" />
            </div>
            <div>
              <label>Password</label>
              <input class="input" type="password" formControlName="password" placeholder="Min 8 chars, A-Z, a-z, 0-9" />
            </div>
            <div>
              <label>Role</label>
              <select class="select" formControlName="role">
                <option value="FREELANCER">Freelancer</option>
                <option value="CLIENT">Client</option>
              </select>
            </div>
            <button class="btn btn-primary" type="submit" [disabled]="form.invalid || loading()">
              {{ loading() ? 'CREATING...' : 'CREATE ACCOUNT →' }}
            </button>
          </form>

          <p class="muted" style="margin:1.25rem 0 0; font-size:0.9rem;">
            Already registered? <a routerLink="/auth/login" style="color:var(--color-accent); font-weight:600;">Sign in →</a>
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
    .auth-box { width: 100%; max-width: 430px; }
    .auth-box h1 { margin: 0.35rem 0 1.5rem; font-size: 2.1rem; }
    .auth-form { display: grid; gap: 0.9rem; }
  `],
})
export class RegisterComponent {
  form;
  error = signal('');
  loading = signal(false);

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {
    this.form = this.fb.group({
      firstName: ['', [Validators.required]],
      lastName: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      role: ['FREELANCER', [Validators.required]],
    });
  }

  submit() {
    if (this.form.invalid) return;
    this.error.set('');
    this.loading.set(true);
    this.auth.register(this.form.getRawValue() as any).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.message || 'Registration failed');
      },
    });
  }
}
