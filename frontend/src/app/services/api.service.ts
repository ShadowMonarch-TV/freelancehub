import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { ApiResponse, Category, FreelancerSummary, ProjectSummary, Skill } from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly base = environment.apiUrl;

  constructor(private http: HttpClient) {}

  getHealth() {
    return this.http.get<ApiResponse<{ status: string; database: string; aiFree: boolean }>>(`${this.base}/health`);
  }

  getCategories() {
    return this.http.get<ApiResponse<Category[]>>(`${this.base}/categories`);
  }

  getSkills(search = '') {
    const params = search ? new HttpParams().set('search', search) : undefined;
    return this.http.get<ApiResponse<Skill[]>>(`${this.base}/skills`, { params });
  }

  getProjects(filters: { search?: string; categoryId?: string; page?: number; limit?: number } = {}) {
    let params = new HttpParams().set('page', String(filters.page ?? 1)).set('limit', String(filters.limit ?? 12));
    if (filters.search) params = params.set('search', filters.search);
    if (filters.categoryId) params = params.set('categoryId', filters.categoryId);
    return this.http.get<ApiResponse<ProjectSummary[]>>(`${this.base}/projects`, { params });
  }

  getFreelancers(filters: { search?: string; skillId?: string } = {}) {
    let params = new HttpParams();
    if (filters.search) params = params.set('search', filters.search);
    if (filters.skillId) params = params.set('skillId', filters.skillId);
    return this.http.get<ApiResponse<FreelancerSummary[]>>(`${this.base}/freelancers`, { params });
  }

  getChallenges() {
    return this.http.get<ApiResponse<any[]>>(`${this.base}/challenges`);
  }

  getBounties() {
    return this.http.get<ApiResponse<any[]>>(`${this.base}/bounties`);
  }

  getShowcase() {
    return this.http.get<ApiResponse<any[]>>(`${this.base}/showcase`);
  }

  getCommunityPosts() {
    return this.http.get<ApiResponse<any[]>>(`${this.base}/community/posts`);
  }

  getCourses() {
    return this.http.get<ApiResponse<any[]>>(`${this.base}/learning/courses`);
  }

  getContracts() {
    return this.http.get<ApiResponse<any[]>>(`${this.base}/contracts`);
  }

  getAdminOverview() {
    return this.http.get<ApiResponse<any>>(`${this.base}/admin/overview`);
  }

  createProject(payload: {
    categoryId: string;
    title: string;
    description: string;
    budgetMin: number;
    budgetMax: number;
    currency?: string;
    skillIds?: string[];
  }) {
    return this.http.post<ApiResponse<any>>(`${this.base}/projects`, payload);
  }

  getMyProjects() {
    return this.http.get<ApiResponse<any[]>>(`${this.base}/projects/mine`);
  }

  getMyProposals() {
    return this.http.get<ApiResponse<any[]>>(`${this.base}/proposals/mine`);
  }

  getMyPassport() {
    return this.http.get<ApiResponse<any>>(`${this.base}/passports/me`);
  }

  getPublicPassport(slug: string) {
    return this.http.get<ApiResponse<any>>(`${this.base}/passports/${slug}`);
  }

  getProjectById(id: string) {
    return this.http.get<ApiResponse<any>>(`${this.base}/projects/${id}`);
  }

  submitProposal(payload: {
    projectId: string;
    coverLetter: string;
    proposedAmount: number;
    estimatedDays: number;
  }) {
    return this.http.post<ApiResponse<any>>(`${this.base}/proposals`, payload);
  }

  getProjectProposals(projectId: string) {
    return this.http.get<ApiResponse<any[]>>(`${this.base}/proposals/project/${projectId}`);
  }

  hireProposal(proposalId: string) {
    return this.http.post<ApiResponse<any>>(`${this.base}/proposals/${proposalId}/hire`, {});
  }

  getContractById(id: string) {
    return this.http.get<ApiResponse<any>>(`${this.base}/contracts/${id}`);
  }

  createMilestone(contractId: string, payload: { title: string; description: string; amount: number; dueDate: string }) {
    return this.http.post<ApiResponse<any>>(`${this.base}/contracts/${contractId}/milestones`, payload);
  }

  submitMilestone(contractId: string, milestoneId: string, payload: { submissionNote: string; submissionUrl?: string }) {
    return this.http.post<ApiResponse<any>>(`${this.base}/contracts/${contractId}/milestones/${milestoneId}/submit`, payload);
  }

  approveMilestone(contractId: string, milestoneId: string) {
    return this.http.post<ApiResponse<any>>(`${this.base}/contracts/${contractId}/milestones/${milestoneId}/approve`, {});
  }

  submitReview(contractId: string, payload: { rating: number; comment: string }) {
    return this.http.post<ApiResponse<any>>(`${this.base}/contracts/${contractId}/reviews`, payload);
  }

  getConversations() {
    return this.http.get<ApiResponse<any[]>>(`${this.base}/collaboration/conversations`);
  }

  getMessages(conversationId: string) {
    return this.http.get<ApiResponse<any[]>>(`${this.base}/collaboration/conversations/${conversationId}/messages`);
  }

  sendMessage(conversationId: string, content: string) {
    return this.http.post<ApiResponse<any>>(`${this.base}/collaboration/conversations/${conversationId}/messages`, {
      content,
    });
  }

  getAdminUsers() {
    return this.http.get<ApiResponse<any[]>>(`${this.base}/admin/users?limit=50`);
  }

  toggleAdminUserStatus(userId: string, isActive: boolean) {
    return this.http.patch<ApiResponse<any>>(`${this.base}/admin/users/${userId}/status`, { isActive });
  }

  getAdminDisputes() {
    return this.http.get<ApiResponse<any[]>>(`${this.base}/admin/disputes`);
  }

  getAdminReports() {
    return this.http.get<ApiResponse<any[]>>(`${this.base}/admin/reports`);
  }

  getAdminActivityLogs() {
    return this.http.get<ApiResponse<any[]>>(`${this.base}/admin/activity-logs`);
  }

  createBounty(payload: { title: string; description: string; rewardAmount: number; deadline: string }) {
    return this.http.post<ApiResponse<any>>(`${this.base}/bounties`, payload);
  }

  applyBounty(bountyId: string, pitch: string) {
    return this.http.post<ApiResponse<any>>(`${this.base}/bounties/${bountyId}/apply`, { pitch });
  }

  getSkillExchanges(search = '') {
    const params = search ? new HttpParams().set('search', search) : undefined;
    return this.http.get<ApiResponse<any[]>>(`${this.base}/skill-exchanges`, { params });
  }

  createSkillExchange(payload: { title: string; offeredSkill: string; wantedSkill: string; description: string }) {
    return this.http.post<ApiResponse<any>>(`${this.base}/skill-exchanges`, payload);
  }

  getTrialTasks() {
    return this.http.get<ApiResponse<any[]>>(`${this.base}/trial-tasks`);
  }

  createTrialTask(payload: { title: string; requirements: string; paymentAmount: number; deadline: string }) {
    return this.http.post<ApiResponse<any>>(`${this.base}/trial-tasks`, payload);
  }

  submitTrialWork(trialTaskId: string, payload: { submissionNote: string; submissionUrl?: string }) {
    return this.http.post<ApiResponse<any>>(`${this.base}/trial-tasks/${trialTaskId}/submissions`, payload);
  }

  getRescueRequests() {
    return this.http.get<ApiResponse<any[]>>(`${this.base}/rescue-requests`);
  }

  createRescueRequest(payload: {
    projectId: string;
    completedWorkSummary: string;
    remainingWorkSummary: string;
    preservedMilestoneNotes?: string;
  }) {
    return this.http.post<ApiResponse<any>>(`${this.base}/rescue-requests`, payload);
  }

  getMe() {
    return this.http.get<ApiResponse<any>>(`${this.base}/auth/me`);
  }

  updateFreelancerProfile(payload: {
    headline?: string;
    bio?: string;
    hourlyRate?: number;
    yearsExperience?: number;
    githubUrl?: string;
    linkedinUrl?: string;
    portfolioUrl?: string;
  }) {
    return this.http.patch<ApiResponse<any>>(`${this.base}/freelancers/me`, payload);
  }

  updateAvailability(payload: {
    status: 'AVAILABLE' | 'PARTIALLY_AVAILABLE' | 'BUSY' | 'NOT_AVAILABLE';
    hoursPerWeek: number;
    note?: string;
  }) {
    return this.http.put<ApiResponse<any>>(`${this.base}/freelancers/me/availability`, payload);
  }

  addPortfolioItem(payload: {
    title: string;
    description: string;
    projectUrl?: string;
    repoUrl?: string;
    techStack?: string[];
  }) {
    return this.http.post<ApiResponse<any>>(`${this.base}/freelancers/me/portfolio`, payload);
  }

  updateFreelancerSkills(
    skills: { skillId: string; proficiency: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT'; yearsUsed: number }[]
  ) {
    return this.http.put<ApiResponse<any>>(`${this.base}/freelancers/me/skills`, { skills });
  }
}
