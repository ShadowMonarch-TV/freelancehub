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
      <span class="kicker">[ BOUNTIES / MICRO-TASKS ]</span>
      <h1>Bounty Board</h1>
      <p class="muted" style="margin:0;">Fixed-reward deliverables built for quick wins and verifiable execution.</p>

      @if (notice()) {
        <div class="badge" style="margin-top:1rem; padding:0.5rem 0.9rem;">{{ notice() }}</div>
      }
      @if (error()) {
        <div class="error-banner" style="margin-top:1rem;">{{ error() }}</div>
      }

      @if (auth.currentUser()?.role === 'CLIENT') {
        <div class="card" style="margin-top:1.5rem; border-color:var(--color-border-strong);">
          <span class="kicker">[ PUBLISH NEW BOUNTY ]</span>
          <form [formGroup]="form" (ngSubmit)="publish()" style="display:grid; gap:0.8rem; margin-top:0.85rem;">
            <input class="input" formControlName="title" placeholder="Bounty title (min 5 chars)" />
            <textarea class="textarea" rows="3" formControlName="description" placeholder="Task description & acceptance criteria (min 20 chars)..."></textarea>
            <div style="display:grid; grid-template-columns:1fr 1fr auto; gap:0.75rem; align-items:end;">
              <div>
                <label>Reward (INR)</label>
                <input class="input" type="number" formControlName="rewardAmount" />
              </div>
              <div>
                <label>Deadline</label>
                <input class="input" type="date" formControlName="deadline" />
              </div>
              <button class="btn btn-primary" type="submit">Publish →</button>
            </div>
          </form>
        </div>
      }

      @if (bounties().length === 0) {
        <div class="empty-state" style="margin-top:1.5rem;">No open bounties yet. Clients can publish paid bounties anytime.</div>
      } @else {
        <div class="bounty-list">
          @for (b of bounties(); track b.id; let i = $index) {
            <div class="bounty-row">
              <div class="mono idx">B-{{ (i + 1).toString().padStart(2, '0') }}</div>
              <div class="b-main">
                <div style="display:flex; gap:0.5rem; align-items:center;">
                  <span class="badge">{{ b.status }}</span>
                  <span class="mono muted" style="font-size:0.7rem;">DUE {{ b.deadline | date:'mediumDate' }}</span>
                </div>
                <h3>{{ b.title }}</h3>
                <p class="muted">{{ b.description }}</p>
              </div>
              <div class="b-side">
                <strong class="mono reward">{{ b.currency }} {{ b.rewardAmount }}</strong>
                @if (auth.currentUser()?.role === 'FREELANCER' && b.status === 'OPEN') {
                  <button class="btn btn-navy" style="padding:0.45rem 0.9rem; font-size:0.72rem;" (click)="apply(b.id)">
                    Claim →
                  </button>
                }
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .bounty-list {
      margin-top: 1.5rem;
      border-top: 1px solid var(--color-border-strong);
      border-left: 1px solid var(--color-border);
      border-right: 1px solid var(--color-border);
      background: var(--color-surface);
    }
    .bounty-row {
      display: grid;
      grid-template-columns: 56px 1fr auto;
      gap: 1.25rem;
      padding: 1.35rem 1.25rem;
      border-bottom: 1px solid var(--color-border);
      align-items: start;
    }
    @media (max-width: 720px) { .bounty-row { grid-template-columns: 1fr; gap: 0.65rem; } }
    .idx { font-size: 0.78rem; font-weight: 600; color: var(--color-accent); padding-top: 0.2rem; }
    .b-main h3 { margin: 0.45rem 0 0.25rem; font-size: 1.15rem; }
    .b-main p { margin: 0; font-size: 0.9rem; }
    .b-side { display: flex; flex-direction: column; align-items: flex-end; gap: 0.6rem; white-space: nowrap; }
    @media (max-width: 720px) { .b-side { align-items: flex-start; } }
    .reward { font-size: 1.05rem; color: var(--color-secondary); }
  `],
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
