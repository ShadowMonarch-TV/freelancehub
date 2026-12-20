import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-showcase',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container page-header">
      <h1>Public Project Showcase</h1>
      <p class="muted">Completed projects with screenshots, tech stack, GitHub repos, and live demos.</p>
      @if (items().length === 0) {
        <div class="empty-state" style="margin-top:1.25rem;">No showcase projects published yet.</div>
      } @else {
        <div class="grid grid-3" style="margin-top:1.25rem;">
          @for (item of items(); track item.id) {
            <article class="card">
              <h3>{{ item.title }}</h3>
              <p class="muted">{{ item.description | slice:0:130 }}...</p>
              <span class="badge">{{ item.likeCount || 0 }} likes</span>
            </article>
          }
        </div>
      }
    </div>
  `,
})
export class ShowcaseComponent implements OnInit {
  items = signal<any[]>([]);
  constructor(private api: ApiService) {}
  ngOnInit() {
    this.api.getShowcase().subscribe({ next: (res) => this.items.set(res.data) });
  }
}
