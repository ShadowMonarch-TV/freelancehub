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
    <div class="container" style="max-width:480px; padding:3rem 1.25rem;">
      <div class="card">
        <h1 style="margin:0 0 0.25rem;">Create Account</h1>
        <p class="muted" style="margin:0 0 1.25rem;">Join as a Client or Freelancer.</p>

        @if (error()) {
          <div class="error-banner" style="margin-bottom:1rem;">{{ error() }}</div>
        }

        <form [formGroup]="form" (ngSubmit)="submit()" style="display:grid; gap:0.85rem;">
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
            <label>I want to join as</label>
            <select class="select" formControlName="role">
              <option value="FREELANCER">Freelancer</option>
              <option value="CLIENT">Client</option>
            </select>
          </div>
          <button class="btn btn-teal" type="submit" [disabled]="form.invalid || loading()">
            {{ loading() ? 'Creating account...' : 'Create Account' }}
          </button>
        </form>

        <p class="muted" style="margin:1rem 0 0; font-size:0.9rem;">
          Already have an account? <a routerLink="/auth/login" style="color:var(--color-accent); font-weight:600;">Sign in</a>
        </p>
      </div>
    </div>
  `,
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
