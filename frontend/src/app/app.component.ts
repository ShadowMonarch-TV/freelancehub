import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './services/auth.service';
import { ThemeService } from './services/theme.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="navbar">
      <div class="container nav-inner">
        <a routerLink="/" class="brand">
          <span class="brand-dot"></span> FreelanceHub
        </a>

        <nav class="nav-links">
          <a routerLink="/projects" routerLinkActive="active">Projects</a>
          <a routerLink="/freelancers" routerLinkActive="active">Freelancers</a>
          <a routerLink="/talent-arena" routerLinkActive="active">Talent Arena</a>
          <a routerLink="/bounties" routerLinkActive="active">Bounties</a>
          <a routerLink="/showcase" routerLinkActive="active">Showcase</a>
          <a routerLink="/community" routerLinkActive="active">Community</a>
          <a routerLink="/learning" routerLinkActive="active">Learning</a>
        </nav>

        <div class="nav-actions">
          <button class="btn btn-outline icon-btn" (click)="theme.toggle()" title="Toggle theme">
            {{ theme.isDark() ? 'Light' : 'Dark' }}
          </button>
          @if (auth.currentUser()) {
            <a routerLink="/dashboard" class="btn btn-teal">Dashboard</a>
            <button class="btn btn-outline" (click)="logout()">Logout</button>
          } @else {
            <a routerLink="/auth/login" class="btn btn-outline">Login</a>
            <a routerLink="/auth/register" class="btn btn-primary">Get Started</a>
          }
        </div>
      </div>
    </header>

    <main class="main-content">
      <router-outlet></router-outlet>
    </main>

    <footer class="footer">
      <div class="container footer-inner">
        <div>
          <strong>FreelanceHub</strong> · Where Skills Become Opportunities
        </div>
        <div class="muted">100% AI-Free Marketplace · Built with Angular, Express, Prisma & Render PostgreSQL</div>
      </div>
    </footer>
  `,
  styles: [`
    .navbar {
      position: sticky;
      top: 0;
      z-index: 50;
      background: var(--color-surface);
      border-bottom: 1px solid var(--color-border);
    }
    .nav-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      min-height: 64px;
      flex-wrap: wrap;
      padding-top: 0.45rem;
      padding-bottom: 0.45rem;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      font-weight: 800;
      font-size: 1.15rem;
      color: var(--color-text);
    }
    .brand-dot {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: linear-gradient(135deg, #16b8a6, #4582ff);
    }
    .nav-links {
      display: flex;
      flex-wrap: wrap;
      gap: 0.9rem;
      font-size: 0.9rem;
      font-weight: 500;
      color: var(--color-muted);
    }
    .nav-links a.active,
    .nav-links a:hover {
      color: var(--color-accent);
    }
    .nav-actions {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .icon-btn {
      padding: 0.5rem 0.85rem;
      font-size: 0.82rem;
    }
    .main-content {
      min-height: calc(100vh - 140px);
    }
    .footer {
      border-top: 1px solid var(--color-border);
      background: var(--color-surface);
      padding: 1.25rem 0;
      margin-top: 3rem;
      font-size: 0.88rem;
    }
    .footer-inner {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0.5rem;
    }
  `],
})
export class AppComponent {
  constructor(
    public auth: AuthService,
    public theme: ThemeService,
    private router: Router
  ) {}

  logout() {
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
