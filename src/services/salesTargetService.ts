import axiosInstance from "../api/axiosConfig";

export type TargetPeriodType = "YEAR" | "QUARTER" | "MONTH" | "CUSTOM";

export interface SalesTargetRequest {
  periodType: TargetPeriodType;
  yearNumber?: number;
  quarterNumber?: number;
  monthNumber?: number;
  startDate?: string;
  endDate?: string;
  targetQuota: number;
}

export interface SalesTargetResponse {
  id: string;
  periodType: TargetPeriodType;
  periodValue: string;
  yearNumber: number;
  quarterNumber?: number;
  monthNumber?: number;
  targetQuota: number;
  startDate: string;
  endDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface SalesTargetAchievementResponse {
  targetId: string | null;
  periodType: TargetPeriodType;
  periodValue: string;
  targetQuota: number;
  wonOpportunitiesAmount: number;
  paidMilestonesAmount: number;
  achievedVolume: number;
  achievementPercentage: number;
  periodLabel: string;
}

export const saveSalesTarget = async (data: SalesTargetRequest): Promise<SalesTargetResponse> => {
  const response = await axiosInstance.post("/api/sales-targets", data);
  return response.data;
};

export const getSalesTargets = async (): Promise<SalesTargetResponse[]> => {
  const response = await axiosInstance.get("/api/sales-targets");
  return response.data;
};

export const getSalesTargetAchievement = async (params?: {
  targetId?: string;
  periodType?: TargetPeriodType;
  startDate?: string;
  endDate?: string;
}): Promise<SalesTargetAchievementResponse> => {
  const queryParams: Record<string, string> = {};
  if (params?.targetId) queryParams.targetId = params.targetId;
  if (params?.periodType) queryParams.periodType = params.periodType;
  if (params?.startDate) queryParams.startDate = params.startDate;
  if (params?.endDate) queryParams.endDate = params.endDate;

  const response = await axiosInstance.get("/api/sales-targets/achievement", {
    params: queryParams,
  });
  return response.data;
};

// Alias for backwards compatibility
export const getActiveTargetAchievement = getSalesTargetAchievement;

export const deleteSalesTarget = async (id: string): Promise<void> => {
  await axiosInstance.delete(`/api/sales-targets/${id}`);
};
