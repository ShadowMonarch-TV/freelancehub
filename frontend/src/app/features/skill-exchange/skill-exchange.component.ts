import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-skill-exchange',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="container page-header">
      <h1>Skill Exchange</h1>
      <p class="muted">Swap skills and services directly with peers — zero monetary fee.</p>

      @if (notice()) {
        <div class="badge" style="margin-top:0.75rem; padding:0.5rem 0.9rem;">{{ notice() }}</div>
      }
      @if (error()) {
        <div class="error-banner" style="margin-top:0.75rem;">{{ error() }}</div>
      }

      @if (auth.currentUser()) {
        <div class="card" style="margin-top:1rem;">
          <h3 style="margin:0 0 0.75rem;">Create a Skill Swap Offer</h3>
          <form [formGroup]="form" (ngSubmit)="create()" style="display:grid; gap:0.75rem;">
            <input class="input" formControlName="title" placeholder="Offer title (min 5 chars)" />
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;">
              <input class="input" formControlName="offeredSkill" placeholder="Skill I offer (e.g. Angular)" />
              <input class="input" formControlName="wantedSkill" placeholder="Skill I want (e.g. Figma)" />
            </div>
            <textarea class="textarea" rows="3" formControlName="description" placeholder="Describe the swap scope (min 10 chars)..."></textarea>
            <button class="btn btn-teal" type="submit">Post Exchange Offer</button>
          </form>
        </div>
      }

      @if (items().length === 0) {
        <div class="empty-state" style="margin-top:1.25rem;">No skill exchange offers yet. Post the first one!</div>
      } @else {
        <div class="grid grid-2" style="margin-top:1.25rem;">
          @for (item of items(); track item.id) {
            <article class="card">
              <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
                <span class="badge">Offers: {{ item.offeredSkill }}</span>
                <span class="badge badge-blue">Wants: {{ item.wantedSkill }}</span>
              </div>
              <h3 style="margin:0.55rem 0 0.25rem;">{{ item.title }}</h3>
              <p class="muted">{{ item.description }}</p>
              <small class="muted">By {{ item.owner?.firstName }} {{ item.owner?.lastName }} · {{ item.status }}</small>
            </article>
          }
        </div>
      }
    </div>
  `,
})
export class SkillExchangeComponent implements OnInit {
  items = signal<any[]>([]);
  notice = signal('');
  error = signal('');
  form;

  constructor(private api: ApiService, public auth: AuthService, private fb: FormBuilder) {
    this.form = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(5)]],
      offeredSkill: ['', [Validators.required, Validators.minLength(2)]],
      wantedSkill: ['', [Validators.required, Validators.minLength(2)]],
      description: ['', [Validators.required, Validators.minLength(10)]],
    });
  }

  ngOnInit() {
    this.load();
  }

  load() {
    this.api.getSkillExchanges().subscribe({ next: (res) => this.items.set(res.data) });
  }

  create() {
    this.error.set('');
    this.notice.set('');
    if (this.form.invalid) {
      this.error.set('Please complete all fields to post a skill exchange.');
      return;
    }
    const v = this.form.getRawValue();
    this.api
      .createSkillExchange({
        title: v.title!.trim(),
        offeredSkill: v.offeredSkill!.trim(),
        wantedSkill: v.wantedSkill!.trim(),
        description: v.description!.trim(),
      })
      .subscribe({
        next: () => {
          this.notice.set('Skill exchange offer posted!');
          this.form.reset();
          this.load();
        },
        error: (err) => this.error.set(err?.error?.message || 'Could not post skill exchange.'),
      });
  }
}
