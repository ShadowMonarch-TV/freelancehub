import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-learning',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container page-header">
      <h1>Learning Hub</h1>
      <p class="muted">Structured courses, modules, progress tracking, and verifiable certificates.</p>
      @if (courses().length === 0) {
        <div class="empty-state" style="margin-top:1.25rem;">No courses published yet. Admins can create courses from the dashboard.</div>
      } @else {
        <div class="grid grid-3" style="margin-top:1.25rem;">
          @for (c of courses(); track c.id) {
            <article class="card">
              <span class="badge badge-blue">{{ c.level }}</span>
              <h3>{{ c.title }}</h3>
              <p class="muted">{{ c.description | slice:0:120 }}...</p>
              <span class="muted" style="font-size:0.85rem;">{{ c.durationHours }} hrs · {{ c._count?.modules || 0 }} modules</span>
            </article>
          }
        </div>
      }
    </div>
  `,
})
export class LearningComponent implements OnInit {
  courses = signal<any[]>([]);
  constructor(private api: ApiService) {}
  ngOnInit() {
    this.api.getCourses().subscribe({ next: (res) => this.courses.set(res.data) });
  }
}
