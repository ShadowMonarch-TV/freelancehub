import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { Skill } from '../../models/api.models';

@Component({
  selector: 'app-freelancer-profile-editor',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="container page-header" style="max-width:860px;">
      <a routerLink="/dashboard" class="muted" style="font-size:0.9rem;">← Back to Dashboard</a>
      <h1 style="margin-top:0.5rem;">Freelancer Profile & Portfolio</h1>
      <p class="muted">Keep your public Freelancer Passport and availability up to date.</p>

      @if (notice()) {
        <div class="badge" style="margin-top:0.75rem; padding:0.5rem 0.9rem;">{{ notice() }}</div>
      }
      @if (error()) {
        <div class="error-banner" style="margin-top:0.75rem;">{{ error() }}</div>
      }

      @if (passportSlug()) {
        <div class="card" style="margin-top:1rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
          <div>
            <strong>Your Public Passport</strong>
            <div class="muted" style="font-size:0.86rem;">/passport/{{ passportSlug() }}</div>
          </div>
          <a [routerLink]="['/passport', passportSlug()]" class="btn btn-outline">View Public Passport →</a>
        </div>
      }

      <div class="card" style="margin-top:1.15rem;">
        <h3 style="margin:0 0 0.75rem;">Professional Details</h3>
        <form [formGroup]="profileForm" (ngSubmit)="saveProfile()" style="display:grid; gap:0.8rem;">
          <input class="input" formControlName="headline" placeholder="Headline (e.g. Full-Stack Angular & Node.js Developer)" />
          <textarea class="textarea" rows="4" formControlName="bio" placeholder="About your experience and strengths..."></textarea>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;">
            <input class="input" type="number" formControlName="hourlyRate" placeholder="Hourly Rate (INR)" />
            <input class="input" type="number" formControlName="yearsExperience" placeholder="Years of Experience" />
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;">
            <input class="input" formControlName="githubUrl" placeholder="GitHub URL (optional)" />
            <input class="input" formControlName="linkedinUrl" placeholder="LinkedIn URL (optional)" />
          </div>
          <input class="input" formControlName="portfolioUrl" placeholder="Personal Website URL (optional)" />
          <button class="btn btn-teal" type="submit">Save Profile</button>
        </form>
      </div>

      <div class="card" style="margin-top:1.15rem;">
        <h3 style="margin:0 0 0.75rem;">Availability</h3>
        <form [formGroup]="availabilityForm" (ngSubmit)="saveAvailability()" style="display:grid; gap:0.8rem;">
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;">
            <select class="select" formControlName="status">
              <option value="AVAILABLE">Available</option>
              <option value="PARTIALLY_AVAILABLE">Partially Available</option>
              <option value="BUSY">Busy</option>
              <option value="NOT_AVAILABLE">Not Available</option>
            </select>
            <input class="input" type="number" formControlName="hoursPerWeek" placeholder="Hours / week" />
          </div>
          <input class="input" formControlName="note" placeholder="Short availability note (optional)" />
          <button class="btn btn-primary" type="submit">Update Availability</button>
        </form>
      </div>

      <div class="card" style="margin-top:1.15rem;">
        <h3 style="margin:0 0 0.75rem;">Skills Tag Picker</h3>
        <p class="muted" style="margin:0 0 0.75rem; font-size:0.86rem;">Click skills to select or deselect, then click Save Skills.</p>
        <div style="display:flex; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.9rem;">
          @for (s of allSkills(); track s.id) {
            <button
              type="button"
              class="btn"
              style="padding:0.35rem 0.85rem; font-size:0.82rem; border-radius:999px;"
              [class.btn-teal]="selectedSkillIds().includes(s.id)"
              [class.btn-outline]="!selectedSkillIds().includes(s.id)"
              (click)="toggleSkill(s.id)"
            >
              {{ selectedSkillIds().includes(s.id) ? '✓ ' : '+ ' }}{{ s.name }}
            </button>
          } @empty {
            <span class="muted">Loading skills...</span>
          }
        </div>
        <button class="btn btn-primary" type="button" (click)="saveSkills()">
          Save Skills ({{ selectedSkillIds().length }} selected)
        </button>
      </div>

      <div class="card" style="margin-top:1.15rem;">
        <h3 style="margin:0 0 0.75rem;">Add Portfolio Item</h3>
        <form [formGroup]="portfolioForm" (ngSubmit)="addPortfolio()" style="display:grid; gap:0.8rem;">
          <input class="input" formControlName="title" placeholder="Project title (min 2 chars)" />
          <textarea class="textarea" rows="3" formControlName="description" placeholder="Project description (min 10 chars)..."></textarea>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;">
            <input class="input" formControlName="projectUrl" placeholder="Live Demo URL (optional)" />
            <input class="input" formControlName="repoUrl" placeholder="GitHub Repo URL (optional)" />
          </div>
          <input class="input" formControlName="techStack" placeholder="Tech stack (comma-separated, e.g. Angular, Node.js, PostgreSQL)" />
          <button class="btn btn-teal" type="submit">Add to Portfolio</button>
        </form>
      </div>
    </div>
  `,
})
export class FreelancerProfileEditorComponent implements OnInit {
  passportSlug = signal('');
  allSkills = signal<Skill[]>([]);
  selectedSkillIds = signal<string[]>([]);
  notice = signal('');
  error = signal('');
  profileForm;
  availabilityForm;
  portfolioForm;

  constructor(private api: ApiService, private fb: FormBuilder) {
    this.profileForm = this.fb.group({
      headline: [''],
      bio: [''],
      hourlyRate: [0],
      yearsExperience: [0],
      githubUrl: [''],
      linkedinUrl: [''],
      portfolioUrl: [''],
    });
    this.availabilityForm = this.fb.group({
      status: ['AVAILABLE', Validators.required],
      hoursPerWeek: [30, Validators.required],
      note: [''],
    });
    this.portfolioForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(2)]],
      description: ['', [Validators.required, Validators.minLength(10)]],
      projectUrl: [''],
      repoUrl: [''],
      techStack: [''],
    });
  }

  ngOnInit() {
    this.api.getSkills().subscribe({
      next: (res) => this.allSkills.set(res.data),
      error: () => {},
    });
    this.api.getMe().subscribe({
      next: (res) => {
        const fp = res.data?.freelancerProfile;
        if (!fp) return;
        this.passportSlug.set(fp.passport?.slug || '');
        if (Array.isArray(fp.skills)) {
          this.selectedSkillIds.set(fp.skills.map((s: any) => s.skillId));
        }
        this.profileForm.patchValue({
          headline: fp.headline || '',
          bio: fp.bio || '',
          hourlyRate: Number(fp.hourlyRate || 0),
          yearsExperience: Number(fp.yearsExperience || 0),
          githubUrl: fp.githubUrl || '',
          linkedinUrl: fp.linkedinUrl || '',
          portfolioUrl: fp.portfolioUrl || '',
        });
        if (fp.availability) {
          this.availabilityForm.patchValue({
            status: fp.availability.status,
            hoursPerWeek: fp.availability.hoursPerWeek,
            note: fp.availability.note || '',
          });
        }
      },
      error: (err) => this.error.set(err?.error?.message || 'Could not load freelancer profile.'),
    });
  }

  saveProfile() {
    this.error.set('');
    this.notice.set('');
    const v = this.profileForm.getRawValue();
    this.api
      .updateFreelancerProfile({
        headline: v.headline || undefined,
        bio: v.bio || undefined,
        hourlyRate: Number(v.hourlyRate || 0),
        yearsExperience: Number(v.yearsExperience || 0),
        githubUrl: v.githubUrl || '',
        linkedinUrl: v.linkedinUrl || '',
        portfolioUrl: v.portfolioUrl || '',
      })
      .subscribe({
        next: () => this.notice.set('Profile updated!'),
        error: (err) => this.error.set(err?.error?.message || 'Failed to update profile.'),
      });
  }

  saveAvailability() {
    this.error.set('');
    this.notice.set('');
    const v = this.availabilityForm.getRawValue();
    this.api
      .updateAvailability({
        status: v.status as any,
        hoursPerWeek: Number(v.hoursPerWeek || 0),
        note: v.note || undefined,
      })
      .subscribe({
        next: () => this.notice.set('Availability updated!'),
        error: (err) => this.error.set(err?.error?.message || 'Failed to update availability.'),
      });
  }

  toggleSkill(skillId: string) {
    this.selectedSkillIds.update((ids) =>
      ids.includes(skillId) ? ids.filter((id) => id !== skillId) : [...ids, skillId]
    );
  }

  saveSkills() {
    this.error.set('');
    this.notice.set('');
    const payload = this.selectedSkillIds().map((skillId) => ({
      skillId,
      proficiency: 'INTERMEDIATE' as const,
      yearsUsed: 1,
    }));
    this.api.updateFreelancerSkills(payload).subscribe({
      next: () => this.notice.set(`Skills saved (${payload.length} skills active)!`),
      error: (err) => this.error.set(err?.error?.message || 'Failed to save skills.'),
    });
  }

  addPortfolio() {
    this.error.set('');
    this.notice.set('');
    if (this.portfolioForm.invalid) {
      this.error.set('Please enter a title (≥ 2 chars) and description (≥ 10 chars).');
      return;
    }
    const v = this.portfolioForm.getRawValue();
    const stack = (v.techStack || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    this.api
      .addPortfolioItem({
        title: v.title!.trim(),
        description: v.description!.trim(),
        projectUrl: v.projectUrl || '',
        repoUrl: v.repoUrl || '',
        techStack: stack,
      })
      .subscribe({
        next: () => {
          this.notice.set('Portfolio item added!');
          this.portfolioForm.reset();
        },
        error: (err) => this.error.set(err?.error?.message || 'Failed to add portfolio item.'),
      });
  }
}
