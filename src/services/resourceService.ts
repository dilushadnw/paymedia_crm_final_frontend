import axiosInstance from "../api/axiosConfig";
import type {
  ResourceProfileResponse,
  ResourceProfileSummaryResponse,
  ResourceStatsResponse,
  CapacityOverviewResponse,
  BenchResourceResponse,
  ResourceAllocationResponse,
  ResourceRequestResponse,
  CandidateMatchResponse,
  SkillCategory,
  Skill,
  ResourceStatus,
  AllocationStatus,
  RequestStatus,
} from "../types/resource";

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

export const resourceService = {
  // Profiles
  getAllProfiles: async (
    params?: { departmentId?: string; status?: ResourceStatus; isBillable?: boolean; page?: number; size?: number }
  ) => {
    const res = await axiosInstance.get<ApiResponse<PageResponse<ResourceProfileSummaryResponse>>>("/api/resources", { params });
    return res.data;
  },

  getProfileById: async (id: string) => {
    const res = await axiosInstance.get<ApiResponse<ResourceProfileResponse>>(`/api/resources/${id}`);
    return res.data;
  },

  createProfile: async (data: any) => {
    const res = await axiosInstance.post<ApiResponse<ResourceProfileResponse>>("/api/resources", data);
    return res.data;
  },

  updateProfile: async (id: string, data: any) => {
    const res = await axiosInstance.put<ApiResponse<ResourceProfileResponse>>(`/api/resources/${id}`, data);
    return res.data;
  },

  deleteProfile: async (id: string) => {
    const res = await axiosInstance.delete<ApiResponse<void>>(`/api/resources/${id}`);
    return res.data;
  },

  getDashboardStats: async () => {
    const res = await axiosInstance.get<ApiResponse<ResourceStatsResponse>>("/api/resources/dashboard/kpis");
    return res.data;
  },

  getBenchResources: async () => {
    const res = await axiosInstance.get<ApiResponse<BenchResourceResponse[]>>("/api/resources/bench");
    return res.data;
  },

  // Capacity Planning
  getCapacityOverview: async () => {
    const res = await axiosInstance.get<ApiResponse<CapacityOverviewResponse>>("/api/capacity-planning/overview");
    return res.data;
  },

  // Allocations
  getAllocationsByProject: async (projectId: string, status?: AllocationStatus) => {
    const res = await axiosInstance.get<ApiResponse<PageResponse<ResourceAllocationResponse>>>(`/api/resource-allocations/project/${projectId}`, {
      params: { status },
    });
    return res.data;
  },

  createAllocation: async (data: any) => {
    const res = await axiosInstance.post<ApiResponse<ResourceAllocationResponse>>("/api/resource-allocations", data);
    return res.data;
  },

  releaseAllocation: async (id: string, reason?: string) => {
    const res = await axiosInstance.post<ApiResponse<void>>(`/api/resource-allocations/${id}/release`, null, { params: { reason } });
    return res.data;
  },

  // Requests
  getAllRequests: async (status?: RequestStatus) => {
    const res = await axiosInstance.get<ApiResponse<PageResponse<ResourceRequestResponse>>>("/api/resource-requests", { params: { status } });
    return res.data;
  },

  createRequest: async (data: any) => {
    const res = await axiosInstance.post<ApiResponse<ResourceRequestResponse>>("/api/resource-requests", data);
    return res.data;
  },

  getRankedCandidates: async (requestId: string) => {
    const res = await axiosInstance.get<ApiResponse<CandidateMatchResponse[]>>(`/api/resource-requests/${requestId}/candidates`);
    return res.data;
  },

  approveRequest: async (requestId: string, approvalData: any) => {
    const res = await axiosInstance.post<ApiResponse<ResourceRequestResponse>>(`/api/resource-requests/${requestId}/approve`, approvalData);
    return res.data;
  },

  rejectRequest: async (requestId: string, remarks?: string) => {
    const res = await axiosInstance.post<ApiResponse<ResourceRequestResponse>>(`/api/resource-requests/${requestId}/reject`, null, { params: { remarks } });
    return res.data;
  },

  // Skills
  getAllSkillCategories: async () => {
    const res = await axiosInstance.get<ApiResponse<SkillCategory[]>>("/api/skills/categories");
    return res.data;
  },

  getAllSkills: async () => {
    const res = await axiosInstance.get<ApiResponse<Skill[]>>("/api/skills");
    return res.data;
  },
};
