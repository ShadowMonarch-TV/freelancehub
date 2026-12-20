export type UserRole = 'ADMIN' | 'CLIENT' | 'FREELANCER';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  avatarUrl?: string | null;
  referralCode?: string;
}

export interface AuthPayload {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon?: string | null;
}

export interface Skill {
  id: string;
  name: string;
  slug: string;
}

export interface ProjectSummary {
  id: string;
  title: string;
  description: string;
  budgetMin: string | number;
  budgetMax: string | number;
  currency: string;
  status: string;
  createdAt: string;
  category?: { id: string; name: string };
  skills?: { skill: Skill }[];
  _count?: { proposals: number };
}

export interface FreelancerSummary {
  id: string;
  headline?: string | null;
  bio?: string | null;
  hourlyRate?: string | number | null;
  avgRating?: string | number;
  reputationScore?: string | number;
  user: { firstName: string; lastName: string; avatarUrl?: string | null; country?: string | null };
  skills?: { skill: Skill }[];
  passport?: { slug: string; isPublic: boolean } | null;
}
