import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { Category, ProjectSummary } from '../../models/api.models';

@Component({
  selector: 'app-projects',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="container page-header">
      <h1>Browse Projects</h1>
      <p class="muted">Discover open projects filtered with deterministic SQL queries.</p>

      <div class="filters card">
        <input class="input" [(ngModel)]="search" placeholder="Search projects..." (keyup.enter)="load()" />
        <select class="select" [(ngModel)]="categoryId" (change)="load()">
          <option value="">All Categories</option>
          @for (c of categories(); track c.id) {
            <option [value]="c.id">{{ c.name }}</option>
          }
        </select>
        <button class="btn btn-primary" (click)="load()">Apply Filters</button>
      </div>

      @if (loading()) {
        <div class="empty-state" style="margin-top: 1.25rem;">Loading projects...</div>
      } @else if (projects().length === 0) {
        <div class="empty-state" style="margin-top: 1.25rem;">
          No open projects found yet. Clients can publish projects from their dashboard.
        </div>
      } @else {
        <div class="grid grid-2" style="margin-top: 1.25rem;">
          @for (p of projects(); track p.id) {
            <article class="card">
              <div style="display:flex; justify-content:space-between; gap:0.5rem;">
                <span class="badge">{{ p.category?.name || 'General' }}</span>
                <span class="badge badge-blue">{{ p.status }}</span>
              </div>
              <h3 style="margin:0.65rem 0 0.35rem;">{{ p.title }}</h3>
              <p class="muted" style="margin:0 0 0.85rem;">{{ p.description | slice:0:140 }}...</p>
              <div style="display:flex; justify-content:space-between; font-size:0.88rem;">
                <strong>{{ p.currency }} {{ p.budgetMin }} – {{ p.budgetMax }}</strong>
                <a [routerLink]="['/projects', p.id]" style="color:var(--color-accent); font-weight:600;">View & Apply →</a>
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .filters {
      display: grid;
      grid-template-columns: 2fr 1fr auto;
      gap: 0.75rem;
      margin-top: 1rem;
    }
    @media (max-width: 720px) {
      .filters { grid-template-columns: 1fr; }
    }
  `],
})
export class MarketplaceProjectsComponent implements OnInit {
  categories = signal<Category[]>([]);
  projects = signal<ProjectSummary[]>([]);
  loading = signal(true);
  search = '';
  categoryId = '';

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.api.getCategories().subscribe({ next: (res) => this.categories.set(res.data) });
    this.load();
  }

  load() {
    this.loading.set(true);
    this.api.getProjects({ search: this.search, categoryId: this.categoryId }).subscribe({
      next: (res) => {
        this.projects.set(res.data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
