import axiosInstance from "../api/axiosConfig";

// ── Types ─────────────────────────────────────────────────────────────────────

export type OpportunityStage =
  | "QUALIFICATION"
  | "PROPOSAL_IN_PROGRESS"
  | "PROPOSAL_SENT"
  | "NEGOTIATION"
  | "CLOSED_WON"
  | "CLOSED_LOST";

export interface OpportunityResponse {
  id: string;
  opportunityName: string;
  projectType?: string;
  description?: string;
  organizationId?: string;
  organizationName?: string;
  currency: string;
  targetValue?: number;
  expectedCloseDate?: string;
  assignedOwnerId?: string;
  ownerName?: string;
  leadId?: string;           // null for directly-created opportunities
  stage: OpportunityStage;
  createdAt: string;
  updatedAt: string;
}

export interface OpportunityPageResponse {
  content: OpportunityResponse[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export interface OpportunityCreateRequest {
  opportunityName: string;
  projectType?: string;
  description?: string;
  organizationId?: string;
  currency: string;
  targetValue?: number;
  expectedCloseDate?: string;   // "yyyy-MM-dd"
  ownerId?: string;
}

export interface OpportunityUpdateRequest extends Partial<OpportunityCreateRequest> {
  stage?: OpportunityStage;
}

/**
 * Only 4 fields — the backend auto-fetches organizationId, projectType, ownerId from the lead.
 */
export interface LeadConvertRequest {
  opportunityName: string;
  currency: string;
  targetValue?: number;
  expectedCloseDate?: string;   // "yyyy-MM-dd"
}

// ── API Functions ─────────────────────────────────────────────────────────────

export const getOpportunities = async (
  page = 0,
  size = 50,
  search?: string,
  stage?: string,
  ownerId?: string,
  sortBy = "createdAt",
  direction = "desc"
): Promise<OpportunityPageResponse> => {
  const params: Record<string, string | number> = { page, size, sortBy, direction };
  if (search)  params.search  = search;
  if (stage)   params.stage   = stage;
  if (ownerId) params.ownerId = ownerId;

  const response = await axiosInstance.get("/api/opportunities", { params });
  return response.data;
};

export const getOpportunityById = async (id: string): Promise<OpportunityResponse> => {
  const response = await axiosInstance.get(`/api/opportunities/${id}`);
  return response.data;
};

export const createOpportunity = async (
  data: OpportunityCreateRequest
): Promise<OpportunityResponse> => {
  const response = await axiosInstance.post("/api/opportunities", data);
  return response.data;
};

export const updateOpportunityStage = async (
  id: string,
  stage: OpportunityStage
): Promise<OpportunityResponse> => {
  const response = await axiosInstance.patch(`/api/opportunities/${id}/stage`, { stage });
  return response.data;
};

export const updateOpportunity = async (
  id: string,
  data: OpportunityUpdateRequest
): Promise<OpportunityResponse> => {
  const response = await axiosInstance.put(`/api/opportunities/${id}`, data);
  return response.data;
};

export const deleteOpportunity = async (id: string): Promise<void> => {
  await axiosInstance.delete(`/api/opportunities/${id}`);
};

/**
 * Converts a lead to an opportunity.
 * Only 4 user-provided fields needed — backend auto-fetches org/projectType/owner from lead.
 */
export const convertLeadToOpportunity = async (
  leadId: string,
  data: LeadConvertRequest
): Promise<{ success: boolean; message: string; data: OpportunityResponse }> => {
  const response = await axiosInstance.post(`/api/leads/${leadId}/convert`, data);
  return response.data;
};
