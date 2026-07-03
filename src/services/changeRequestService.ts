import axiosInstance from "../api/axiosConfig";

export type ChangeRequestStatus = "DRAFT" | "SUBMITTED" | "IN_ASSESSMENT" | "CLARIFICATION_REQUESTED" | "APPROVED" | "REJECTED";
export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface ChangeImpact {
  financialDelta: number;
  hardwareCost: number;
  laborCost: number;
  licenseCost: number;
  timelineDeltaDays: number;
  requiredResources?: string;
  resourceDelta: number;
  securityImpact?: string;
  riskAssessment?: string;
  riskLevel: RiskLevel;
}

export interface DocumentVersion {
  id: string;
  changeRequestId: string;
  projectDocumentId?: string;
  documentName: string;
  versionNumber: string;
  updatedDate?: string;
  updatedBy?: string;
  changeReason?: string;
  tags: string[];
  downloadUrl: string;
}

export interface TimelineEntry {
  action: string;
  actorName?: string;
  details?: string;
  createdAt?: string;
}

export interface InvoiceRevision {
  id: string;
  originalInvoiceId?: string;
  revisedInvoiceId?: string;
  revisionNumber: string;
  originalInvoiceNumber?: string;
  revisedInvoiceNumber?: string;
  financialDelta: number;
  revisedTotal: number;
  previewNote?: string;
}

export interface ChangeRequest {
  id: string;
  requestNumber: string;
  projectId: string;
  projectName: string;
  projectNumber: string;
  organizationId: string;
  organizationName: string;
  requestedByName?: string;
  sourceInvoiceId?: string;
  title: string;
  summary?: string;
  requestedChanges?: string;
  status: ChangeRequestStatus;
  requestedDate?: string;
  approvalRequiredBy?: string;
  impact?: ChangeImpact;
  documentVersions: DocumentVersion[];
  timeline: TimelineEntry[];
  invoiceRevisions: InvoiceRevision[];
  createdAt?: string;
  updatedAt?: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export interface ChangeRequestPayload {
  projectId: string;
  sourceInvoiceId?: string;
  title: string;
  summary?: string;
  requestedChanges?: string;
  status?: ChangeRequestStatus;
  requestedDate?: string;
  approvalRequiredBy?: string;
  impact?: Partial<ChangeImpact>;
}

export const getChangeRequests = async (
  page = 0,
  size = 10,
  search?: string,
  status?: ChangeRequestStatus,
  projectId?: string,
  organizationId?: string,
  sortBy = "createdAt",
  direction = "desc"
): Promise<PageResponse<ChangeRequest>> => {
  const response = await axiosInstance.get("/api/change-requests", {
    params: { page, size, search, status, projectId, organizationId, sortBy, direction },
  });
  return response.data.data;
};

export const getChangeRequest = async (id: string): Promise<ChangeRequest> => {
  const response = await axiosInstance.get(`/api/change-requests/${id}`);
  return response.data.data;
};

export const createChangeRequest = async (data: ChangeRequestPayload): Promise<ChangeRequest> => {
  const response = await axiosInstance.post("/api/change-requests", data);
  return response.data.data;
};

export const updateChangeRequest = async (id: string, data: ChangeRequestPayload): Promise<ChangeRequest> => {
  const response = await axiosInstance.put(`/api/change-requests/${id}`, data);
  return response.data.data;
};

export const approveChangeRequest = async (id: string, comments?: string): Promise<ChangeRequest> => {
  const response = await axiosInstance.post(`/api/change-requests/${id}/approve`, { comments });
  return response.data.data;
};

export const rejectChangeRequest = async (id: string, comments?: string): Promise<ChangeRequest> => {
  const response = await axiosInstance.post(`/api/change-requests/${id}/reject`, { comments });
  return response.data.data;
};

export const requestClarification = async (id: string, comments?: string): Promise<ChangeRequest> => {
  const response = await axiosInstance.post(`/api/change-requests/${id}/clarification`, { comments });
  return response.data.data;
};

export const addDocumentVersion = async (
  changeRequestId: string,
  data: { projectDocumentId?: string; documentName: string; versionNumber?: string; changeReason?: string; tags?: string },
  file?: File
): Promise<DocumentVersion> => {
  const formData = new FormData();
  Object.entries(data).forEach(([key, value]) => value && formData.append(key, value));
  if (file) formData.append("file", file);
  const response = await axiosInstance.post(`/api/change-requests/${changeRequestId}/document-versions`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data.data;
};

export const getDocumentVersions = async (changeRequestId: string): Promise<DocumentVersion[]> => {
  const response = await axiosInstance.get(`/api/change-requests/${changeRequestId}/document-versions`);
  return response.data.data;
};

export const getDocumentDownloadUrl = (version: DocumentVersion) =>
  `${axiosInstance.defaults.baseURL}${version.downloadUrl}`;
