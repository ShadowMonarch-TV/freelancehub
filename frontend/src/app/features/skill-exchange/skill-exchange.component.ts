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
      <span class="kicker">[ EXCHANGE / NON-MONETARY ]</span>
      <h1>Skill Exchange</h1>
      <p class="muted" style="margin:0;">Trade craft directly with peers — design for backend, QA for DevOps, zero cash fee.</p>

      @if (notice()) {
        <div class="badge" style="margin-top:1rem; padding:0.5rem 0.9rem;">{{ notice() }}</div>
      }
      @if (error()) {
        <div class="error-banner" style="margin-top:1rem;">{{ error() }}</div>
      }

      @if (auth.currentUser()) {
        <div class="card" style="margin-top:1.5rem; border-color:var(--color-border-strong);">
          <span class="kicker">[ POST SWAP OFFER ]</span>
          <form [formGroup]="form" (ngSubmit)="create()" style="display:grid; gap:0.8rem; margin-top:0.85rem;">
            <input class="input" formControlName="title" placeholder="Offer title (min 5 chars)" />
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;">
              <input class="input" formControlName="offeredSkill" placeholder="Skill I offer (e.g. Angular)" />
              <input class="input" formControlName="wantedSkill" placeholder="Skill I want (e.g. Figma)" />
            </div>
            <textarea class="textarea" rows="3" formControlName="description" placeholder="Describe the swap scope (min 10 chars)..."></textarea>
            <button class="btn btn-primary" type="submit" style="width:fit-content;">Post Exchange Offer →</button>
          </form>
        </div>
      }

      @if (items().length === 0) {
        <div class="empty-state" style="margin-top:1.5rem;">No skill exchange offers yet. Post the first one!</div>
      } @else {
        <div class="swap-grid">
          @for (item of items(); track item.id) {
            <article class="swap-card">
              <div class="swap-pair mono">
                <span class="badge">{{ item.offeredSkill }}</span>
                <span class="muted">⇄</span>
                <span class="badge badge-blue">{{ item.wantedSkill }}</span>
              </div>
              <h3>{{ item.title }}</h3>
              <p class="muted">{{ item.description }}</p>
              <div class="swap-foot mono muted">
                <span>{{ item.owner?.firstName }} {{ item.owner?.lastName }}</span>
                <span>{{ item.status }}</span>
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .swap-grid {
      margin-top: 1.5rem;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      border-top: 1px solid var(--color-border-strong);
      border-left: 1px solid var(--color-border-strong);
    }
    .swap-card {
      padding: 1.5rem;
      background: var(--color-surface);
      border-right: 1px solid var(--color-border-strong);
      border-bottom: 1px solid var(--color-border-strong);
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
    }
    .swap-pair { display: flex; flex-wrap: wrap; gap: 0.45rem; align-items: center; }
    .swap-card h3 { margin: 0.25rem 0 0; font-size: 1.2rem; }
    .swap-card p { margin: 0; font-size: 0.9rem; flex: 1; }
    .swap-foot {
      margin-top: 0.65rem;
      padding-top: 0.75rem;
      border-top: 1px solid var(--color-border);
      display: flex;
      justify-content: space-between;
      font-size: 0.72rem;
    }
  `],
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
