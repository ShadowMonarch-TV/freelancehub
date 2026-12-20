import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-trial-tasks',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="container page-header">
      <h1>Try Before Hire</h1>
      <p class="muted">Small paid trial tasks so clients and freelancers can test collaboration before a full contract.</p>

      @if (notice()) {
        <div class="badge" style="margin-top:0.75rem; padding:0.5rem 0.9rem;">{{ notice() }}</div>
      }
      @if (error()) {
        <div class="error-banner" style="margin-top:0.75rem;">{{ error() }}</div>
      }

      @if (auth.currentUser()?.role === 'CLIENT') {
        <div class="card" style="margin-top:1rem;">
          <h3 style="margin:0 0 0.75rem;">Create Paid Trial Task</h3>
          <form [formGroup]="form" (ngSubmit)="create()" style="display:grid; gap:0.75rem;">
            <input class="input" formControlName="title" placeholder="Trial task title (min 5 chars)" />
            <textarea class="textarea" rows="3" formControlName="requirements" placeholder="Requirements & deliverables (min 15 chars)..."></textarea>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;">
              <input class="input" type="number" formControlName="paymentAmount" placeholder="Payment (INR)" />
              <input class="input" type="date" formControlName="deadline" />
            </div>
            <button class="btn btn-teal" type="submit">Create Trial Task</button>
          </form>
        </div>
      }

      @if (tasks().length === 0) {
        <div class="empty-state" style="margin-top:1.25rem;">No paid trial tasks available yet.</div>
      } @else {
        <div class="grid grid-2" style="margin-top:1.25rem;">
          @for (t of tasks(); track t.id) {
            <article class="card">
              <div style="display:flex; justify-content:space-between; gap:0.5rem;">
                <span class="badge">{{ t.status }}</span>
                <strong>{{ t.currency }} {{ t.paymentAmount }}</strong>
              </div>
              <h3 style="margin:0.5rem 0 0.25rem;">{{ t.title }}</h3>
              <p class="muted">{{ t.requirements }}</p>
              <small class="muted">Deadline: {{ t.deadline | date:'mediumDate' }}</small>
              @if (auth.currentUser()?.role === 'FREELANCER' && t.status === 'OPEN') {
                <div style="margin-top:0.75rem;">
                  <button class="btn btn-primary" style="padding:0.45rem 0.9rem; font-size:0.85rem;" (click)="submitTrial(t.id)">
                    Submit Trial Work
                  </button>
                </div>
              }
            </article>
          }
        </div>
      }
    </div>
  `,
})
export class TrialTasksComponent implements OnInit {
  tasks = signal<any[]>([]);
  notice = signal('');
  error = signal('');
  form;

  constructor(private api: ApiService, public auth: AuthService, private fb: FormBuilder) {
    this.form = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(5)]],
      requirements: ['', [Validators.required, Validators.minLength(15)]],
      paymentAmount: [1500, [Validators.required, Validators.min(1)]],
      deadline: ['', [Validators.required]],
    });
  }

  ngOnInit() {
    this.load();
  }

  load() {
    this.api.getTrialTasks().subscribe({
      next: (res) => this.tasks.set(res.data),
      error: (err) => this.error.set(err?.error?.message || 'Please sign in to view trial tasks.'),
    });
  }

  create() {
    this.error.set('');
    this.notice.set('');
    if (this.form.invalid) {
      this.error.set('Please complete all fields (title ≥ 5 chars, requirements ≥ 15 chars, deadline).');
      return;
    }
    const v = this.form.getRawValue();
    this.api
      .createTrialTask({
        title: v.title!.trim(),
        requirements: v.requirements!.trim(),
        paymentAmount: Number(v.paymentAmount),
        deadline: new Date(v.deadline!).toISOString(),
      })
      .subscribe({
        next: () => {
          this.notice.set('Paid trial task created!');
          this.form.reset({ paymentAmount: 1500 });
          this.load();
        },
        error: (err) => this.error.set(err?.error?.message || 'Could not create trial task.'),
      });
  }

  submitTrial(id: string) {
    this.error.set('');
    this.notice.set('');
    this.api
      .submitTrialWork(id, { submissionNote: 'Completed the paid trial task according to specifications.' })
      .subscribe({
        next: () => this.notice.set('Trial submission sent for client review!'),
        error: (err) => this.error.set(err?.error?.message || 'Could not submit trial work.'),
      });
  }
}
