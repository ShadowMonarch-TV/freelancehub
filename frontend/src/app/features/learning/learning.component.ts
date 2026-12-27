import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-learning',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container page-header">
      <span class="kicker">[ ACADEMY / CURRICULUM ]</span>
      <h1>Learning Hub</h1>
      <p class="muted" style="margin:0;">Structured courses, modules, and verifiable completion certificates.</p>

      @if (courses().length === 0) {
        <div class="empty-state" style="margin-top:1.5rem;">No courses published yet.</div>
      } @else {
        <div class="course-grid">
          @for (c of courses(); track c.id; let i = $index) {
            <article class="course-card">
              <div class="c-top">
                <span class="mono idx">COURSE {{ (i + 1).toString().padStart(2, '0') }}</span>
                <span class="badge badge-blue">{{ c.level }}</span>
              </div>
              <h3>{{ c.title }}</h3>
              <p class="muted">{{ c.description }}</p>
              <div class="c-foot mono muted">
                <span>{{ c.durationHours }} HRS</span>
                <span>{{ c._count?.modules || 0 }} MODULES</span>
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .course-grid {
      margin-top: 1.5rem;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      border-top: 1px solid var(--color-border-strong);
      border-left: 1px solid var(--color-border-strong);
    }
    .course-card {
      padding: 1.5rem;
      background: var(--color-surface);
      border-right: 1px solid var(--color-border-strong);
      border-bottom: 1px solid var(--color-border-strong);
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
    }
    .c-top { display: flex; justify-content: space-between; align-items: center; }
    .idx { font-size: 0.72rem; font-weight: 600; color: var(--color-accent); }
    .course-card h3 { margin: 0.25rem 0 0; font-size: 1.2rem; }
    .course-card p { margin: 0; font-size: 0.9rem; flex: 1; }
    .c-foot {
      margin-top: 0.65rem;
      padding-top: 0.75rem;
      border-top: 1px solid var(--color-border);
      display: flex;
      justify-content: space-between;
      font-size: 0.72rem;
    }
  `],
})
export class LearningComponent implements OnInit {
  courses = signal<any[]>([]);
  constructor(private api: ApiService) {}
  ngOnInit() {
    this.api.getCourses().subscribe({ next: (res) => this.courses.set(res.data) });
  }
}
