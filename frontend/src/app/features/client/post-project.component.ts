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

        <form [formGroup]="form" (ngSubmit)="submit()" style="display:grid; gap:0.9rem;">
          <div>
            <label>Project Title</label>
            <input class="input" formControlName="title" placeholder="e.g. Build responsive Angular dashboard" />
          </div>
          <div>
            <label>Category</label>
            <select class="select" formControlName="categoryId">
              <option value="">Select category</option>
              @for (c of categories(); track c.id) {
                <option [value]="c.id">{{ c.name }}</option>
              }
            </select>
          </div>
          <div>
            <label>Description</label>
            <textarea class="textarea" rows="5" formControlName="description" placeholder="Outline deliverables, scope, and expectations (min 20 chars)..."></textarea>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;">
            <div>
              <label>Budget Min (INR)</label>
              <input class="input" type="number" formControlName="budgetMin" />
            </div>
            <div>
              <label>Budget Max (INR)</label>
              <input class="input" type="number" formControlName="budgetMax" />
            </div>
          </div>
          <button class="btn btn-teal" type="submit" [disabled]="form.invalid || loading()">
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
    this.api.getCategories().subscribe({ next: (res) => this.categories.set(res.data) });
  }

  submit() {
    if (this.form.invalid) return;
    this.error.set('');
    this.success.set('');
    this.loading.set(true);
    const val = this.form.getRawValue();
    this.api
      .createProject({
        title: val.title!,
        categoryId: val.categoryId!,
        description: val.description!,
        budgetMin: Number(val.budgetMin),
        budgetMax: Number(val.budgetMax),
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
          this.error.set(err?.error?.message || 'Only client accounts can publish projects.');
        },
      });
  }
}
