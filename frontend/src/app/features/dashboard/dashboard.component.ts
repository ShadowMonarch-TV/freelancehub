import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="container page-header">
      <div class="ws-head">
        <div>
          <span class="kicker">[ {{ auth.currentUser()?.role }} WORKSPACE ]</span>
          <h1>{{ auth.currentUser()?.firstName }} {{ auth.currentUser()?.lastName }}</h1>
          <p class="muted" style="margin:0;">Live metrics synced directly with Render PostgreSQL.</p>
        </div>
        <div class="ws-cta">
          @if (auth.currentUser()?.role === 'CLIENT') {
            <a routerLink="/client/projects/new" class="btn btn-primary">+ Post Project</a>
          }
          @if (auth.currentUser()?.role === 'FREELANCER') {
            <a routerLink="/freelancer/profile" class="btn btn-primary">Edit Profile & Skills</a>
          }
          @if (auth.currentUser()?.role === 'ADMIN') {
            <a routerLink="/admin/users" class="btn btn-primary">Manage Users</a>
            <a routerLink="/admin/moderation" class="btn btn-navy">Moderation Logs</a>
          }
        </div>
      </div>

      @if (auth.currentUser()?.role === 'ADMIN' && adminStats()) {
        <div class="kpi-strip">
          <div class="kpi-cell"><span class="kicker">TOTAL USERS</span><strong class="mono">{{ adminStats()?.totalUsers }}</strong></div>
          <div class="kpi-cell"><span class="kicker">CLIENTS</span><strong class="mono">{{ adminStats()?.totalClients }}</strong></div>
          <div class="kpi-cell"><span class="kicker">FREELANCERS</span><strong class="mono">{{ adminStats()?.totalFreelancers }}</strong></div>
          <div class="kpi-cell"><span class="kicker">PROJECTS</span><strong class="mono">{{ adminStats()?.totalProjects }}</strong></div>
          <div class="kpi-cell"><span class="kicker">CONTRACTS</span><strong class="mono">{{ adminStats()?.activeContracts }}</strong></div>
          <div class="kpi-cell"><span class="kicker">DISPUTES</span><strong class="mono">{{ adminStats()?.openDisputes }}</strong></div>
          <div class="kpi-cell"><span class="kicker">REPORTS</span><strong class="mono">{{ adminStats()?.openReports }}</strong></div>
          <div class="kpi-cell"><span class="kicker">PAID VOLUME</span><strong class="mono">₹{{ adminStats()?.totalPaidVolume }}</strong></div>
        </div>
      } @else {
        <div class="kpi-strip-3">
          <div class="kpi-cell"><span class="kicker">CONTRACTS</span><strong class="mono">{{ contracts().length }}</strong></div>
          <div class="kpi-cell"><span class="kicker">REFERRAL CODE</span><strong class="mono">{{ auth.currentUser()?.referralCode || '—' }}</strong></div>
          <div class="kpi-cell"><span class="kicker">ACCOUNT ROLE</span><strong class="mono">{{ auth.currentUser()?.role }}</strong></div>
        </div>
      }

      @if (contracts().length > 0 && auth.currentUser()?.role !== 'ADMIN') {
        <div class="card" style="margin-top:1.5rem;">
          <span class="kicker">[ ACTIVE CONTRACTS ]</span>
          <div style="margin-top:0.75rem;">
            @for (c of contracts(); track c.id) {
              <div class="contract-row">
                <div>
                  <strong>{{ c.title }}</strong>
                  <span class="badge badge-blue" style="margin-left:0.5rem;">{{ c.status }}</span>
                </div>
                <a [routerLink]="['/contracts', c.id]" class="mono" style="color:var(--color-accent); font-size:0.78rem; font-weight:600;">OPEN WORKSPACE →</a>
              </div>
            }
          </div>
        </div>
      }

      <div class="section-block">
        <span class="kicker">[ MODULES ]</span>
        <div class="action-grid">
          <a routerLink="/projects" class="action-tile"><span class="mono">01</span><strong>Projects Ledger</strong></a>
          <a routerLink="/freelancers" class="action-tile"><span class="mono">02</span><strong>Talent Directory</strong></a>
          <a routerLink="/messages" class="action-tile"><span class="mono">03</span><strong>Messages</strong></a>
          <a routerLink="/talent-arena" class="action-tile"><span class="mono">04</span><strong>Talent Arena</strong></a>
          <a routerLink="/bounties" class="action-tile"><span class="mono">05</span><strong>Bounty Board</strong></a>
          <a routerLink="/trial-tasks" class="action-tile"><span class="mono">06</span><strong>Try Before Hire</strong></a>
          <a routerLink="/rescue" class="action-tile"><span class="mono">07</span><strong>Project Rescue</strong></a>
          <a routerLink="/skill-exchange" class="action-tile"><span class="mono">08</span><strong>Skill Exchange</strong></a>
          <a routerLink="/learning" class="action-tile"><span class="mono">09</span><strong>Learning Hub</strong></a>
          <a routerLink="/community" class="action-tile"><span class="mono">10</span><strong>Community</strong></a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .ws-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      flex-wrap: wrap;
      gap: 1rem;
      padding-bottom: 1.5rem;
      border-bottom: 1px solid var(--color-border-strong);
    }
    .ws-cta { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .kpi-strip {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      border-left: 1px solid var(--color-border-strong);
      margin-top: 1.5rem;
      border-top: 1px solid var(--color-border-strong);
    }
    .kpi-strip-3 {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      border-left: 1px solid var(--color-border-strong);
      border-top: 1px solid var(--color-border-strong);
      margin-top: 1.5rem;
    }
    @media (max-width: 720px) {
      .kpi-strip, .kpi-strip-3 { grid-template-columns: repeat(2, 1fr); }
    }
    .kpi-cell {
      padding: 1.25rem;
      background: var(--color-surface);
      border-right: 1px solid var(--color-border-strong);
      border-bottom: 1px solid var(--color-border-strong);
    }
    .kpi-cell strong {
      display: block;
      font-size: 1.65rem;
      margin-top: 0.35rem;
      color: var(--color-ink);
    }
    .contract-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.85rem 0;
      border-top: 1px solid var(--color-border);
      gap: 0.75rem;
      flex-wrap: wrap;
    }
    .section-block { margin-top: 2rem; }
    .action-grid {
      margin-top: 0.75rem;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
      border-top: 1px solid var(--color-border-strong);
      border-left: 1px solid var(--color-border-strong);
    }
    .action-tile {
      padding: 1.15rem;
      background: var(--color-surface);
      border-right: 1px solid var(--color-border-strong);
      border-bottom: 1px solid var(--color-border-strong);
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      transition: background 0.14s ease, color 0.14s ease;
    }
    .action-tile span { font-size: 0.7rem; color: var(--color-accent); font-weight: 600; }
    .action-tile:hover { background: var(--color-ink); color: var(--color-bg); }
    .action-tile:hover strong { color: var(--color-bg); }
  `],
})
export class DashboardComponent implements OnInit {
  contracts = signal<any[]>([]);
  adminStats = signal<any | null>(null);

  constructor(public auth: AuthService, private api: ApiService) {}

  ngOnInit() {
    if (this.auth.currentUser()?.role === 'ADMIN') {
      this.api.getAdminOverview().subscribe({ next: (res) => this.adminStats.set(res.data) });
    } else {
      this.api.getContracts().subscribe({ next: (res) => this.contracts.set(res.data) });
    }
  }
}
