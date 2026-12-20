import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-passport',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container page-header" style="max-width:900px;">
      @if (loading()) {
        <div class="empty-state">Loading Freelancer Passport...</div>
      } @else if (error()) {
        <div class="error-banner">{{ error() }}</div>
      } @else if (passport()) {
        <div class="card">
          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:1rem; align-items:center;">
            <div>
              <span class="badge">Verified Freelancer Passport</span>
              <h1 style="margin:0.5rem 0 0.15rem;">
                {{ passport().freelancer?.user?.firstName }} {{ passport().freelancer?.user?.lastName }}
              </h1>
              <p class="muted" style="margin:0;">{{ passport().freelancer?.headline || 'Independent Specialist' }}</p>
            </div>
            <div style="text-align:right;">
              <span class="badge badge-gold">Score {{ passport().freelancer?.reputationScore || 0 }}</span>
              <div class="muted" style="font-size:0.82rem; margin-top:0.35rem;">QR Payload: {{ passport().qrPayload }}</div>
            </div>
          </div>

          <p style="margin-top:1rem;">{{ passport().customBio || passport().freelancer?.bio || 'No bio added yet.' }}</p>

          <div class="grid grid-3" style="margin-top:1rem;">
            <div class="card">
              <div class="muted">Completed Contracts</div>
              <h2 style="margin:0.2rem 0 0;">{{ passport().freelancer?.completedContracts || 0 }}</h2>
            </div>
            <div class="card">
              <div class="muted">Average Rating</div>
              <h2 style="margin:0.2rem 0 0;">{{ passport().freelancer?.avgRating || 0 }} / 5</h2>
            </div>
            <div class="card">
              <div class="muted">Achievements</div>
              <h2 style="margin:0.2rem 0 0;">{{ passport().freelancer?.achievements?.length || 0 }}</h2>
            </div>
          </div>

          @if (passport().freelancer?.skills?.length) {
            <h3 style="margin-top:1.4rem;">Skills</h3>
            <div style="display:flex; flex-wrap:wrap; gap:0.5rem;">
              @for (s of passport().freelancer.skills; track s.id) {
                <span class="badge badge-blue">{{ s.skill.name }} · {{ s.proficiency }}</span>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class PassportComponent implements OnInit {
  passport = signal<any | null>(null);
  loading = signal(true);
  error = signal('');

  constructor(private route: ActivatedRoute, private api: ApiService) {}

  ngOnInit() {
    const slug = this.route.snapshot.paramMap.get('slug') || '';
    this.api.getPublicPassport(slug).subscribe({
      next: (res) => {
        this.passport.set(res.data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.message || 'Public passport not found.');
        this.loading.set(false);
      },
    });
  }
}
