import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { Category } from '../../models/api.models';

@Component({
  selector: 'app-post-project',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="container" style="max-width:680px; padding:2.5rem 1.25rem;">
      <div class="card">
        <h1 style="margin:0 0 0.25rem;">Post a Project</h1>
        <p class="muted" style="margin:0 0 1.25rem;">Publish directly to Render PostgreSQL and start receiving proposals.</p>

        @if (error()) {
          <div class="error-banner" style="margin-bottom:1rem;">{{ error() }}</div>
        }
        @if (success()) {
          <div class="badge" style="margin-bottom:1rem; padding:0.5rem 0.9rem;">{{ success() }}</div>
        }

        <form [formGroup]="form" (ngSubmit)="submit()" style="display:grid; gap:0.95rem;">
          <div>
            <label>Project Title *</label>
            <input class="input" formControlName="title" placeholder="e.g. Build responsive Angular dashboard" />
            @if (form.get('title')?.touched && form.get('title')?.invalid) {
              <small style="color:#dc2626;">Title must be at least 5 characters.</small>
            }
          </div>

          <div>
            <label>Category *</label>
            <select class="select" formControlName="categoryId">
              <option value="">Select category</option>
              @for (c of categories(); track c.id) {
                <option [value]="c.id">{{ c.name }}</option>
              }
            </select>
            @if (form.get('categoryId')?.touched && form.get('categoryId')?.invalid) {
              <small style="color:#dc2626;">Please select a category.</small>
            }
          </div>

          <div>
            <label>Description * <span class="muted" style="font-size:0.8rem;">({{ form.get('description')?.value?.length || 0 }} / min 20 chars)</span></label>
            <textarea class="textarea" rows="5" formControlName="description" placeholder="Outline deliverables, scope, and expectations (min 20 chars)..."></textarea>
            @if (form.get('description')?.touched && form.get('description')?.invalid) {
              <small style="color:#dc2626;">Description must be at least 20 characters.</small>
            }
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;">
            <div>
              <label>Budget Min (INR) *</label>
              <input class="input" type="number" formControlName="budgetMin" />
            </div>
            <div>
              <label>Budget Max (INR) *</label>
              <input class="input" type="number" formControlName="budgetMax" />
            </div>
          </div>

          <button class="btn btn-teal" type="submit" [disabled]="loading()" [style.opacity]="loading() ? 0.65 : 1">
            {{ loading() ? 'Publishing...' : 'Publish Project' }}
          </button>
        </form>
      </div>
    </div>
  `,
})
export class PostProjectComponent implements OnInit {
  categories = signal<Category[]>([]);
  error = signal('');
  success = signal('');
  loading = signal(false);
  form;

  constructor(private fb: FormBuilder, private api: ApiService, private router: Router) {
    this.form = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(5)]],
      categoryId: ['', [Validators.required]],
      description: ['', [Validators.required, Validators.minLength(20)]],
      budgetMin: [5000, [Validators.required, Validators.min(1)]],
      budgetMax: [25000, [Validators.required, Validators.min(1)]],
    });
  }

  ngOnInit() {
    this.api.getCategories().subscribe({
      next: (res) => this.categories.set(res.data),
      error: () => this.error.set('Could not load categories from the API. Please refresh.'),
    });
  }

  submit() {
    this.form.markAllAsTouched();
    this.error.set('');
    this.success.set('');

    if (this.form.invalid) {
      this.error.set('Please complete all required fields (Title ≥ 5 chars, Category, Description ≥ 20 chars).');
      return;
    }

    const val = this.form.getRawValue();
    const budgetMin = Number(val.budgetMin);
    const budgetMax = Number(val.budgetMax);
    if (budgetMax < budgetMin) {
      this.error.set('Budget Max must be greater than or equal to Budget Min.');
      return;
    }

    this.loading.set(true);
    this.api
      .createProject({
        title: val.title!.trim(),
        categoryId: val.categoryId!,
        description: val.description!.trim(),
        budgetMin,
        budgetMax,
        currency: 'INR',
      })
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.success.set('Project published successfully!');
          setTimeout(() => this.router.navigate(['/projects']), 900);
        },
        error: (err) => {
          this.loading.set(false);
          const fieldErrors = Array.isArray(err?.error?.errors)
            ? err.error.errors.map((e: any) => `${e.field}: ${e.message}`).join(' · ')
            : '';
          if (err?.status === 401) {
            this.error.set('Your session expired. Please logout and sign in again.');
          } else {
            this.error.set(fieldErrors || err?.error?.message || 'Could not publish project. Ensure you are signed in as a Client.');
          }
        },
      });
  }
}
