import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { FreelancerSummary } from '../../models/api.models';

@Component({
  selector: 'app-freelancers',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="container page-header">
      <span class="kicker">[ DIRECTORY / VERIFIED TALENT ]</span>
      <h1>Freelancer Directory</h1>
      <p class="muted" style="margin:0;">Sorted strictly by transparent, auditable rule-based reputation score.</p>

      <div class="filter-bar">
        <input class="input" [(ngModel)]="search" placeholder="Search by name, headline, or bio..." (keyup.enter)="load()" />
        <button class="btn btn-primary" (click)="load()">Search Directory</button>
      </div>

      @if (loading()) {
        <div class="empty-state" style="margin-top:1.5rem;">Loading directory...</div>
      } @else if (freelancers().length === 0) {
        <div class="empty-state" style="margin-top:1.5rem;">No freelancers match your search yet.</div>
      } @else {
        <div class="roster-grid">
          @for (f of freelancers(); track f.id; let i = $index) {
            <article class="roster-card">
              <div class="roster-top">
                <span class="mono idx">#{{ (i + 1).toString().padStart(2, '0') }}</span>
                <span class="badge badge-gold">SCORE {{ f.reputationScore || 0 }}</span>
              </div>
              <h3>{{ f.user.firstName }} {{ f.user.lastName }}</h3>
              <p class="muted">{{ f.headline || 'Independent Specialist' }}</p>
              <div class="roster-foot mono">
                <strong>{{ f.hourlyRate ? '₹' + f.hourlyRate + '/HR' : 'OPEN RATE' }}</strong>
                @if (f.passport?.slug) {
                  <a [routerLink]="['/passport', f.passport!.slug]" class="passport-link">PASSPORT →</a>
                }
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .filter-bar {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 0.65rem;
      margin-top: 1.5rem;
      padding: 1rem;
      background: var(--color-surface);
      border: 1px solid var(--color-border-strong);
    }
    @media (max-width: 640px) { .filter-bar { grid-template-columns: 1fr; } }
    .roster-grid {
      margin-top: 1.5rem;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
      border-top: 1px solid var(--color-border-strong);
      border-left: 1px solid var(--color-border-strong);
    }
    .roster-card {
      padding: 1.5rem;
      background: var(--color-surface);
      border-right: 1px solid var(--color-border-strong);
      border-bottom: 1px solid var(--color-border-strong);
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }
    .roster-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .idx { font-size: 0.78rem; color: var(--color-accent); font-weight: 600; }
    .roster-card h3 { margin: 0.25rem 0 0; font-size: 1.2rem; }
    .roster-card p { margin: 0; font-size: 0.9rem; flex: 1; }
    .roster-foot {
      margin-top: 0.9rem;
      padding-top: 0.75rem;
      border-top: 1px solid var(--color-border);
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.78rem;
    }
    .passport-link {
      color: var(--color-accent);
      font-weight: 600;
    }
  `],
})
export class MarketplaceFreelancersComponent implements OnInit {
  freelancers = signal<FreelancerSummary[]>([]);
  loading = signal(true);
  search = '';

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.api.getFreelancers({ search: this.search }).subscribe({
      next: (res) => {
        this.freelancers.set(res.data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
