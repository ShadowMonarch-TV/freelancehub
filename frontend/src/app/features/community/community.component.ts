import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-community',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container page-header">
      <h1>Community</h1>
      <p class="muted">Discuss best practices, network with peers, and share knowledge.</p>
      @if (posts().length === 0) {
        <div class="empty-state" style="margin-top:1.25rem;">No community discussions yet. Start the first conversation!</div>
      } @else {
        <div class="grid grid-2" style="margin-top:1.25rem;">
          @for (post of posts(); track post.id) {
            <article class="card">
              <span class="badge badge-blue">{{ post.category?.name || 'General' }}</span>
              <h3>{{ post.title }}</h3>
              <p class="muted">{{ post.content | slice:0:150 }}...</p>
              <span class="muted" style="font-size:0.84rem;">
                By {{ post.author?.firstName }} · {{ post.likeCount || 0 }} likes · {{ post._count?.comments || 0 }} comments
              </span>
            </article>
          }
        </div>
      }
    </div>
  `,
})
export class CommunityComponent implements OnInit {
  posts = signal<any[]>([]);
  constructor(private api: ApiService) {}
  ngOnInit() {
    this.api.getCommunityPosts().subscribe({ next: (res) => this.posts.set(res.data) });
  }
}
