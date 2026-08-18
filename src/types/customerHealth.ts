// ── Enums ─────────────────────────────────────────────────────────────────────

export type HealthStatus = 'HEALTHY' | 'AT_RISK' | 'CRITICAL';
export type EventType = 'SLA_BREACH' | 'EXECUTIVE_CALL' | 'SYSTEM_LOG' | 'QBR_REVIEW';
export type EventSeverity = 'CRITICAL' | 'WARNING' | 'INFO' | 'SUCCESS';
export type Sentiment = 'POSITIVE' | 'NEUTRAL' | 'FRUSTRATED_RISK';
export type InfluenceLevel = 'LOW' | 'MEDIUM' | 'CRITICAL';
export type ActionType = 'SCHEDULE_CALL' | 'DEPLOY_TASKFORCE' | 'APPLY_CREDIT';
export type ActionStatus = 'PENDING' | 'IN_PROGRESS' | 'RESOLVED';

// ── Entity DTOs ───────────────────────────────────────────────────────────────

export interface AccountHealthScore {
  id: string;
  accountId: string;
  accountName: string;
  accountTier: string;
  assignedManager: string;
  assignedManagerAvatar?: string;
  score: number;
  status: HealthStatus;
  previousScore?: number;
  churnProbability?: number;
  primaryChurnDriver?: string;
  lastCalculatedAt?: string;
}

export interface EngagementTimelineEvent {
  id: string;
  accountId: string;
  eventType: EventType;
  severity: EventSeverity;
  title: string;
  description?: string;
  metadata?: string;
  timestamp: string;
  sourceModule?: string;
  sourceEntityId?: string;
}

export interface StakeholderRelationship {
  id: string;
  accountId: string;
  contactId?: string;
  contactName: string;
  designation?: string;
  isDecisionMaker: boolean;
  sentiment: Sentiment;
  engagementScore: number;
  influenceLevel: InfluenceLevel;
  aiRiskAnalysis?: string;
  parentId?: string;
  avatarUrl?: string;
}

export interface RetentionPlaybookAction {
  id: string;
  accountId: string;
  actionTitle: string;
  actionDescription?: string;
  actionType: ActionType;
  status: ActionStatus;
  riskLevel: number;
}

// ── Aggregate Response DTOs ───────────────────────────────────────────────────

export interface MonthlyTrend {
  month: string;
  averageScore: number;
}

export interface HealthScorecardOverview {
  healthyCount: number;
  atRiskCount: number;
  criticalCount: number;
  totalCount: number;
  trendline: MonthlyTrend[];
  urgentAccounts: AccountHealthScore[];
}

export interface Account360Intelligence {
  healthScore: AccountHealthScore;
  keyContacts: StakeholderRelationship[];
  timeline: EngagementTimelineEvent[];
}

export interface ChurnAccountEntry {
  accountId: string;
  accountName: string;
  accountTier: string;
  churnProbability: number;
  riskChangePercent: number;
  playbookActions: RetentionPlaybookAction[];
}

export interface ChurnLeaderboard {
  accounts: ChurnAccountEntry[];
}

export interface PlaybookExecuteResponse {
  actionId: string;
  newStatus: ActionStatus;
  message: string;
}
