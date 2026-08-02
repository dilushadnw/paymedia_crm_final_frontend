export type RiskStatus = "OPEN" | "MITIGATING" | "ESCALATED" | "CLOSED";
export type RiskPriority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type RiskProbability = "VERY_LOW" | "LOW" | "MEDIUM" | "HIGH" | "VERY_HIGH";
export type RiskImpact = "NEGLIGIBLE" | "MINOR" | "MODERATE" | "MAJOR" | "SEVERE";

export interface RiskCategory {
  id: string;
  code: string;
  name: string;
  description?: string;
  active: boolean;
}

export interface RiskResponse {
  id: string;
  riskCode: string;
  title: string;
  description?: string;

  categoryId?: string;
  categoryCode?: string;
  categoryName?: string;

  probability: RiskProbability;
  impact: RiskImpact;
  score: number;
  priority: RiskPriority;
  status: RiskStatus;

  ownerId?: string;
  ownerName?: string;

  projectId?: string;
  projectName?: string;

  opportunityId?: string;
  opportunityName?: string;

  identificationDate?: string;
  targetClosureDate?: string;
  closedAt?: string;

  createdAt: string;
  updatedAt: string;
}

export interface RiskSummaryResponse {
  id: string;
  riskCode: string;
  title: string;
  categoryName?: string;
  score: number;
  priority: RiskPriority;
  status: RiskStatus;
  ownerName?: string;
  projectName?: string;
}

export interface RiskMitigationResponse {
  id: string;
  riskId: string;
  strategy: string;
  responsePlan: string;
  contingencyPlan?: string;
  dueDate?: string;
  progressPercentage: number;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RiskReviewResponse {
  id: string;
  riskId: string;
  reviewerId?: string;
  reviewerName?: string;
  reviewDate: string;
  nextReviewDate?: string;
  reviewNotes?: string;
  createdAt: string;
}

export interface RiskDashboardKpis {
  totalRisks: number;
  openRisks: number;
  mitigatingRisks: number;
  escalatedRisks: number;
  closedRisks: number;
  criticalRisks: number;
  highRisks: number;
  overdueReviews: number;
  risksByCategory: Record<string, number>;
  risksByPriority: Record<string, number>;
}

export interface HeatmapCell {
  probabilityValue: number;
  impactValue: number;
  riskCount: number;
  risks: RiskSummaryResponse[];
}

export interface RiskHeatmapResponse {
  cells: HeatmapCell[];
}
