import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-talent-arena',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container page-header">
      <h1>Talent Arena</h1>
      <p class="muted">Skill competitions judged manually with transparent rule-based leaderboards.</p>
      @if (challenges().length === 0) {
        <div class="empty-state" style="margin-top:1.25rem;">No competitions active yet. Admins can create challenges in the Admin Dashboard.</div>
      } @else {
        <div class="grid grid-2" style="margin-top:1.25rem;">
          @for (c of challenges(); track c.id) {
            <div class="card">
              <span class="badge badge-gold">{{ c.status }}</span>
              <h3>{{ c.title }}</h3>
              <p class="muted">{{ c.description }}</p>
              <strong>Prize Pool: ₹{{ c.prizePool }}</strong>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class TalentArenaComponent implements OnInit {
  challenges = signal<any[]>([]);
  constructor(private api: ApiService) {}
  ngOnInit() {
    this.api.getChallenges().subscribe({ next: (res) => this.challenges.set(res.data) });
  }
}
