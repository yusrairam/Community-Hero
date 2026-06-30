export type IssueCategory =
  | "Roads & Potholes"
  | "Water & Drainage"
  | "Street Lighting"
  | "Waste Management"
  | "Other Infrastructure";

export type IssueStatus = "Open" | "In Progress" | "Resolved";

export type IssueSeverity = "Low" | "Medium" | "High" | "Critical";

export interface IssueAnalysis {
  category: IssueCategory;
  severity: IssueSeverity;
  priorityScore: number; // 1-5
  department: "PWD" | "Jal Nigam" | "UESL" | "Nagar Palika";
  estimatedDays: number;
  summary: string;
  recommendation: string;
  futureProblemPrediction?: string;
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  category: IssueCategory;
  status: IssueStatus;
  severity: IssueSeverity;
  upvotes: number;
  reporterName: string;
  location: string;
  createdAt: string;
  photoUrl?: string; // base64 string or placeholder
  isCommunityVerified: boolean;
  priorityScore: number;
  department: string;
  estimatedDays: number;
  summary: string;
  recommendation: string;
  timeline: { status: IssueStatus; timestamp: string; note: string; proofPhotoUrl?: string }[];
  // Map Coordinates for SVG layout (X: 0-100, Y: 0-100)
  mapCoords: { x: number; y: number };
  // Prediction of potential future problems if not resolved
  futureProblemPrediction?: string;
}

export interface CivicInsight {
  title: string;
  content: string;
  metric: string;
}

export interface AIInsights {
  prediction: CivicInsight;
  alert: CivicInsight;
  win: CivicInsight;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string; // Lucide icon name or emoji
  unlocked: boolean;
  color?: string; // Tailwind tint class e.g. 'emerald', 'amber'
  category?: string; // 'Civic' | 'Social' | 'Elite' | 'Environmental'
  xpBonus?: number; // One-time XP reward for claiming
  claimed?: boolean; // Whether the user has claimed the reward
}

export interface CommunityMember {
  id: string;
  name: string;
  xp: number;
  level: number;
  title: string;
  avatar: string;
  badges: string[]; // List of badge names
  isCurrentUser?: boolean;
}
