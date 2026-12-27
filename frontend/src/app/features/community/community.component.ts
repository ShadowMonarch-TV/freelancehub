import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-community',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container page-header">
      <span class="kicker">[ COMMUNITY / DISCOURSE ]</span>
      <h1>Community</h1>
      <p class="muted" style="margin:0;">Practical engineering notes, peer critiques, and honest freelance lessons.</p>

      @if (posts().length === 0) {
        <div class="empty-state" style="margin-top:1.5rem;">No community discussions yet.</div>
      } @else {
        <div class="feed">
          @for (post of posts(); track post.id; let i = $index) {
            <article class="post-row">
              <div class="mono idx">{{ (i + 1).toString().padStart(2, '0') }}</div>
              <div>
                <span class="badge badge-blue">{{ post.category?.name || 'General' }}</span>
                @if (post.isPinned) {
                  <span class="badge badge-gold" style="margin-left:0.4rem;">PINNED</span>
                }
                <h3>{{ post.title }}</h3>
                <p class="muted">{{ post.content | slice:0:180 }}</p>
              </div>
              <div class="mono stats">
                <span>{{ post.likeCount || 0 }} LIKES</span>
                <span>{{ post._count?.comments || 0 }} REPLIES</span>
                <span class="muted">{{ post.author?.firstName }}</span>
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .feed {
      margin-top: 1.5rem;
      border-top: 1px solid var(--color-border-strong);
      border-left: 1px solid var(--color-border);
      border-right: 1px solid var(--color-border);
      background: var(--color-surface);
    }
    .post-row {
      display: grid;
      grid-template-columns: 44px 1fr auto;
      gap: 1.25rem;
      padding: 1.35rem 1.25rem;
      border-bottom: 1px solid var(--color-border);
      align-items: start;
    }
    @media (max-width: 720px) { .post-row { grid-template-columns: 1fr; gap: 0.6rem; } }
    .idx { font-size: 0.78rem; font-weight: 600; color: var(--color-accent); padding-top: 0.2rem; }
    .post-row h3 { margin: 0.45rem 0 0.25rem; font-size: 1.2rem; }
    .post-row p { margin: 0; font-size: 0.92rem; }
    .stats {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 0.25rem;
      font-size: 0.72rem;
      white-space: nowrap;
    }
    @media (max-width: 720px) { .stats { flex-direction: row; gap: 1rem; align-items: center; } }
  `],
})
export class CommunityComponent implements OnInit {
  posts = signal<any[]>([]);
  constructor(private api: ApiService) {}
  ngOnInit() {
    this.api.getCommunityPosts().subscribe({ next: (res) => this.posts.set(res.data) });
  }
}
