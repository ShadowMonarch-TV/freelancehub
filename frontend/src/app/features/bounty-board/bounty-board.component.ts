import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-bounty-board',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container page-header">
      <h1>Bounty Board</h1>
      <p class="muted">Complete focused paid micro-tasks and climb the bounty leaderboard.</p>
      @if (bounties().length === 0) {
        <div class="empty-state" style="margin-top:1.25rem;">No open bounties yet. Clients can publish paid bounties anytime.</div>
      } @else {
        <div class="grid grid-2" style="margin-top:1.25rem;">
          @for (b of bounties(); track b.id) {
            <div class="card">
              <span class="badge">{{ b.status }}</span>
              <h3>{{ b.title }}</h3>
              <p class="muted">{{ b.description }}</p>
              <strong>Reward: {{ b.currency }} {{ b.rewardAmount }}</strong>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class BountyBoardComponent implements OnInit {
  bounties = signal<any[]>([]);
  constructor(private api: ApiService) {}
  ngOnInit() {
    this.api.getBounties().subscribe({ next: (res) => this.bounties.set(res.data) });
  }
}
