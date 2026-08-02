import axiosInstance from "../api/axiosConfig";
import type {
  RiskResponse,
  RiskCategory,
  RiskMitigationResponse,
  RiskReviewResponse,
  RiskDashboardKpis,
  RiskHeatmapResponse,
  RiskStatus,
  RiskPriority,
} from "../types/risk";

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export const riskService = {
  // Search & CRUD
  getAllRisks: async (params?: {
    search?: string;
    categoryId?: string;
    status?: RiskStatus;
    priority?: RiskPriority;
    projectId?: string;
    ownerId?: string;
    page?: number;
    size?: number;
  }) => {
    const res = await axiosInstance.get<ApiResponse<PageResponse<RiskResponse>>>("/api/v1/risks", { params });
    return res.data;
  },

  getCategories: async () => {
    const res = await axiosInstance.get<ApiResponse<RiskCategory[]>>("/api/v1/risks/categories");
    return res.data;
  },

  getRiskById: async (id: string) => {
    const res = await axiosInstance.get<ApiResponse<RiskResponse>>(`/api/v1/risks/${id}`);
    return res.data;
  },

  createRisk: async (data: any) => {
    const res = await axiosInstance.post<ApiResponse<RiskResponse>>("/api/v1/risks", data);
    return res.data;
  },

  updateRisk: async (id: string, data: any) => {
    const res = await axiosInstance.put<ApiResponse<RiskResponse>>(`/api/v1/risks/${id}`, data);
    return res.data;
  },

  updateRiskStatus: async (id: string, status: RiskStatus, reason?: string) => {
    const res = await axiosInstance.patch<ApiResponse<RiskResponse>>(`/api/v1/risks/${id}/status`, { status, reason });
    return res.data;
  },

  reopenRisk: async (id: string, reason?: string) => {
    const res = await axiosInstance.post<ApiResponse<RiskResponse>>(`/api/v1/risks/${id}/reopen`, null, { params: { reason } });
    return res.data;
  },

  updateRiskOwner: async (id: string, ownerId: string) => {
    const res = await axiosInstance.patch<ApiResponse<RiskResponse>>(`/api/v1/risks/${id}/owner`, { ownerId });
    return res.data;
  },

  deleteRisk: async (id: string) => {
    const res = await axiosInstance.delete<ApiResponse<void>>(`/api/v1/risks/${id}`);
    return res.data;
  },

  // Dashboard & Heatmap
  getDashboardKpis: async () => {
    const res = await axiosInstance.get<ApiResponse<RiskDashboardKpis>>("/api/v1/risks/dashboard/kpis");
    return res.data;
  },

  getHeatmapMatrix: async () => {
    const res = await axiosInstance.get<ApiResponse<RiskHeatmapResponse>>("/api/v1/risks/dashboard/heatmap");
    return res.data;
  },

  // Mitigations
  addMitigation: async (riskId: string, data: any) => {
    const res = await axiosInstance.post<ApiResponse<RiskMitigationResponse>>(`/api/v1/risks/${riskId}/mitigations`, data);
    return res.data;
  },

  getMitigations: async (riskId: string) => {
    const res = await axiosInstance.get<ApiResponse<RiskMitigationResponse[]>>(`/api/v1/risks/${riskId}/mitigations`);
    return res.data;
  },

  // Reviews
  addReview: async (riskId: string, data: any) => {
    const res = await axiosInstance.post<ApiResponse<RiskReviewResponse>>(`/api/v1/risks/${riskId}/reviews`, data);
    return res.data;
  },

  getReviews: async (riskId: string) => {
    const res = await axiosInstance.get<ApiResponse<RiskReviewResponse[]>>(`/api/v1/risks/${riskId}/reviews`);
    return res.data;
  },

  // Export
  exportCsvUrl: () => {
    return `${axiosInstance.defaults.baseURL || ""}/api/v1/risks/reports/export/csv`;
  },
};
