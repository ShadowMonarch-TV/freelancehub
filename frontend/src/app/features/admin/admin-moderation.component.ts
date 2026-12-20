import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-admin-moderation',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="container page-header">
      <a routerLink="/dashboard" class="muted" style="font-size:0.9rem;">← Back to Dashboard</a>
      <h1 style="margin-top:0.5rem;">Admin — Moderation & Audit Logs</h1>
      <p class="muted">Review disputes, content reports, and immutable activity logs.</p>

      @if (error()) {
        <div class="error-banner" style="margin-top:0.75rem;">{{ error() }}</div>
      }

      <div style="display:flex; gap:0.5rem; margin-top:1rem; flex-wrap:wrap;">
        <button class="btn" [class.btn-navy]="tab() === 'logs'" [class.btn-outline]="tab() !== 'logs'" (click)="tab.set('logs')">
          Activity Logs ({{ logs().length }})
        </button>
        <button class="btn" [class.btn-navy]="tab() === 'disputes'" [class.btn-outline]="tab() !== 'disputes'" (click)="tab.set('disputes')">
          Disputes ({{ disputes().length }})
        </button>
        <button class="btn" [class.btn-navy]="tab() === 'reports'" [class.btn-outline]="tab() !== 'reports'" (click)="tab.set('reports')">
          Reports ({{ reports().length }})
        </button>
      </div>

      <div class="card" style="margin-top:1rem; overflow-x:auto;">
        @if (tab() === 'logs') {
          <table style="width:100%; border-collapse:collapse; font-size:0.9rem;">
            <thead>
              <tr style="text-align:left; border-bottom:1px solid var(--color-border);">
                <th style="padding:0.6rem;">Action</th>
                <th style="padding:0.6rem;">Entity</th>
                <th style="padding:0.6rem;">Actor</th>
                <th style="padding:0.6rem;">Time</th>
              </tr>
            </thead>
            <tbody>
              @for (l of logs(); track l.id) {
                <tr style="border-bottom:1px solid var(--color-border);">
                  <td style="padding:0.6rem;"><span class="badge badge-blue">{{ l.action }}</span></td>
                  <td style="padding:0.6rem;">{{ l.entityType }}</td>
                  <td style="padding:0.6rem;">{{ l.actor?.email || 'System' }}</td>
                  <td style="padding:0.6rem;" class="muted">{{ l.createdAt | date:'short' }}</td>
                </tr>
              } @empty {
                <tr><td colspan="4" style="padding:1.25rem; text-align:center;" class="muted">No activity logs recorded yet.</td></tr>
              }
            </tbody>
          </table>
        }

        @if (tab() === 'disputes') {
          @for (d of disputes(); track d.id) {
            <div style="padding:0.75rem 0; border-bottom:1px solid var(--color-border);">
              <span class="badge badge-gold">{{ d.status }}</span>
              <strong style="margin-left:0.5rem;">{{ d.reason }}</strong>
              <p class="muted" style="margin:0.25rem 0 0;">{{ d.details }}</p>
            </div>
          } @empty {
            <div class="empty-state">No open or historical disputes.</div>
          }
        }

        @if (tab() === 'reports') {
          @for (r of reports(); track r.id) {
            <div style="padding:0.75rem 0; border-bottom:1px solid var(--color-border);">
              <span class="badge badge-gold">{{ r.status }}</span>
              <strong style="margin-left:0.5rem;">{{ r.targetType }}: {{ r.reason }}</strong>
              <p class="muted" style="margin:0.25rem 0 0;">Reported by {{ r.reporter?.email }}</p>
            </div>
          } @empty {
            <div class="empty-state">No content reports submitted.</div>
          }
        }
      </div>
    </div>
  `,
})
export class AdminModerationComponent implements OnInit {
  tab = signal<'logs' | 'disputes' | 'reports'>('logs');
  logs = signal<any[]>([]);
  disputes = signal<any[]>([]);
  reports = signal<any[]>([]);
  error = signal('');

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.api.getAdminActivityLogs().subscribe({
      next: (res) => this.logs.set(res.data),
      error: (err) => this.error.set(err?.error?.message || 'Admin access required.'),
    });
    this.api.getAdminDisputes().subscribe({ next: (res) => this.disputes.set(res.data), error: () => {} });
    this.api.getAdminReports().subscribe({ next: (res) => this.reports.set(res.data), error: () => {} });
  }
}
