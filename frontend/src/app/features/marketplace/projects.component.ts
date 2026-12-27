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
      <span class="kicker">[ MARKETPLACE / OPEN LEDGER ]</span>
      <h1>Projects Ledger</h1>
      <p class="muted" style="margin:0;">Deterministic SQL filtering. Zero sponsored boosts, zero AI rankings.</p>

      <div class="filter-bar">
        <input class="input" [(ngModel)]="search" placeholder="Search by title or scope..." (keyup.enter)="load()" />
        <select class="select" [(ngModel)]="categoryId" (change)="load()">
          <option value="">All Disciplines</option>
          @for (c of categories(); track c.id) {
            <option [value]="c.id">{{ c.name }}</option>
          }
        </select>
        <button class="btn btn-primary" (click)="load()">Filter</button>
      </div>

      @if (loading()) {
        <div class="empty-state" style="margin-top:1.5rem;">Loading open projects...</div>
      } @else if (projects().length === 0) {
        <div class="empty-state" style="margin-top:1.5rem;">
          No open projects match your filter. Clients can publish from their Workspace.
        </div>
      } @else {
        <div class="ledger-table">
          @for (p of projects(); track p.id; let i = $index) {
            <a [routerLink]="['/projects', p.id]" class="row">
              <div class="mono idx">{{ (i + 1).toString().padStart(2, '0') }}</div>
              <div class="info">
                <div class="badges">
                  <span class="badge">{{ p.category?.name || 'General' }}</span>
                  <span class="badge badge-blue">{{ p.status }}</span>
                </div>
                <h3>{{ p.title }}</h3>
                <p class="muted">{{ p.description | slice:0:150 }}...</p>
              </div>
              <div class="budget mono">
                <strong>{{ p.currency }} {{ p.budgetMin }} – {{ p.budgetMax }}</strong>
                <span class="muted">{{ p._count?.proposals || 0 }} bids</span>
                <span class="open-cta">INSPECT →</span>
              </div>
            </a>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .filter-bar {
      display: grid;
      grid-template-columns: 2fr 1fr auto;
      gap: 0.65rem;
      margin-top: 1.5rem;
      padding: 1rem;
      background: var(--color-surface);
      border: 1px solid var(--color-border-strong);
    }
    @media (max-width: 720px) {
      .filter-bar { grid-template-columns: 1fr; }
    }
    .ledger-table {
      margin-top: 1.5rem;
      border-top: 1px solid var(--color-border-strong);
      border-left: 1px solid var(--color-border);
      border-right: 1px solid var(--color-border);
      background: var(--color-surface);
    }
    .row {
      display: grid;
      grid-template-columns: 44px 1fr auto;
      gap: 1.25rem;
      align-items: start;
      padding: 1.35rem 1.25rem;
      border-bottom: 1px solid var(--color-border);
      transition: background 0.14s ease;
    }
    @media (max-width: 700px) {
      .row { grid-template-columns: 1fr; gap: 0.6rem; }
    }
    .row:hover {
      background: var(--color-bg-alt);
    }
    .idx {
      font-size: 0.78rem;
      font-weight: 600;
      color: var(--color-accent);
      padding-top: 0.25rem;
    }
    .badges { display: flex; gap: 0.4rem; flex-wrap: wrap; }
    .info h3 { margin: 0.5rem 0 0.25rem; font-size: 1.15rem; }
    .info p { margin: 0; font-size: 0.9rem; }
    .budget {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 0.25rem;
      white-space: nowrap;
      font-size: 0.84rem;
    }
    @media (max-width: 700px) {
      .budget { align-items: flex-start; }
    }
    .open-cta {
      font-size: 0.7rem;
      font-weight: 600;
      letter-spacing: 0.06em;
      color: var(--color-accent);
      margin-top: 0.35rem;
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
