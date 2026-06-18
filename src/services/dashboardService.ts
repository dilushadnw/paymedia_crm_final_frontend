import axiosInstance from "../api/axiosConfig";

export interface DashboardStatsResponse {
  totalOrganizations: number;
  totalContacts: number;
  totalLeads: number;
  totalOpportunities: number;
  activeOpportunities: number;
  leadConversionRate: number;
  opportunityPipelineValue: number;
  leadsByStage: Record<string, number>;
  opportunitiesByStage: Record<string, number>;
}

export const getDashboardStats = async (): Promise<DashboardStatsResponse> => {
  const response = await axiosInstance.get("/api/dashboard/stats");
  return response.data;
};
