import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="container page-header" style="max-width:860px;">
      <a routerLink="/projects" class="muted" style="font-size:0.9rem;">← Back to Projects</a>

      @if (loading()) {
        <div class="empty-state" style="margin-top:1rem;">Loading project...</div>
      } @else if (error() && !project()) {
        <div class="error-banner" style="margin-top:1rem;">{{ error() }}</div>
      } @else if (project()) {
        <div class="card" style="margin-top:1rem;">
          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:0.5rem;">
            <span class="badge">{{ project().category?.name || 'General' }}</span>
            <span class="badge badge-blue">{{ project().status }}</span>
          </div>
          <h1 style="margin:0.75rem 0 0.35rem;">{{ project().title }}</h1>
          <p class="muted" style="margin:0 0 1rem;">
            Posted by {{ project().client?.companyName || (project().client?.user?.firstName + ' ' + project().client?.user?.lastName) }}
          </p>
          <p style="white-space:pre-line;">{{ project().description }}</p>

          <div style="display:flex; flex-wrap:wrap; gap:1.5rem; margin-top:1rem; padding-top:1rem; border-top:1px solid var(--color-border);">
            <div><span class="muted">Budget</span><br><strong>{{ project().currency }} {{ project().budgetMin }} – {{ project().budgetMax }}</strong></div>
            <div><span class="muted">Proposals</span><br><strong>{{ project()._count?.proposals || 0 }}</strong></div>
          </div>
        </div>

        @if (notice()) {
          <div class="badge" style="margin-top:1rem; padding:0.55rem 0.9rem;">{{ notice() }}</div>
        }
        @if (error()) {
          <div class="error-banner" style="margin-top:1rem;">{{ error() }}</div>
        }

        @if (auth.currentUser()?.role === 'FREELANCER' && project().status === 'OPEN') {
          <div class="card" style="margin-top:1.25rem;">
            <h2 style="margin:0 0 0.75rem;">Submit a Proposal</h2>
            <form [formGroup]="proposalForm" (ngSubmit)="submitProposal()" style="display:grid; gap:0.85rem;">
              <div>
                <label>Cover Letter (min 20 chars)</label>
                <textarea class="textarea" rows="4" formControlName="coverLetter" placeholder="Explain your approach, experience, and timeline..."></textarea>
              </div>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;">
                <div>
                  <label>Bid Amount ({{ project().currency }})</label>
                  <input class="input" type="number" formControlName="proposedAmount" />
                </div>
                <div>
                  <label>Estimated Days</label>
                  <input class="input" type="number" formControlName="estimatedDays" />
                </div>
              </div>
              <button class="btn btn-teal" type="submit" [disabled]="submitting()">
                {{ submitting() ? 'Submitting...' : 'Submit Proposal' }}
              </button>
            </form>
          </div>
        }

        @if (auth.currentUser()?.role === 'CLIENT') {
          <div class="card" style="margin-top:1.25rem;">
            <h2 style="margin:0 0 0.75rem;">Received Proposals ({{ proposals().length }})</h2>
            @for (prop of proposals(); track prop.id) {
              <div style="padding:0.9rem 0; border-top:1px solid var(--color-border); display:flex; justify-content:space-between; flex-wrap:wrap; gap:0.75rem;">
                <div style="max-width:560px;">
                  <strong>{{ prop.freelancer?.user?.firstName }} {{ prop.freelancer?.user?.lastName }}</strong>
                  <span class="badge badge-blue" style="margin-left:0.5rem;">{{ prop.status }}</span>
                  <p class="muted" style="margin:0.35rem 0;">{{ prop.coverLetter }}</p>
                  <small><strong>{{ project().currency }} {{ prop.proposedAmount }}</strong> · {{ prop.estimatedDays }} days</small>
                </div>
                @if (project().status === 'OPEN' && prop.status !== 'ACCEPTED' && prop.status !== 'REJECTED') {
                  <button class="btn btn-primary" (click)="hire(prop.id)">Hire & Create Contract</button>
                }
              </div>
            } @empty {
              <p class="muted">No proposals received yet.</p>
            }
          </div>
        }
      }
    </div>
  `,
})
export class ProjectDetailComponent implements OnInit {
  project = signal<any | null>(null);
  proposals = signal<any[]>([]);
  loading = signal(true);
  submitting = signal(false);
  error = signal('');
  notice = signal('');
  proposalForm;

  constructor(
    private route: ActivatedRoute,
    private api: ApiService,
    public auth: AuthService,
    private fb: FormBuilder
  ) {
    this.proposalForm = this.fb.group({
      coverLetter: ['', [Validators.required, Validators.minLength(20)]],
      proposedAmount: [10000, [Validators.required, Validators.min(1)]],
      estimatedDays: [14, [Validators.required, Validators.min(1)]],
    });
  }

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id') || '';
    this.api.getProjectById(id).subscribe({
      next: (res) => {
        this.project.set(res.data);
        this.loading.set(false);
        if (this.auth.currentUser()?.role === 'CLIENT') {
          this.api.getProjectProposals(id).subscribe({
            next: (pRes) => this.proposals.set(pRes.data),
            error: () => {},
          });
        }
      },
      error: () => {
        this.error.set('Project not found.');
        this.loading.set(false);
      },
    });
  }

  submitProposal() {
    this.proposalForm.markAllAsTouched();
    this.error.set('');
    this.notice.set('');
    if (this.proposalForm.invalid || !this.project()) {
      this.error.set('Please enter a cover letter (≥ 20 chars), valid bid amount, and estimated days.');
      return;
    }
    this.submitting.set(true);
    const val = this.proposalForm.getRawValue();
    this.api
      .submitProposal({
        projectId: this.project().id,
        coverLetter: val.coverLetter!.trim(),
        proposedAmount: Number(val.proposedAmount),
        estimatedDays: Number(val.estimatedDays),
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.notice.set('Proposal submitted successfully!');
          this.proposalForm.reset({ coverLetter: '', proposedAmount: 10000, estimatedDays: 14 });
        },
        error: (err) => {
          this.submitting.set(false);
          this.error.set(err?.error?.message || 'Could not submit proposal.');
        },
      });
  }

  hire(proposalId: string) {
    this.error.set('');
    this.notice.set('');
    this.api.hireProposal(proposalId).subscribe({
      next: () => {
        this.notice.set('Freelancer hired! Contract and workspace conversation created.');
        this.ngOnInit();
      },
      error: (err) => {
        this.error.set(err?.error?.message || 'Could not hire freelancer.');
      },
    });
  }
}
