import axiosInstance from "../api/axiosConfig";

export type ProposalStatus =
  | "DRAFT"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "SUBMITTED"
  | "REVISED"
  | "ACCEPTED"
  | "REJECTED"
  | "WON"
  | "LOST";

export interface ProposalResponse {
  id: string;
  proposalCode: string;
  proposalName: string;
  opportunityId: string;
  opportunityName?: string;
  organizationId?: string;       // resolved through opportunity → organization
  organizationName?: string;
  filePath?: string;
  fileName?: string;
  totalValue?: number;
  currency?: string;
  expiryDate?: string;
  version: string;
  status: ProposalStatus;
  amendmentNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProposalPageResponse {
  content: ProposalResponse[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export interface ProposalCreateRequest {
  opportunityId: string;
  proposalName: string;
  totalValue?: number;
  expiryDate?: string;
  amendmentNotes?: string;
}

export interface OpportunityProposalGroupResponse {
  opportunityId: string;
  opportunityName: string;
  organizationName: string;
  proposals: ProposalResponse[];
}

export const getGroupedProposals = async (): Promise<OpportunityProposalGroupResponse[]> => {
  const response = await axiosInstance.get("/api/proposals/grouped");
  return response.data.data;
};

export const getProposals = async (
  page = 0,
  size = 20,
  search?: string,
  status?: string,
  opportunityId?: string,
  sortBy = "createdAt",
  direction = "desc"
): Promise<ProposalPageResponse> => {
  const params: Record<string, string | number> = { page, size, sortBy, direction };
  if (search) params.search = search;
  if (status) params.status = status;
  if (opportunityId) params.opportunityId = opportunityId;

  const response = await axiosInstance.get("/api/proposals", { params });
  return response.data.data;
};

export const getProposalById = async (id: string): Promise<ProposalResponse> => {
  const response = await axiosInstance.get(`/api/proposals/${id}`);
  return response.data.data;
};

export const getProposalsByOpportunity = async (opportunityId: string): Promise<ProposalResponse[]> => {
  const response = await axiosInstance.get(`/api/proposals/opportunity/${opportunityId}`);
  return response.data.data;
};

export const getPipelineValue = async (): Promise<{ success: boolean; data: number }> => {
  const response = await axiosInstance.get("/api/proposals/stats/pipeline");
  return response.data;
};

/**
 * Creates a new proposal using multipart/form-data.
 */
export const createProposal = async (data: ProposalCreateRequest, file?: File): Promise<ProposalResponse> => {
  const formData = new FormData();
  formData.append("data", JSON.stringify(data));
  if (file) {
    formData.append("file", file);
  }

  const response = await axiosInstance.post("/api/proposals", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data.data;
};

export const updateProposalStatus = async (
  id: string,
  data: { status?: ProposalStatus; amendmentNotes?: string }
): Promise<ProposalResponse> => {
  const response = await axiosInstance.patch(`/api/proposals/${id}`, data);
  return response.data.data;
};

export const deleteProposal = async (id: string): Promise<void> => {
  await axiosInstance.delete(`/api/proposals/${id}`);
};

/**
 * Secure PDF Blob Fetching Logic.
 * Fetches the PDF file using Axios (so JWT is included),
 * converts to blob, and returns a local object URL.
 */
export const getProposalFileBlobUrl = async (id: string): Promise<string> => {
  const response = await axiosInstance.get(`/api/proposals/${id}/file`, {
    responseType: "blob",
  });
  const blob = new Blob([response.data], { type: "application/pdf" });
  return URL.createObjectURL(blob);
};
