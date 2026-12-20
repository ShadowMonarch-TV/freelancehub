import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-contract-detail',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="container page-header" style="max-width:900px;">
      <a routerLink="/dashboard" class="muted" style="font-size:0.9rem;">← Back to Dashboard</a>

      @if (loading()) {
        <div class="empty-state" style="margin-top:1rem;">Loading contract workspace...</div>
      } @else if (error() && !contract()) {
        <div class="error-banner" style="margin-top:1rem;">{{ error() }}</div>
      } @else if (contract()) {
        <div class="card" style="margin-top:1rem;">
          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:0.5rem;">
            <span class="badge badge-blue">{{ contract().status }}</span>
            <strong>{{ contract().currency }} {{ contract().totalAmount }}</strong>
          </div>
          <h1 style="margin:0.6rem 0 0.25rem;">{{ contract().title }}</h1>
          <p class="muted" style="margin:0;">
            Client: {{ contract().client?.user?.firstName }} {{ contract().client?.user?.lastName }}
            · Freelancer: {{ contract().freelancer?.user?.firstName }} {{ contract().freelancer?.user?.lastName }}
          </p>
        </div>

        @if (notice()) {
          <div class="badge" style="margin-top:1rem; padding:0.55rem 0.9rem;">{{ notice() }}</div>
        }
        @if (error()) {
          <div class="error-banner" style="margin-top:1rem;">{{ error() }}</div>
        }

        <div class="card" style="margin-top:1.25rem;">
          <h2 style="margin:0 0 0.75rem;">Milestones ({{ contract().milestones?.length || 0 }})</h2>
          @for (m of contract().milestones; track m.id) {
            <div style="padding:0.85rem 0; border-top:1px solid var(--color-border); display:flex; justify-content:space-between; flex-wrap:wrap; gap:0.75rem;">
              <div style="max-width:560px;">
                <strong>{{ m.title }}</strong>
                <span class="badge" style="margin-left:0.5rem;">{{ m.status }}</span>
                <p class="muted" style="margin:0.3rem 0;">{{ m.description }}</p>
                <small>{{ contract().currency }} {{ m.amount }} · Due {{ m.dueDate | date:'mediumDate' }}</small>
                @if (m.submissionNote) {
                  <div class="muted" style="margin-top:0.35rem; font-size:0.85rem;">Submission: {{ m.submissionNote }}</div>
                }
              </div>
              <div style="display:flex; align-items:center; gap:0.5rem;">
                @if (auth.currentUser()?.role === 'FREELANCER' && (m.status === 'PENDING' || m.status === 'REVISION_REQUESTED')) {
                  <button class="btn btn-primary" (click)="submitWork(m.id)">Submit Work</button>
                }
                @if (auth.currentUser()?.role === 'CLIENT' && m.status === 'SUBMITTED') {
                  <button class="btn btn-teal" (click)="approveWork(m.id)">Approve Milestone</button>
                }
              </div>
            </div>
          } @empty {
            <p class="muted">No milestones created yet.</p>
          }
        </div>

        @if (auth.currentUser()?.role === 'CLIENT' && contract().status === 'ACTIVE') {
          <div class="card" style="margin-top:1.25rem;">
            <h3 style="margin:0 0 0.75rem;">Add Milestone</h3>
            <form [formGroup]="milestoneForm" (ngSubmit)="addMilestone()" style="display:grid; gap:0.8rem;">
              <input class="input" formControlName="title" placeholder="Milestone title" />
              <textarea class="textarea" rows="3" formControlName="description" placeholder="Deliverables (min 10 chars)..."></textarea>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;">
                <input class="input" type="number" formControlName="amount" placeholder="Amount" />
                <input class="input" type="date" formControlName="dueDate" />
              </div>
              <button class="btn btn-primary" type="submit">Create Milestone</button>
            </form>
          </div>
        }

        @if (contract().status === 'COMPLETED') {
          <div class="card" style="margin-top:1.25rem;">
            <h3 style="margin:0 0 0.75rem;">Leave a Review</h3>
            <form [formGroup]="reviewForm" (ngSubmit)="postReview()" style="display:grid; gap:0.8rem;">
              <select class="select" formControlName="rating">
                <option [value]="5">5 - Excellent</option>
                <option [value]="4">4 - Good</option>
                <option [value]="3">3 - Satisfactory</option>
                <option [value]="2">2 - Below Expectations</option>
                <option [value]="1">1 - Poor</option>
              </select>
              <textarea class="textarea" rows="3" formControlName="comment" placeholder="Share feedback (min 5 chars)..."></textarea>
              <button class="btn btn-teal" type="submit">Submit Review</button>
            </form>
          </div>
        }
      }
    </div>
  `,
})
export class ContractDetailComponent implements OnInit {
  contract = signal<any | null>(null);
  loading = signal(true);
  error = signal('');
  notice = signal('');
  milestoneForm;
  reviewForm;

  constructor(
    private route: ActivatedRoute,
    private api: ApiService,
    public auth: AuthService,
    private fb: FormBuilder
  ) {
    this.milestoneForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(3)]],
      description: ['', [Validators.required, Validators.minLength(10)]],
      amount: [5000, [Validators.required, Validators.min(1)]],
      dueDate: ['', [Validators.required]],
    });
    this.reviewForm = this.fb.group({
      rating: [5, [Validators.required]],
      comment: ['', [Validators.required, Validators.minLength(5)]],
    });
  }

  ngOnInit() {
    this.load();
  }

  load() {
    const id = this.route.snapshot.paramMap.get('id') || '';
    this.api.getContractById(id).subscribe({
      next: (res) => {
        this.contract.set(res.data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.message || 'Could not load contract.');
        this.loading.set(false);
      },
    });
  }

  addMilestone() {
    if (this.milestoneForm.invalid || !this.contract()) {
      this.error.set('Please fill all milestone fields.');
      return;
    }
    const val = this.milestoneForm.getRawValue();
    this.api
      .createMilestone(this.contract().id, {
        title: val.title!.trim(),
        description: val.description!.trim(),
        amount: Number(val.amount),
        dueDate: new Date(val.dueDate!).toISOString(),
      })
      .subscribe({
        next: () => {
          this.notice.set('Milestone added.');
          this.milestoneForm.reset({ amount: 5000 });
          this.load();
        },
        error: (err) => this.error.set(err?.error?.message || 'Failed to add milestone.'),
      });
  }

  submitWork(milestoneId: string) {
    this.api
      .submitMilestone(this.contract().id, milestoneId, {
        submissionNote: 'Deliverable completed and ready for client review.',
      })
      .subscribe({
        next: () => {
          this.notice.set('Work submitted for review!');
          this.load();
        },
        error: (err) => this.error.set(err?.error?.message || 'Failed to submit work.'),
      });
  }

  approveWork(milestoneId: string) {
    this.api.approveMilestone(this.contract().id, milestoneId).subscribe({
      next: () => {
        this.notice.set('Milestone approved!');
        this.load();
      },
      error: (err) => this.error.set(err?.error?.message || 'Failed to approve milestone.'),
    });
  }

  postReview() {
    if (this.reviewForm.invalid) return;
    const val = this.reviewForm.getRawValue();
    this.api
      .submitReview(this.contract().id, {
        rating: Number(val.rating),
        comment: val.comment!.trim(),
      })
      .subscribe({
        next: () => {
          this.notice.set('Review submitted! Reputation score updated.');
          this.load();
        },
        error: (err) => this.error.set(err?.error?.message || 'Could not submit review.'),
      });
  }
}
