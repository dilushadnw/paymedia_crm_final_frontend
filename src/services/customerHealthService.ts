import axiosInstance from "../api/axiosConfig";
import type {
  HealthScorecardOverview,
  Account360Intelligence,
  StakeholderRelationship,
  ChurnLeaderboard,
  PlaybookExecuteResponse,
} from "../types/customerHealth";

async function getWithFallback<T>(primaryPath: string, fallbackPath: string): Promise<T> {
  try {
    const res = await axiosInstance.get<T>(primaryPath);
    return res.data;
  } catch (err) {
    console.warn(`[CustomerHealthAPI] Primary path ${primaryPath} failed, trying ${fallbackPath}`, err);
    const res = await axiosInstance.get<T>(fallbackPath);
    return res.data;
  }
}

async function postWithFallback<T>(primaryPath: string, fallbackPath: string, body?: unknown): Promise<T> {
  try {
    const res = await axiosInstance.post<T>(primaryPath, body);
    return res.data;
  } catch (err) {
    console.warn(`[CustomerHealthAPI] Primary path ${primaryPath} failed, trying ${fallbackPath}`, err);
    const res = await axiosInstance.post<T>(fallbackPath, body);
    return res.data;
  }
}

export const customerHealthService = {
  // GET /api/v1/health-scorecard/overview
  getHealthScorecardOverview: async (): Promise<HealthScorecardOverview> => {
    return getWithFallback<HealthScorecardOverview>(
      "/api/v1/health-scorecard/overview",
      "/api/health-scorecard/overview"
    );
  },

  // GET /api/v1/accounts/{accountId}/360-intelligence
  getAccount360Intelligence: async (accountId: string): Promise<Account360Intelligence> => {
    return getWithFallback<Account360Intelligence>(
      `/api/v1/accounts/${accountId}/360-intelligence`,
      `/api/accounts/${accountId}/360-intelligence`
    );
  },

  // GET /api/v1/accounts/{accountId}/stakeholder-map
  getStakeholderMap: async (accountId: string): Promise<StakeholderRelationship[]> => {
    return getWithFallback<StakeholderRelationship[]>(
      `/api/v1/accounts/${accountId}/stakeholder-map`,
      `/api/accounts/${accountId}/stakeholder-map`
    );
  },

  // GET /api/v1/churn-prediction/leaderboard
  getChurnLeaderboard: async (): Promise<ChurnLeaderboard> => {
    return getWithFallback<ChurnLeaderboard>(
      "/api/v1/churn-prediction/leaderboard",
      "/api/churn-prediction/leaderboard"
    );
  },

  // POST /api/v1/churn-prediction/playbook/{actionId}/execute
  executePlaybookAction: async (actionId: string): Promise<PlaybookExecuteResponse> => {
    return postWithFallback<PlaybookExecuteResponse>(
      `/api/v1/churn-prediction/playbook/${actionId}/execute`,
      `/api/churn-prediction/playbook/${actionId}/execute`
    );
  },
};
