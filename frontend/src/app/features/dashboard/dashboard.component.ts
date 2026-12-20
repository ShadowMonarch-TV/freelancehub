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
      <span class="badge badge-blue">{{ auth.currentUser()?.role }} DASHBOARD</span>
      <h1 style="margin-top:0.5rem;">Welcome, {{ auth.currentUser()?.firstName }}</h1>
      <p class="muted">Real-time overview connected to your Render PostgreSQL database.</p>

      @if (auth.currentUser()?.role === 'ADMIN' && adminStats()) {
        <div class="grid grid-4" style="margin-top:1.25rem;">
          <div class="card"><div class="muted">Total Users</div><h2 style="margin:0.25rem 0 0;">{{ adminStats()?.totalUsers }}</h2></div>
          <div class="card"><div class="muted">Clients</div><h2 style="margin:0.25rem 0 0;">{{ adminStats()?.totalClients }}</h2></div>
          <div class="card"><div class="muted">Freelancers</div><h2 style="margin:0.25rem 0 0;">{{ adminStats()?.totalFreelancers }}</h2></div>
          <div class="card"><div class="muted">Projects</div><h2 style="margin:0.25rem 0 0;">{{ adminStats()?.totalProjects }}</h2></div>
          <div class="card"><div class="muted">Active Contracts</div><h2 style="margin:0.25rem 0 0;">{{ adminStats()?.activeContracts }}</h2></div>
          <div class="card"><div class="muted">Open Disputes</div><h2 style="margin:0.25rem 0 0;">{{ adminStats()?.openDisputes }}</h2></div>
          <div class="card"><div class="muted">Open Reports</div><h2 style="margin:0.25rem 0 0;">{{ adminStats()?.openReports }}</h2></div>
          <div class="card"><div class="muted">Paid Volume</div><h2 style="margin:0.25rem 0 0;">₹{{ adminStats()?.totalPaidVolume }}</h2></div>
        </div>
      } @else {
        <div class="grid grid-3" style="margin-top:1.25rem;">
          <div class="card">
            <div class="muted">Active Contracts</div>
            <h2 style="margin:0.25rem 0 0;">{{ contracts().length }}</h2>
          </div>
          <div class="card">
            <div class="muted">Referral Code</div>
            <h2 style="margin:0.25rem 0 0;">{{ auth.currentUser()?.referralCode || '—' }}</h2>
          </div>
          <div class="card">
            <div class="muted">Account Role</div>
            <h2 style="margin:0.25rem 0 0;">{{ auth.currentUser()?.role }}</h2>
          </div>
        </div>
      }

      @if (contracts().length > 0 && auth.currentUser()?.role !== 'ADMIN') {
        <div class="card" style="margin-top:1.25rem;">
          <h3 style="margin:0 0 0.75rem;">My Contracts</h3>
          @for (c of contracts(); track c.id) {
            <div style="display:flex; justify-content:space-between; align-items:center; padding:0.65rem 0; border-top:1px solid var(--color-border);">
              <div>
                <strong>{{ c.title }}</strong>
                <span class="badge badge-blue" style="margin-left:0.5rem;">{{ c.status }}</span>
              </div>
              <a [routerLink]="['/contracts', c.id]" style="color:var(--color-accent); font-weight:600;">Open Workspace →</a>
            </div>
          }
        </div>
      }

      <div class="card" style="margin-top:1.25rem;">
        <h3 style="margin:0 0 0.75rem;">Quick Actions</h3>
        <div style="display:flex; flex-wrap:wrap; gap:0.65rem;">
          @if (auth.currentUser()?.role === 'ADMIN') {
            <a routerLink="/admin/users" class="btn btn-navy">Manage Users</a>
            <a routerLink="/admin/moderation" class="btn btn-outline">Moderation & Logs</a>
          }
          @if (auth.currentUser()?.role === 'CLIENT') {
            <a routerLink="/client/projects/new" class="btn btn-teal">+ Post Project</a>
          }
          @if (auth.currentUser()?.role === 'FREELANCER') {
            <a routerLink="/freelancer/profile" class="btn btn-teal">Edit Profile & Portfolio</a>
          }
          <a routerLink="/projects" class="btn btn-primary">Browse Projects</a>
          <a routerLink="/messages" class="btn btn-outline">Messages</a>
          <a routerLink="/freelancers" class="btn btn-outline">Browse Freelancers</a>
          <a routerLink="/talent-arena" class="btn btn-outline">Talent Arena</a>
          <a routerLink="/bounties" class="btn btn-outline">Bounty Board</a>
          <a routerLink="/trial-tasks" class="btn btn-outline">Trial Tasks</a>
          <a routerLink="/rescue" class="btn btn-outline">Project Rescue</a>
          <a routerLink="/skill-exchange" class="btn btn-outline">Skill Exchange</a>
          <a routerLink="/learning" class="btn btn-outline">Learning Hub</a>
          <a routerLink="/community" class="btn btn-outline">Community</a>
        </div>
      </div>
    </div>
  `,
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
