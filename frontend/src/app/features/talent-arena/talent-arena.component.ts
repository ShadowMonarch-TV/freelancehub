import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-talent-arena',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container page-header">
      <span class="kicker">[ ARENA / SKILL COMPETITIONS ]</span>
      <h1>Talent Arena</h1>
      <p class="muted" style="margin:0;">Human-judged challenges with public rules and deterministic leaderboards.</p>

      @if (challenges().length === 0) {
        <div class="empty-state" style="margin-top:1.5rem;">No competitions active yet. Admins can publish challenges from the Workspace.</div>
      } @else {
        <div class="arena-grid">
          @for (c of challenges(); track c.id; let i = $index) {
            <article class="arena-card">
              <div class="arena-top">
                <span class="mono idx">CHALLENGE {{ (i + 1).toString().padStart(2, '0') }}</span>
                <span class="badge badge-gold">{{ c.status }}</span>
              </div>
              <h3>{{ c.title }}</h3>
              <p class="muted">{{ c.description }}</p>
              <div class="arena-rules mono" *ngIf="c.rules">{{ c.rules | slice:0:120 }}</div>
              <div class="arena-foot mono">
                <div>
                  <span class="muted" style="display:block; font-size:0.65rem;">PRIZE POOL</span>
                  <strong>₹{{ c.prizePool }}</strong>
                </div>
                <div style="text-align:right;">
                  <span class="muted" style="display:block; font-size:0.65rem;">SUBMISSIONS</span>
                  <strong>{{ c._count?.submissions || 0 }}</strong>
                </div>
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .arena-grid {
      margin-top: 1.5rem;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
      border-top: 1px solid var(--color-border-strong);
      border-left: 1px solid var(--color-border-strong);
    }
    .arena-card {
      background: var(--color-surface);
      padding: 1.65rem;
      border-right: 1px solid var(--color-border-strong);
      border-bottom: 1px solid var(--color-border-strong);
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
    }
    .arena-top { display: flex; justify-content: space-between; align-items: center; }
    .idx { font-size: 0.72rem; font-weight: 600; color: var(--color-accent); letter-spacing: 0.08em; }
    .arena-card h3 { margin: 0.25rem 0 0; font-size: 1.35rem; }
    .arena-card p { margin: 0; font-size: 0.92rem; flex: 1; }
    .arena-rules {
      font-size: 0.72rem;
      padding: 0.65rem 0.75rem;
      background: var(--color-bg-alt);
      border-left: 2px solid var(--color-accent);
      color: var(--color-muted);
    }
    .arena-foot {
      margin-top: 0.5rem;
      padding-top: 0.85rem;
      border-top: 1px solid var(--color-border);
      display: flex;
      justify-content: space-between;
      font-size: 0.95rem;
    }
  `],
})
export class TalentArenaComponent implements OnInit {
  challenges = signal<any[]>([]);
  constructor(private api: ApiService) {}
  ngOnInit() {
    this.api.getChallenges().subscribe({ next: (res) => this.challenges.set(res.data) });
  }
}
