import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'projects',
    loadComponent: () =>
      import('./features/marketplace/projects.component').then((m) => m.MarketplaceProjectsComponent),
  },
  {
    path: 'projects/:id',
    loadComponent: () =>
      import('./features/marketplace/project-detail.component').then((m) => m.ProjectDetailComponent),
  },
  {
    path: 'freelancers',
    loadComponent: () =>
      import('./features/marketplace/freelancers.component').then((m) => m.MarketplaceFreelancersComponent),
  },
  {
    path: 'talent-arena',
    loadComponent: () =>
      import('./features/talent-arena/talent-arena.component').then((m) => m.TalentArenaComponent),
  },
  {
    path: 'bounties',
    loadComponent: () =>
      import('./features/bounty-board/bounty-board.component').then((m) => m.BountyBoardComponent),
  },
  {
    path: 'rescue',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/project-rescue/project-rescue.component').then((m) => m.ProjectRescueComponent),
  },
  {
    path: 'trial-tasks',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/trial-tasks/trial-tasks.component').then((m) => m.TrialTasksComponent),
  },
  {
    path: 'skill-exchange',
    loadComponent: () =>
      import('./features/skill-exchange/skill-exchange.component').then((m) => m.SkillExchangeComponent),
  },
  {
    path: 'community',
    loadComponent: () =>
      import('./features/community/community.component').then((m) => m.CommunityComponent),
  },
  {
    path: 'showcase',
    loadComponent: () =>
      import('./features/showcase/showcase.component').then((m) => m.ShowcaseComponent),
  },
  {
    path: 'learning',
    loadComponent: () =>
      import('./features/learning/learning.component').then((m) => m.LearningComponent),
  },
  {
    path: 'auth/login',
    loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'auth/register',
    loadComponent: () => import('./features/auth/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'passport/:slug',
    loadComponent: () =>
      import('./features/passport/passport.component').then((m) => m.PassportComponent),
  },
  {
    path: 'freelancer/profile',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/freelancer/profile-editor.component').then((m) => m.FreelancerProfileEditorComponent),
  },
  {
    path: 'client/projects/new',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/client/post-project.component').then((m) => m.PostProjectComponent),
  },
  {
    path: 'contracts/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/contracts/contract-detail.component').then((m) => m.ContractDetailComponent),
  },
  {
    path: 'messages',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/collaboration/messages.component').then((m) => m.MessagesComponent),
  },
  {
    path: 'admin/users',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/admin/admin-users.component').then((m) => m.AdminUsersComponent),
  },
  {
    path: 'admin/moderation',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/admin/admin-moderation.component').then((m) => m.AdminModerationComponent),
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },
  { path: '**', redirectTo: '' },
];
