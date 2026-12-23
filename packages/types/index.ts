export type Difficulty = "tres_facile" | "facile" | "moyen" | "difficile";
export type LabCategory = "injection_sql" | "xss" | "authentification" | "idor" | "injection_commandes" | "televersement" | "csrf" | "ssrf";
export type LabAvailability = "available" | "solved" | "coming_soon";
export type LabSessionStatus = "stopped" | "starting" | "ready" | "expired" | "error";
export type LeaderboardPeriod = "week" | "month" | "global";

export interface LabSummary {
  id: string;
  title: string;
  category: LabCategory;
  difficulty: Difficulty;
  points: number;
  durationMinutes: number;
  solves: number;
  status: LabAvailability;
  keywords: string[];
}

export interface LabDetail extends LabSummary {
  scenario: string;
  objectives: string[];
  prerequisites: string[];
}

export interface LabSession {
  id: string;
  status: LabSessionStatus;
  url?: string;
  expiresAt?: string;
  message?: string;
  demo: boolean;
}

export interface HintResponse {
  level: 1 | 2 | 3;
  text: string;
  pointsPenalty: number;
  demo: boolean;
}

export interface LabFilters {
  category?: LabCategory | "";
  difficulty?: Difficulty | "";
  status?: LabAvailability | "";
  query?: string;
}

export interface LeaderboardEntry {
  rank: number;
  username: string;
  country: string;
  points: number;
  solvedLabs: number;
}

export interface HomeOverview {
  featuredLabs: LabSummary[];
  leaderboard: LeaderboardEntry[];
}

export interface UserProfile {
  username: string;
  avatarUrl?: string;
  githubUrl?: string;
  linkedInUrl?: string;
  level: number;
  points: number;
  badges: string[];
  email: string;
  country: string;
  bio: string;
  history: SolveRecord[];
}

export type PublicProfile = Omit<UserProfile, "email">;

export interface SolveRecord {
  labId: string;
  labTitle: string;
  solvedAt: string;
  durationMinutes: number;
  hintsUsed: number;
  points: number;
}

export interface DashboardOverview {
  profile: UserProfile;
  activeLabs: LabSummary[];
  recommendedLabs: LabSummary[];
  weeklyProgress: number;
}

export interface ApiActionResult {
  ok: boolean;
  message: string;
}

export interface RegistrationInput {
  username: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}
