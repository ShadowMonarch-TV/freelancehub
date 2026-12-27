import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { Category, ProjectSummary, Skill } from '../../models/api.models';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <!-- ASYMMETRIC EDITORIAL HERO -->
    <section class="hero">
      <div class="container hero-grid">
        <div class="hero-copy">
          <div class="kicker">
            <span class="kicker-dot"></span>
            INDEPENDENT WORK LEDGER · ZERO AI
          </div>
          <h1>
            Where real skills become <span class="serif-italic">paid</span> work.
          </h1>
          <p class="hero-sub">
            A direct marketplace built for craftspeople and pragmatic teams. No opaque matching
            algorithms, no generated bids—just transparent SQL filtering, paid trials, manual
            judging, and verifiable proof of work.
          </p>
          <div class="hero-actions">
            <a routerLink="/projects" class="btn btn-primary">Explore Open Ledger →</a>
            <a routerLink="/freelancers" class="btn btn-navy">Find Verified Talent</a>
            <a routerLink="/auth/register" class="btn btn-outline">Open Free Account</a>
          </div>
          <div class="hero-stats mono">
            <div>
              <strong>{{ apiStatus()?.database === 'connected' ? 'ONLINE' : 'SYNCING' }}</strong>
              <span>API STATUS</span>
            </div>
            <div>
              <strong>{{ categories().length || '—' }}</strong>
              <span>CATEGORIES</span>
            </div>
            <div>
              <strong>{{ skills().length || '—' }}</strong>
              <span>SKILLS INDEXED</span>
            </div>
            <div>
              <strong>0%</strong>
              <span>AI GENERATED</span>
            </div>
          </div>
        </div>

        <!-- LIVE MARKETPLACE DISPATCH BOARD -->
        <aside class="ledger">
          <div class="ledger-head">
            <span class="mono">LIVE DISPATCH / PROJECTS</span>
            <span class="badge">{{ projects().length }} OPEN</span>
          </div>
          @for (p of projects(); track p.id; let i = $index) {
            <a [routerLink]="['/projects', p.id]" class="ledger-row">
              <div class="ledger-idx mono">0{{ i + 1 }}</div>
              <div class="ledger-main">
                <div class="ledger-title">{{ p.title }}</div>
                <div class="ledger-meta mono">
                  {{ p.category?.name || 'General' }} · {{ p._count?.proposals || 0 }} bids
                </div>
              </div>
              <div class="ledger-rate mono">
                {{ p.currency }} {{ p.budgetMax }}
              </div>
            </a>
          } @empty {
            <div class="ledger-empty mono">Loading live dispatch from PostgreSQL...</div>
          }
          <a routerLink="/projects" class="ledger-foot mono">
            VIEW FULL PROJECT LEDGER →
          </a>
        </aside>
      </div>
    </section>

    <!-- NUMBERED CAPABILITY INDEX (HAIRLINE RULED) -->
    <section class="container section">
      <div class="section-head">
        <div>
          <span class="kicker">[ 01 / ARCHITECTURE ]</span>
          <h2>Six tools built differently.</h2>
        </div>
        <p class="muted" style="max-width:400px; margin:0;">
          Every differentiating workflow is wired straight to PostgreSQL—no black-box rankings or fake automation.
        </p>
      </div>

      <div class="index-grid">
        <a routerLink="/talent-arena" class="index-cell">
          <span class="idx mono">01</span>
          <h3>Talent Arena</h3>
          <p>Timed skill competitions judged by humans, with public rules and transparent leaderboards.</p>
          <span class="cell-link mono">ENTER ARENA →</span>
        </a>
        <a routerLink="/trial-tasks" class="index-cell">
          <span class="idx mono">02</span>
          <h3>Try Before Hire</h3>
          <p>Commission a small, paid trial task to test real collaboration before signing a contract.</p>
          <span class="cell-link mono">START TRIAL →</span>
        </a>
        <a routerLink="/freelancers" class="index-cell">
          <span class="idx mono">03</span>
          <h3>Freelancer Passport</h3>
          <p>One shareable URL and QR payload uniting verified contracts, reviews, skills, and badges.</p>
          <span class="cell-link mono">BROWSE PASSPORTS →</span>
        </a>
        <a routerLink="/bounties" class="index-cell">
          <span class="idx mono">04</span>
          <h3>Bounty Board</h3>
          <p>Focused, fixed-reward micro-tasks built for fast turnarounds and steady proof of delivery.</p>
          <span class="cell-link mono">CLAIM BOUNTY →</span>
        </a>
        <a routerLink="/rescue" class="index-cell">
          <span class="idx mono">05</span>
          <h3>Project Rescue</h3>
          <p>Transfer an abandoned build to a replacement specialist while preserving completed milestones.</p>
          <span class="cell-link mono">RESCUE BUILD →</span>
        </a>
        <a routerLink="/skill-exchange" class="index-cell">
          <span class="idx mono">06</span>
          <h3>Skill Exchange</h3>
          <p>Swap expertise directly—design for backend, QA for DevOps—with zero cash outlay.</p>
          <span class="cell-link mono">SWAP SKILLS →</span>
        </a>
      </div>
    </section>

    <!-- CATEGORIES STRIP -->
    <section class="container section">
      <div class="section-head">
        <div>
          <span class="kicker">[ 02 / DISCIPLINES ]</span>
          <h2>Browse by craft.</h2>
        </div>
        <a routerLink="/projects" class="btn btn-outline">All Projects →</a>
      </div>

      <div class="cat-list">
        @for (cat of categories(); track cat.id; let i = $index) {
          <a routerLink="/projects" class="cat-row">
            <span class="mono muted">{{ (i + 1).toString().padStart(2, '0') }}</span>
            <span class="cat-name">{{ cat.name }}</span>
            <span class="mono cat-arrow">OPEN →</span>
          </a>
        } @empty {
          <div class="empty-state">Loading categories...</div>
        }
      </div>
    </section>

    <!-- SKILLS SPEC SHEET -->
    <section class="container section" *ngIf="skills().length > 0">
      <span class="kicker">[ 03 / SKILL INDEX ]</span>
      <div class="skill-wall">
        @for (skill of skills(); track skill.id) {
          <span class="skill-tag mono">{{ skill.name }}</span>
        }
      </div>
    </section>

    <!-- REPUTATION MANIFESTO BAND -->
    <section class="manifesto">
      <div class="container manifesto-inner">
        <span class="kicker" style="color:inherit; opacity:0.7;">TRANSPARENT SCORING FORMULA</span>
        <div class="formula mono">
          score = (rating × 20) + min(100, contracts × 5) + (onTime × 50) + (arena × 15) + (bounties × 8) − (disputes × 20)
        </div>
        <p style="margin:0; opacity:0.8; max-width:620px; font-size:0.95rem;">
          Every ranking on FreelanceHub can be audited line-by-line by both client and freelancer. No secret boosts, no paid visibility tricks.
        </p>
      </div>
    </section>
  `,
  styles: [`
    .hero {
      padding: 4rem 0 3.5rem;
      border-bottom: 1px solid var(--color-border-strong);
    }
    .hero-grid {
      display: grid;
      grid-template-columns: 1.2fr 0.95fr;
      gap: 3rem;
      align-items: start;
    }
    @media (max-width: 960px) {
      .hero-grid { grid-template-columns: 1fr; gap: 2rem; }
    }
    .hero h1 {
      font-size: clamp(2.6rem, 5.2vw, 4.4rem);
      font-weight: 700;
      letter-spacing: -0.04em;
      line-height: 1.02;
      margin: 1rem 0 1.25rem;
    }
    .hero h1 .serif-italic {
      color: var(--color-accent);
      font-size: 1.12em;
    }
    .hero-sub {
      font-size: 1.05rem;
      color: var(--color-muted);
      max-width: 560px;
      margin: 0;
    }
    .hero-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
      margin-top: 1.75rem;
    }
    .hero-stats {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 0.75rem;
      margin-top: 2.5rem;
      padding-top: 1.25rem;
      border-top: 1px solid var(--color-border);
    }
    @media (max-width: 560px) {
      .hero-stats { grid-template-columns: repeat(2, 1fr); }
    }
    .hero-stats strong {
      display: block;
      font-size: 1.2rem;
      color: var(--color-ink);
    }
    .hero-stats span {
      font-size: 0.66rem;
      color: var(--color-muted);
      letter-spacing: 0.08em;
    }

    /* Live Dispatch Ledger */
    .ledger {
      background: var(--color-surface);
      border: 1px solid var(--color-border-strong);
      box-shadow: var(--shadow-md);
    }
    .ledger-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.85rem 1.15rem;
      border-bottom: 1px solid var(--color-border-strong);
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.08em;
      background: var(--color-bg-alt);
    }
    .ledger-row {
      display: grid;
      grid-template-columns: 32px 1fr auto;
      gap: 0.75rem;
      align-items: center;
      padding: 0.95rem 1.15rem;
      border-bottom: 1px solid var(--color-border);
      transition: background 0.14s ease;
    }
    .ledger-row:hover {
      background: var(--color-bg-alt);
    }
    .ledger-idx {
      font-size: 0.72rem;
      color: var(--color-accent);
      font-weight: 600;
    }
    .ledger-title {
      font-weight: 600;
      font-size: 0.92rem;
      color: var(--color-ink);
    }
    .ledger-meta {
      font-size: 0.7rem;
      color: var(--color-muted);
      margin-top: 0.15rem;
    }
    .ledger-rate {
      font-size: 0.78rem;
      font-weight: 600;
      color: var(--color-secondary);
      white-space: nowrap;
    }
    .ledger-empty {
      padding: 2rem 1.15rem;
      font-size: 0.78rem;
      color: var(--color-muted);
      text-align: center;
    }
    .ledger-foot {
      display: block;
      text-align: center;
      padding: 0.8rem 1rem;
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.08em;
      color: var(--color-ink);
      background: var(--color-bg-alt);
    }
    .ledger-foot:hover {
      background: var(--color-ink);
      color: var(--color-bg);
    }

    /* Sections */
    .section {
      padding: 3.75rem 1.5rem 0;
    }
    .section-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      flex-wrap: wrap;
      gap: 1rem;
      margin-bottom: 1.75rem;
    }
    .section-head h2 {
      margin: 0.35rem 0 0;
      font-size: clamp(1.75rem, 3vw, 2.35rem);
    }

    /* Hairline-ruled numbered grid */
    .index-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      border-top: 1px solid var(--color-border-strong);
      border-left: 1px solid var(--color-border-strong);
    }
    @media (max-width: 900px) {
      .index-grid { grid-template-columns: repeat(2, 1fr); }
    }
    @media (max-width: 600px) {
      .index-grid { grid-template-columns: 1fr; }
    }
    .index-cell {
      padding: 1.75rem 1.5rem;
      background: var(--color-surface);
      border-right: 1px solid var(--color-border-strong);
      border-bottom: 1px solid var(--color-border-strong);
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
      transition: background 0.16s ease, color 0.16s ease;
    }
    .index-cell .idx {
      font-size: 0.72rem;
      color: var(--color-accent);
      font-weight: 600;
    }
    .index-cell h3 {
      margin: 0.15rem 0;
      font-size: 1.25rem;
    }
    .index-cell p {
      margin: 0;
      font-size: 0.9rem;
      color: var(--color-muted);
      flex: 1;
    }
    .cell-link {
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.08em;
      margin-top: 0.6rem;
    }
    .index-cell:hover {
      background: var(--color-ink);
      color: var(--color-bg);
    }
    .index-cell:hover h3,
    .index-cell:hover p {
      color: var(--color-bg);
    }
    .index-cell:hover .idx {
      color: var(--color-accent);
    }

    /* Category ledger list */
    .cat-list {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      border-top: 1px solid var(--color-border-strong);
    }
    @media (max-width: 680px) {
      .cat-list { grid-template-columns: 1fr; }
    }
    .cat-row {
      display: grid;
      grid-template-columns: 36px 1fr auto;
      align-items: center;
      padding: 1rem 0.75rem;
      border-bottom: 1px solid var(--color-border);
      transition: padding-left 0.14s ease, background 0.14s ease;
    }
    .cat-row:hover {
      padding-left: 1.2rem;
      background: var(--color-bg-alt);
    }
    .cat-name {
      font-family: var(--font-display);
      font-size: 1.08rem;
      font-weight: 600;
    }
    .cat-arrow {
      font-size: 0.7rem;
      color: var(--color-muted);
    }
    .cat-row:hover .cat-arrow {
      color: var(--color-accent);
    }

    /* Skills wall */
    .skill-wall {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
      margin-top: 1rem;
    }
    .skill-tag {
      border: 1px solid var(--color-border);
      background: var(--color-surface);
      padding: 0.35rem 0.7rem;
      font-size: 0.76rem;
    }

    /* Manifesto band */
    .manifesto {
      margin-top: 4rem;
      background: var(--color-ink);
      color: var(--color-bg);
      padding: 3rem 0;
    }
    .manifesto-inner {
      display: flex;
      flex-direction: column;
      gap: 0.9rem;
    }
    .formula {
      font-size: clamp(0.88rem, 1.8vw, 1.15rem);
      color: var(--color-accent);
      border-left: 3px solid var(--color-accent);
      padding-left: 1rem;
    }
  `],
})
export class HomeComponent implements OnInit {
  categories = signal<Category[]>([]);
  skills = signal<Skill[]>([]);
  projects = signal<ProjectSummary[]>([]);
  apiStatus = signal<{ status: string; database: string; aiFree: boolean } | null>(null);

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.api.getHealth().subscribe({ next: (res) => this.apiStatus.set(res.data), error: () => {} });
    this.api.getCategories().subscribe({ next: (res) => this.categories.set(res.data), error: () => {} });
    this.api.getSkills().subscribe({ next: (res) => this.skills.set(res.data), error: () => {} });
    this.api.getProjects({ limit: 4 }).subscribe({ next: (res) => this.projects.set(res.data), error: () => {} });
  }
}
