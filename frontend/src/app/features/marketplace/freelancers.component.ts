import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { FreelancerSummary } from '../../models/api.models';

@Component({
  selector: 'app-freelancers',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container page-header">
      <h1>Browse Freelancers</h1>
      <p class="muted">Ranked strictly by transparent, rule-based reputation score.</p>

      <div class="card" style="display:flex; gap:0.75rem; margin-top:1rem;">
        <input class="input" [(ngModel)]="search" placeholder="Search by name, headline, or bio..." (keyup.enter)="load()" />
        <button class="btn btn-primary" (click)="load()">Search</button>
      </div>

      @if (loading()) {
        <div class="empty-state" style="margin-top: 1.25rem;">Loading freelancers...</div>
      } @else if (freelancers().length === 0) {
        <div class="empty-state" style="margin-top: 1.25rem;">
          No freelancers registered yet. Sign up as a freelancer to create your public passport!
        </div>
      } @else {
        <div class="grid grid-3" style="margin-top: 1.25rem;">
          @for (f of freelancers(); track f.id) {
            <article class="card">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <h3 style="margin:0;">{{ f.user.firstName }} {{ f.user.lastName }}</h3>
                <span class="badge badge-gold">Score {{ f.reputationScore || 0 }}</span>
              </div>
              <p class="muted" style="margin:0.35rem 0 0.75rem;">{{ f.headline || 'FreelanceHub Member' }}</p>
              <div style="font-size:0.86rem;">
                Rate: <strong>{{ f.hourlyRate ? '₹' + f.hourlyRate + '/hr' : 'Negotiable' }}</strong>
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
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
