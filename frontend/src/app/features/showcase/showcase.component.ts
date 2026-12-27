import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-showcase',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container page-header">
      <span class="kicker">[ ARCHIVE / SHIPPED WORK ]</span>
      <h1>Project Showcase</h1>
      <p class="muted" style="margin:0;">Completed builds with real repositories, tech stacks, and live demos.</p>

      @if (items().length === 0) {
        <div class="empty-state" style="margin-top:1.5rem;">No showcase projects published yet.</div>
      } @else {
        <div class="show-grid">
          @for (item of items(); track item.id; let i = $index) {
            <article class="show-card">
              <div class="show-top mono">
                <span class="idx">BUILD {{ (i + 1).toString().padStart(2, '0') }}</span>
                <span class="badge">{{ item.likeCount || 0 }} LIKES</span>
              </div>
              <h3>{{ item.title }}</h3>
              <p class="muted">{{ item.description }}</p>
              <div class="stack" *ngIf="item.techStack?.length">
                @for (t of item.techStack; track t) {
                  <span class="mono tag">{{ t }}</span>
                }
              </div>
              <div class="links mono">
                <a *ngIf="item.githubUrl" [href]="item.githubUrl" target="_blank" rel="noopener">REPO ↗</a>
                <a *ngIf="item.liveDemoUrl" [href]="item.liveDemoUrl" target="_blank" rel="noopener" style="color:var(--color-accent);">LIVE DEMO ↗</a>
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .show-grid {
      margin-top: 1.5rem;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
      border-top: 1px solid var(--color-border-strong);
      border-left: 1px solid var(--color-border-strong);
    }
    .show-card {
      padding: 1.5rem;
      background: var(--color-surface);
      border-right: 1px solid var(--color-border-strong);
      border-bottom: 1px solid var(--color-border-strong);
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
    }
    .show-top { display: flex; justify-content: space-between; align-items: center; }
    .idx { font-size: 0.72rem; font-weight: 600; color: var(--color-accent); }
    .show-card h3 { margin: 0.2rem 0 0; font-size: 1.25rem; }
    .show-card p { margin: 0; font-size: 0.9rem; flex: 1; }
    .stack { display: flex; flex-wrap: wrap; gap: 0.35rem; margin-top: 0.25rem; }
    .tag { font-size: 0.68rem; border: 1px solid var(--color-border); padding: 0.18rem 0.5rem; background: var(--color-bg-alt); }
    .links { display: flex; gap: 1rem; margin-top: 0.6rem; padding-top: 0.75rem; border-top: 1px solid var(--color-border); font-size: 0.74rem; font-weight: 600; }
  `],
})
export class ShowcaseComponent implements OnInit {
  items = signal<any[]>([]);
  constructor(private api: ApiService) {}
  ngOnInit() {
    this.api.getShowcase().subscribe({ next: (res) => this.items.set(res.data) });
  }
}
