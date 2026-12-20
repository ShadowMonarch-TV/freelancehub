import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { Category, Skill } from '../../models/api.models';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="hero">
      <div class="container hero-inner">
        <span class="badge badge-gold">100% AI-Free Marketplace · Deterministic & Transparent</span>
        <h1>Where Skills Become <span>Opportunities</span></h1>
        <p class="hero-sub">
          Connect with skilled professionals, compete in Talent Arena, earn from paid bounties,
          and hire with confidence using Try Before Hire paid trials.
        </p>
        <div class="hero-actions">
          <a routerLink="/projects" class="btn btn-teal">Browse Projects</a>
          <a routerLink="/freelancers" class="btn btn-primary">Find Freelancers</a>
          <a routerLink="/auth/register" class="btn btn-outline hero-outline">Join Free</a>
        </div>
        <div class="status-pill" *ngIf="apiStatus()">
          ● API: {{ apiStatus()?.status }} · Database: {{ apiStatus()?.database }}
        </div>
      </div>
    </section>

    <section class="container section">
      <h2>Explore Categories</h2>
      <p class="muted">Live taxonomy loaded directly from Render PostgreSQL.</p>
      <div class="grid grid-4" style="margin-top: 1rem;">
        @for (cat of categories(); track cat.id) {
          <a routerLink="/projects" class="card cat-card">
            <div class="cat-title">{{ cat.name }}</div>
            <span class="muted">Browse open work →</span>
          </a>
        } @empty {
          <div class="empty-state">Loading categories from API...</div>
        }
      </div>
    </section>

    <section class="container section">
      <h2>What Makes FreelanceHub Different</h2>
      <div class="grid grid-3" style="margin-top: 1rem;">
        <div class="card">
          <span class="badge badge-gold">Talent Arena</span>
          <h3>Skill Competitions</h3>
          <p class="muted">Manual judging, rule-based leaderboards, and verified achievement badges.</p>
        </div>
        <div class="card">
          <span class="badge">Try Before Hire</span>
          <h3>Paid Trial Tasks</h3>
          <p class="muted">Test collaboration with small paid deliverables before committing to a contract.</p>
        </div>
        <div class="card">
          <span class="badge badge-blue">Freelancer Passport</span>
          <h3>Public Identity & QR</h3>
          <p class="muted">Verified contracts, reviews, certificates, and Talent Arena wins on one URL.</p>
        </div>
        <div class="card">
          <span class="badge">Bounty Board</span>
          <h3>Micro-Tasks, Real Pay</h3>
          <p class="muted">Fixed-reward tasks for quick wins and public bounty leaderboard ranking.</p>
        </div>
        <div class="card">
          <span class="badge badge-gold">Project Rescue</span>
          <h3>Save Abandoned Work</h3>
          <p class="muted">Preserve completed milestones and hand off documentation to a replacement pro.</p>
        </div>
        <div class="card">
          <span class="badge badge-blue">Skill Exchange</span>
          <h3>Non-Monetary Swaps</h3>
          <p class="muted">Trade design for backend, QA for DevOps — grow without direct cash outlay.</p>
        </div>
      </div>
    </section>

    <section class="container section" *ngIf="skills().length > 0">
      <h2>Popular Skills</h2>
      <div class="chips">
        @for (skill of skills(); track skill.id) {
          <span class="chip">{{ skill.name }}</span>
        }
      </div>
    </section>
  `,
  styles: [`
    .hero {
      background: linear-gradient(135deg, #101b33 0%, #1b2c4f 65%, #123e4d 100%);
      color: #fff;
      padding: 4.5rem 0 4rem;
    }
    .hero-inner { max-width: 780px; }
    .hero h1 { font-size: clamp(2.1rem, 4.5vw, 3.25rem); margin: 1rem 0 0.75rem; line-height: 1.12; }
    .hero h1 span { color: #16b8a6; }
    .hero-sub { font-size: 1.08rem; color: #cbd5e1; max-width: 640px; }
    .hero-actions { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 1.5rem; }
    .hero-outline { border-color: rgba(255,255,255,0.35); color: #fff; }
    .status-pill { margin-top: 1.25rem; font-size: 0.8rem; color: #5eead4; }
    .section { padding: 2.75rem 1.25rem; }
    .cat-card { transition: transform 0.15s ease, border-color 0.15s ease; }
    .cat-card:hover { transform: translateY(-2px); border-color: var(--color-accent); }
    .cat-title { font-weight: 700; margin-bottom: 0.25rem; }
    .chips { display: flex; flex-wrap: wrap; gap: 0.55rem; margin-top: 0.85rem; }
    .chip {
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      padding: 0.35rem 0.85rem;
      border-radius: 999px;
      font-size: 0.85rem;
      font-weight: 500;
    }
  `],
})
export class HomeComponent implements OnInit {
  categories = signal<Category[]>([]);
  skills = signal<Skill[]>([]);
  apiStatus = signal<{ status: string; database: string; aiFree: boolean } | null>(null);

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.api.getHealth().subscribe({ next: (res) => this.apiStatus.set(res.data), error: () => {} });
    this.api.getCategories().subscribe({ next: (res) => this.categories.set(res.data), error: () => {} });
    this.api.getSkills().subscribe({ next: (res) => this.skills.set(res.data), error: () => {} });
  }
}
