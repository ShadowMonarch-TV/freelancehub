import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-project-rescue',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="container page-header">
      <h1>Project Rescue</h1>
      <p class="muted">Transfer abandoned projects cleanly while preserving completed milestones and documentation.</p>

      @if (notice()) {
        <div class="badge" style="margin-top:0.75rem; padding:0.5rem 0.9rem;">{{ notice() }}</div>
      }
      @if (error()) {
        <div class="error-banner" style="margin-top:0.75rem;">{{ error() }}</div>
      }

      @if (auth.currentUser()?.role === 'CLIENT') {
        <div class="card" style="margin-top:1rem;">
          <h3 style="margin:0 0 0.75rem;">Submit Rescue Request</h3>
          <form [formGroup]="form" (ngSubmit)="submit()" style="display:grid; gap:0.75rem;">
            <select class="select" formControlName="projectId">
              <option value="">Select your project</option>
              @for (p of myProjects(); track p.id) {
                <option [value]="p.id">{{ p.title }} ({{ p.status }})</option>
              }
            </select>
            <textarea class="textarea" rows="3" formControlName="completedWorkSummary" placeholder="Document completed work (min 10 chars)..."></textarea>
            <textarea class="textarea" rows="3" formControlName="remainingWorkSummary" placeholder="Document remaining work (min 10 chars)..."></textarea>
            <textarea class="textarea" rows="2" formControlName="preservedMilestoneNotes" placeholder="Preserved milestone notes (optional)..."></textarea>
            <button class="btn btn-teal" type="submit">Submit Rescue Request</button>
          </form>
        </div>
      }

      @if (requests().length === 0) {
        <div class="empty-state" style="margin-top:1.25rem;">No project rescue requests submitted yet.</div>
      } @else {
        <div class="grid grid-2" style="margin-top:1.25rem;">
          @for (r of requests(); track r.id) {
            <article class="card">
              <span class="badge badge-gold">{{ r.status }}</span>
              <h3 style="margin:0.5rem 0 0.25rem;">{{ r.project?.title || 'Project' }}</h3>
              <p class="muted" style="margin:0.35rem 0;"><strong>Completed:</strong> {{ r.completedWorkSummary }}</p>
              <p class="muted" style="margin:0.35rem 0;"><strong>Remaining:</strong> {{ r.remainingWorkSummary }}</p>
            </article>
          }
        </div>
      }
    </div>
  `,
})
export class ProjectRescueComponent implements OnInit {
  requests = signal<any[]>([]);
  myProjects = signal<any[]>([]);
  notice = signal('');
  error = signal('');
  form;

  constructor(private api: ApiService, public auth: AuthService, private fb: FormBuilder) {
    this.form = this.fb.group({
      projectId: ['', [Validators.required]],
      completedWorkSummary: ['', [Validators.required, Validators.minLength(10)]],
      remainingWorkSummary: ['', [Validators.required, Validators.minLength(10)]],
      preservedMilestoneNotes: [''],
    });
  }

  ngOnInit() {
    this.load();
    if (this.auth.currentUser()?.role === 'CLIENT') {
      this.api.getMyProjects().subscribe({ next: (res) => this.myProjects.set(res.data), error: () => {} });
    }
  }

  load() {
    this.api.getRescueRequests().subscribe({
      next: (res) => this.requests.set(res.data),
      error: (err) => this.error.set(err?.error?.message || 'Could not load rescue requests.'),
    });
  }

  submit() {
    this.error.set('');
    this.notice.set('');
    if (this.form.invalid) {
      this.error.set('Please select a project and document both completed and remaining work (min 10 chars each).');
      return;
    }
    const v = this.form.getRawValue();
    this.api
      .createRescueRequest({
        projectId: v.projectId!,
        completedWorkSummary: v.completedWorkSummary!.trim(),
        remainingWorkSummary: v.remainingWorkSummary!.trim(),
        preservedMilestoneNotes: v.preservedMilestoneNotes?.trim() || undefined,
      })
      .subscribe({
        next: () => {
          this.notice.set('Rescue request submitted and project marked RESCUE_NEEDED.');
          this.form.reset();
          this.load();
        },
        error: (err) => this.error.set(err?.error?.message || 'Could not submit rescue request.'),
      });
  }
}
