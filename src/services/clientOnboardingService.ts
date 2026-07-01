import axiosInstance from "../api/axiosConfig";

export type OnboardingStatus =
  | "PENDING"
  | "IN_PROGRESS"
  | "WAITING_FOR_CLIENT"
  | "READY_FOR_PROJECT"
  | "COMPLETED"
  | "CANCELLED";

export type OnboardingPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface ClientOnboardingSummaryResponse {
  id: string;
  onboardingNumber: string;
  organizationName?: string;
  purchaseOrderNumber?: string;
  assignedManagerName?: string;
  status: OnboardingStatus;
  priority: OnboardingPriority;
  startDate?: string;
  expectedCompletionDate?: string;
  kickoffMeetingDate?: string;
  active: boolean;
}

export interface ClientOnboardingResponse {
  id: string;
  onboardingNumber: string;
  organizationId: string;
  organizationName?: string;
  purchaseOrderId: string;
  purchaseOrderNumber?: string;
  assignedManagerId?: string;
  assignedManagerName?: string;
  status: OnboardingStatus;
  priority: OnboardingPriority;
  startDate?: string;
  expectedCompletionDate?: string;
  actualCompletionDate?: string;
  kickoffMeetingDate?: string;
  notes?: string;
  active: boolean;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClientOnboardingPageResponse {
  content: ClientOnboardingSummaryResponse[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export interface ClientOnboardingCreateRequest {
  onboardingNumber: string;
  organizationId: string;
  purchaseOrderId: string;
  assignedManagerId?: string;
  status?: OnboardingStatus;
  priority?: OnboardingPriority;
  startDate?: string;
  expectedCompletionDate?: string;
  actualCompletionDate?: string;
  kickoffMeetingDate?: string;
  notes?: string;
  active?: boolean;
}

export interface ClientOnboardingUpdateRequest extends Partial<ClientOnboardingCreateRequest> {}

export const getClientOnboardings = async (
  page = 0,
  size = 10,
  search?: string,
  status?: string,
  organizationId?: string,
  purchaseOrderId?: string,
  assignedManagerId?: string,
  active?: boolean
): Promise<ClientOnboardingPageResponse> => {
  const params: Record<string, string | number | boolean> = { page, size };
  if (search) params.search = search;
  if (status) params.status = status;
  if (organizationId) params.organizationId = organizationId;
  if (purchaseOrderId) params.purchaseOrderId = purchaseOrderId;
  if (assignedManagerId) params.assignedManagerId = assignedManagerId;
  if (active !== undefined) params.active = active;

  const response = await axiosInstance.get("/api/client-onboardings", { params });
  return response.data.data;
};

export const getClientOnboardingById = async (id: string): Promise<ClientOnboardingResponse> => {
  const response = await axiosInstance.get(`/api/client-onboardings/${id}`);
  return response.data.data;
};

export const createClientOnboarding = async (data: ClientOnboardingCreateRequest): Promise<ClientOnboardingResponse> => {
  const response = await axiosInstance.post("/api/client-onboardings", data);
  return response.data.data;
};

export const updateClientOnboarding = async (id: string, data: ClientOnboardingUpdateRequest): Promise<ClientOnboardingResponse> => {
  const response = await axiosInstance.put(`/api/client-onboardings/${id}`, data);
  return response.data.data;
};

export const deleteClientOnboarding = async (id: string): Promise<void> => {
  await axiosInstance.delete(`/api/client-onboardings/${id}`);
};

export const updateClientOnboardingStatus = async (id: string, status: OnboardingStatus): Promise<ClientOnboardingResponse> => {
  const response = await axiosInstance.patch(`/api/client-onboardings/${id}/status`, null, { params: { status } });
  return response.data.data;
};

export const assignClientOnboardingManager = async (id: string, managerId: string): Promise<ClientOnboardingResponse> => {
  const response = await axiosInstance.patch(`/api/client-onboardings/${id}/assign-manager`, null, { params: { managerId } });
  return response.data.data;
};

export const completeClientOnboarding = async (id: string): Promise<ClientOnboardingResponse> => {
  const response = await axiosInstance.patch(`/api/client-onboardings/${id}/complete`);
  return response.data.data;
};

export const cancelClientOnboarding = async (id: string): Promise<ClientOnboardingResponse> => {
  const response = await axiosInstance.patch(`/api/client-onboardings/${id}/cancel`);
  return response.data.data;
};
