import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-bounty-board',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="container page-header">
      <h1>Bounty Board</h1>
      <p class="muted">Complete focused paid micro-tasks and climb the bounty leaderboard.</p>

      @if (notice()) {
        <div class="badge" style="margin-top:0.75rem; padding:0.5rem 0.9rem;">{{ notice() }}</div>
      }
      @if (error()) {
        <div class="error-banner" style="margin-top:0.75rem;">{{ error() }}</div>
      }

      @if (auth.currentUser()?.role === 'CLIENT') {
        <div class="card" style="margin-top:1rem;">
          <h3 style="margin:0 0 0.75rem;">Publish a Paid Bounty</h3>
          <form [formGroup]="form" (ngSubmit)="publish()" style="display:grid; gap:0.75rem;">
            <input class="input" formControlName="title" placeholder="Bounty title (min 5 chars)" />
            <textarea class="textarea" rows="3" formControlName="description" placeholder="Task description & acceptance criteria (min 20 chars)..."></textarea>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;">
              <input class="input" type="number" formControlName="rewardAmount" placeholder="Reward (INR)" />
              <input class="input" type="date" formControlName="deadline" />
            </div>
            <button class="btn btn-teal" type="submit">Publish Bounty</button>
          </form>
        </div>
      }

      @if (bounties().length === 0) {
        <div class="empty-state" style="margin-top:1.25rem;">No open bounties yet. Clients can publish paid bounties anytime.</div>
      } @else {
        <div class="grid grid-2" style="margin-top:1.25rem;">
          @for (b of bounties(); track b.id) {
            <div class="card">
              <div style="display:flex; justify-content:space-between; gap:0.5rem;">
                <span class="badge">{{ b.status }}</span>
                <strong>{{ b.currency }} {{ b.rewardAmount }}</strong>
              </div>
              <h3 style="margin:0.5rem 0 0.25rem;">{{ b.title }}</h3>
              <p class="muted">{{ b.description }}</p>
              <small class="muted">Deadline: {{ b.deadline | date:'mediumDate' }}</small>
              @if (auth.currentUser()?.role === 'FREELANCER' && b.status === 'OPEN') {
                <div style="margin-top:0.75rem;">
                  <button class="btn btn-primary" style="padding:0.45rem 0.9rem; font-size:0.85rem;" (click)="apply(b.id)">
                    Apply for Bounty
                  </button>
                </div>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class BountyBoardComponent implements OnInit {
  bounties = signal<any[]>([]);
  notice = signal('');
  error = signal('');
  form;

  constructor(private api: ApiService, public auth: AuthService, private fb: FormBuilder) {
    this.form = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(5)]],
      description: ['', [Validators.required, Validators.minLength(20)]],
      rewardAmount: [2500, [Validators.required, Validators.min(1)]],
      deadline: ['', [Validators.required]],
    });
  }

  ngOnInit() {
    this.load();
  }

  load() {
    this.api.getBounties().subscribe({ next: (res) => this.bounties.set(res.data) });
  }

  publish() {
    this.error.set('');
    this.notice.set('');
    if (this.form.invalid) {
      this.error.set('Please complete all bounty fields (title ≥ 5 chars, description ≥ 20 chars, deadline).');
      return;
    }
    const v = this.form.getRawValue();
    this.api
      .createBounty({
        title: v.title!.trim(),
        description: v.description!.trim(),
        rewardAmount: Number(v.rewardAmount),
        deadline: new Date(v.deadline!).toISOString(),
      })
      .subscribe({
        next: () => {
          this.notice.set('Bounty published!');
          this.form.reset({ rewardAmount: 2500 });
          this.load();
        },
        error: (err) => this.error.set(err?.error?.message || 'Could not publish bounty.'),
      });
  }

  apply(bountyId: string) {
    this.error.set('');
    this.notice.set('');
    this.api.applyBounty(bountyId, 'Ready to deliver this bounty cleanly and on time.').subscribe({
      next: () => this.notice.set('Application submitted for bounty!'),
      error: (err) => this.error.set(err?.error?.message || 'Could not apply to bounty.'),
    });
  }
}
