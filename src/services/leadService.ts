import axiosInstance from "../api/axiosConfig";

// ── Types ─────────────────────────────────────────────────────────────────────

export type LeadStage =
  | "NEW"
  | "QUALIFIED"
  | "IN_DISCUSSION"
  | "PROPOSAL_SENT"
  | "WON"
  | "LOST"
  | "DORMANT";

export type LeadScore = "HOT" | "WARM" | "COLD";
export type LeadSource = "INBOUND" | "REFERRAL" | "EVENT" | "OUTBOUND" | "TENDER" | "PARTNERSHIP";

export interface LeadResponse {
  id: string;
  organizationId?: string;
  organizationName?: string;
  fullName: string;
  contactPersonName?: string;
  email?: string;
  phoneNumber?: string;
  leadStage: LeadStage;
  score?: LeadScore;
  source?: LeadSource;
  ownerId?: string;
  ownerName?: string;
  estimatedValue?: number;
  lostReason?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LeadPageResponse {
  content: LeadResponse[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export interface LeadCreateRequest {
  fullName: string;
  contactPersonName?: string;
  email?: string;
  phoneNumber?: string;
  organizationId?: string;
  leadStage?: LeadStage;
  score?: LeadScore;
  source?: LeadSource;
  ownerId?: string;
  estimatedValue?: number;
  lostReason?: string;
  notes?: string;
}

export interface LeadUpdateRequest extends Partial<LeadCreateRequest> {}

export interface LeadMarkAsLostRequest {
  lostReason: string;
}

export interface LeadStatsResponse {
  totalLeads: number;
  hotLeads: number;
  warmLeads: number;
  coldLeads: number;
  wonLeads: number;
  lostLeads: number;
  newLeads: number;
}

// ── API Functions ─────────────────────────────────────────────────────────────

export const getLeads = async (
  page = 0,
  size = 10,
  search?: string,
  leadStage?: string,
  score?: string,
  ownerId?: string,
  sortBy = "createdAt",
  direction = "desc"
): Promise<LeadPageResponse> => {
  const params: Record<string, string | number> = { page, size, sortBy, direction };
  if (search)    params.search    = search;
  if (leadStage) params.leadStage = leadStage;
  if (score)     params.score     = score;
  if (ownerId)   params.ownerId   = ownerId;

  const response = await axiosInstance.get("/api/leads", { params });
  return response.data;
};

export const getLeadById = async (id: string): Promise<LeadResponse> => {
  const response = await axiosInstance.get(`/api/leads/${id}`);
  return response.data;
};

export const getLeadStats = async (): Promise<LeadStatsResponse> => {
  const response = await axiosInstance.get("/api/leads/stats");
  return response.data;
};

export const createLead = async (
  lead: LeadCreateRequest
): Promise<LeadResponse> => {
  const response = await axiosInstance.post("/api/leads", lead);
  return response.data;
};

export const updateLead = async (
  id: string,
  lead: LeadUpdateRequest
): Promise<LeadResponse> => {
  const response = await axiosInstance.put(`/api/leads/${id}`, lead);
  return response.data;
};

export const markLeadAsLost = async (
  id: string,
  lostReason: string
): Promise<LeadResponse> => {
  const response = await axiosInstance.patch(`/api/leads/${id}/mark-as-lost`, {
    lostReason,
  } as LeadMarkAsLostRequest);
  return response.data;
};

export const convertLeadToOpportunity = async (
  id: string
): Promise<{ success: boolean; message: string; data: LeadResponse }> => {
  const response = await axiosInstance.post(`/api/leads/${id}/convert`, {
    opportunityName: "Converted Opportunity",
    currency: "USD",
  });
  return response.data;
};

export const deleteLead = async (id: string): Promise<void> => {
  await axiosInstance.delete(`/api/leads/${id}`);
};
