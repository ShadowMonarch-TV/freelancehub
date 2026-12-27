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
    <div class="utility-strip">
      <div class="container utility-inner">
        <span><i class="live-dot"></i> FREELANCEHUB / EDITION 01</span>
        <span class="utility-mid">DETERMINISTIC MATCHING · HUMAN JUDGING · ZERO AI</span>
        <span class="mono">EST. 2026</span>
      </div>
    </div>

    <header class="masthead">
      <div class="container nav-inner">
        <a routerLink="/" class="brand">
          <span class="brand-mark">FH</span>
          <span class="brand-text">FreelanceHub</span>
        </a>

        <nav class="nav-links" aria-label="Primary">
          <a routerLink="/projects" routerLinkActive="active">Projects</a>
          <a routerLink="/freelancers" routerLinkActive="active">Talent</a>
          <a routerLink="/talent-arena" routerLinkActive="active">Arena</a>
          <a routerLink="/bounties" routerLinkActive="active">Bounties</a>
          <a routerLink="/skill-exchange" routerLinkActive="active">Swap</a>
          <a routerLink="/showcase" routerLinkActive="active">Showcase</a>
          <a routerLink="/community" routerLinkActive="active">Community</a>
          <a routerLink="/learning" routerLinkActive="active">Learn</a>
        </nav>

        <div class="nav-actions">
          <button class="theme-toggle" (click)="theme.toggle()" title="Switch color mode">
            {{ theme.isDark() ? '☀ PAPER' : '◐ CARBON' }}
          </button>
          @if (auth.currentUser()) {
            <a routerLink="/dashboard" class="btn btn-navy nav-btn">Workspace</a>
            <button class="btn btn-outline nav-btn" (click)="logout()">Exit</button>
          } @else {
            <a routerLink="/auth/login" class="btn btn-outline nav-btn">Sign In</a>
            <a routerLink="/auth/register" class="btn btn-primary nav-btn">Join →</a>
          }
        </div>
      </div>
    </header>

    <main class="main-content">
      <router-outlet></router-outlet>
    </main>

    <footer class="footer">
      <div class="container footer-grid">
        <div>
          <div class="footer-brand">FreelanceHub</div>
          <p class="muted" style="margin:0.4rem 0 0; font-size:0.88rem; max-width:340px;">
            Where Skills Become Opportunities — built for people who prefer transparent rules over black-box algorithms.
          </p>
        </div>
        <div class="footer-links">
          <span class="kicker">Index</span>
          <a routerLink="/projects">Projects Ledger</a>
          <a routerLink="/freelancers">Verified Talent</a>
          <a routerLink="/talent-arena">Talent Arena</a>
          <a routerLink="/bounties">Bounty Board</a>
        </div>
        <div class="footer-links">
          <span class="kicker">Workspace</span>
          <a routerLink="/dashboard">Dashboard</a>
          <a routerLink="/trial-tasks">Try Before Hire</a>
          <a routerLink="/rescue">Project Rescue</a>
          <a routerLink="/skill-exchange">Skill Exchange</a>
        </div>
      </div>
      <div class="container footer-bottom">
        <span>© 2026 FreelanceHub Studio</span>
        <span class="mono">100% AI-Free Marketplace · Angular · Express · Prisma · PostgreSQL</span>
      </div>
    </footer>
  `,
  styles: [`
    .utility-strip {
      background: var(--color-ink);
      color: var(--color-bg);
      font-family: var(--font-mono);
      font-size: 0.67rem;
      letter-spacing: 0.09em;
      padding: 0.42rem 0;
    }
    .utility-inner {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
    }
    .utility-mid {
      opacity: 0.78;
    }
    @media (max-width: 720px) {
      .utility-mid { display: none; }
    }
    .live-dot {
      display: inline-block;
      width: 6px;
      height: 6px;
      background: var(--color-accent);
      margin-right: 0.35rem;
      vertical-align: middle;
    }
    .masthead {
      position: sticky;
      top: 0;
      z-index: 60;
      background: var(--color-bg);
      border-bottom: 1px solid var(--color-border-strong);
    }
    .nav-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      min-height: 66px;
      flex-wrap: wrap;
      padding-top: 0.4rem;
      padding-bottom: 0.4rem;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 0.6rem;
      font-family: var(--font-display);
      font-weight: 700;
      font-size: 1.15rem;
      letter-spacing: -0.03em;
      color: var(--color-ink);
    }
    .brand-mark {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 30px;
      height: 30px;
      background: var(--color-ink);
      color: var(--color-bg);
      font-family: var(--font-mono);
      font-size: 0.74rem;
      font-weight: 600;
      letter-spacing: 0.04em;
    }
    .nav-links {
      display: flex;
      flex-wrap: wrap;
      gap: 1.15rem;
      font-size: 0.86rem;
      font-weight: 500;
      color: var(--color-muted);
    }
    .nav-links a {
      padding: 0.25rem 0;
      border-bottom: 2px solid transparent;
      transition: color 0.14s ease, border-color 0.14s ease;
    }
    .nav-links a:hover,
    .nav-links a.active {
      color: var(--color-ink);
      border-bottom-color: var(--color-accent);
    }
    .nav-actions {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .theme-toggle {
      border: 1px solid var(--color-border);
      background: transparent;
      color: var(--color-muted);
      font-family: var(--font-mono);
      font-size: 0.7rem;
      letter-spacing: 0.05em;
      padding: 0.45rem 0.7rem;
      cursor: pointer;
    }
    .theme-toggle:hover {
      border-color: var(--color-border-strong);
      color: var(--color-ink);
    }
    .nav-btn {
      padding: 0.45rem 0.9rem;
      font-size: 0.72rem;
    }
    .main-content {
      min-height: calc(100vh - 180px);
    }
    .footer {
      border-top: 1px solid var(--color-border-strong);
      background: var(--color-bg-alt);
      margin-top: 4rem;
      padding: 3rem 0 1.5rem;
    }
    .footer-grid {
      display: grid;
      grid-template-columns: 2fr 1fr 1fr;
      gap: 2rem;
      padding-bottom: 2rem;
      border-bottom: 1px solid var(--color-border);
    }
    @media (max-width: 720px) {
      .footer-grid { grid-template-columns: 1fr; }
    }
    .footer-brand {
      font-family: var(--font-display);
      font-size: 1.5rem;
      font-weight: 700;
      letter-spacing: -0.03em;
    }
    .footer-links {
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
      font-size: 0.88rem;
    }
    .footer-links a:hover {
      color: var(--color-accent);
    }
    .footer-bottom {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0.75rem;
      padding-top: 1.25rem;
      font-size: 0.78rem;
      color: var(--color-muted);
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
