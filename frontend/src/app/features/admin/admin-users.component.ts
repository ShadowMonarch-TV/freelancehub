import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="container page-header">
      <a routerLink="/dashboard" class="muted" style="font-size:0.9rem;">← Back to Dashboard</a>
      <h1 style="margin-top:0.5rem;">Admin — User Management</h1>
      <p class="muted">Activate or deactivate accounts directly on Render PostgreSQL.</p>

      @if (error()) {
        <div class="error-banner" style="margin-top:0.75rem;">{{ error() }}</div>
      }

      <div class="card" style="margin-top:1rem; overflow-x:auto;">
        <table style="width:100%; border-collapse:collapse; font-size:0.9rem;">
          <thead>
            <tr style="text-align:left; border-bottom:1px solid var(--color-border);">
              <th style="padding:0.65rem;">Name</th>
              <th style="padding:0.65rem;">Email</th>
              <th style="padding:0.65rem;">Role</th>
              <th style="padding:0.65rem;">Status</th>
              <th style="padding:0.65rem;">Action</th>
            </tr>
          </thead>
          <tbody>
            @for (u of users(); track u.id) {
              <tr style="border-bottom:1px solid var(--color-border);">
                <td style="padding:0.65rem;">{{ u.firstName }} {{ u.lastName }}</td>
                <td style="padding:0.65rem;">{{ u.email }}</td>
                <td style="padding:0.65rem;"><span class="badge badge-blue">{{ u.role }}</span></td>
                <td style="padding:0.65rem;">
                  <span class="badge" [class.badge-gold]="!u.isActive">
                    {{ u.isActive ? 'Active' : 'Disabled' }}
                  </span>
                </td>
                <td style="padding:0.65rem;">
                  @if (u.role !== 'ADMIN') {
                    <button class="btn btn-outline" style="padding:0.35rem 0.75rem; font-size:0.8rem;" (click)="toggle(u)">
                      {{ u.isActive ? 'Deactivate' : 'Activate' }}
                    </button>
                  } @else {
                    <span class="muted">—</span>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="5" style="padding:1.5rem; text-align:center;" class="muted">Loading users...</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class AdminUsersComponent implements OnInit {
  users = signal<any[]>([]);
  error = signal('');

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.load();
  }

  load() {
    this.api.getAdminUsers().subscribe({
      next: (res) => this.users.set(res.data),
      error: (err) => this.error.set(err?.error?.message || 'Admin access required.'),
    });
  }

  toggle(user: any) {
    this.api.toggleAdminUserStatus(user.id, !user.isActive).subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(err?.error?.message || 'Could not update user status.'),
    });
  }
}
