import axiosInstance from "../api/axiosConfig";

export type ProjectStatus = "PLANNED" | "ACTIVE" | "ON_HOLD" | "COMPLETED" | "CANCELLED";
export type DocumentType = "KICKOFF_DOCUMENT" | "PROJECT_PLAN" | "PAYMENT_PLAN" | "SOFTWARE_REQUIREMENTS_SPECIFICATION" | "TECHNICAL_ARCHITECTURE" | "UAT_PLAN" | "UAT_SIGN_OFF" | "GO_LIVE_DOCUMENT" | "HANDOVER_DOCUMENT" | "PROJECT_COMPLETION_REPORT";
export type DocumentStatus = "NOT_STARTED" | "DRAFT" | "IN_REVIEW" | "APPROVED" | "SUPERSEDED";
export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface ProjectSummaryResponse {
  id: string;
  projectNumber: string;
  projectName: string;
  organizationName?: string;
  organizationId?: string;
  clientOnboardingNumber?: string;
  purchaseOrderNumber?: string;
  projectManagerName?: string;
  startDate?: string;
  targetCompletionDate?: string;
  status: ProjectStatus;
  active: boolean;
}

export interface ProjectResponse {
  id: string;
  projectNumber: string;
  projectName: string;
  organizationId: string;
  organizationName?: string;
  opportunityId?: string;
  opportunityName?: string;
  proposalId?: string;
  clientOnboardingId?: string;
  clientOnboardingNumber?: string;
  agreementId?: string;
  agreementCode?: string;
  purchaseOrderId?: string;
  purchaseOrderNumber?: string;
  purchaseOrderAmount?: number;
  purchaseOrderCurrency?: string;
  projectManagerId?: string;
  projectManagerName?: string;
  startDate?: string;
  targetCompletionDate?: string;
  actualCompletionDate?: string;
  status: ProjectStatus;
  description?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectRequest {
  projectNumber: string;
  projectName: string;
  organizationId: string;
  opportunityId: string;
  proposalId?: string;           // set when created from a Won proposal
  clientOnboardingId?: string;
  agreementId?: string;
  purchaseOrderId?: string;
  projectManagerId?: string;
  startDate?: string;
  targetCompletionDate?: string;
  actualCompletionDate?: string;
  status?: ProjectStatus;
  description?: string;
  active?: boolean;
}

export interface ProjectDocumentResponse {
  id: string;
  projectId: string;
  projectName?: string;
  documentType: DocumentType;
  title: string;
  description?: string;
  currentVersion: number;
  status: DocumentStatus;
  approvalStatus: ApprovalStatus;
  active: boolean;
  latestFilePath?: string;
}

export interface ProjectDocumentRequest {
  projectId: string;
  documentType: DocumentType;
  title: string;
  description?: string;
  status?: DocumentStatus;
  approvalStatus?: ApprovalStatus;
  active?: boolean;
}

export interface DocumentVersionResponse {
  id: string;
  projectDocumentId: string;
  versionNumber: number;
  uploadedFile?: string;
  uploadedByName?: string;
  uploadedDate?: string;
  comments?: string;
  changeSummary?: string;
}

export interface DocumentCommentResponse {
  id: string;
  projectDocumentId: string;
  userName?: string;
  comment: string;
  createdAt: string;
}

export interface ProjectPageResponse {
  content: ProjectSummaryResponse[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export const getProjects = async (
  page = 0,
  size = 10,
  search?: string,
  status?: string,
  organizationId?: string,
  projectManagerId?: string,
  active?: boolean
): Promise<ProjectPageResponse> => {
  const params: Record<string, string | number | boolean> = { page, size };
  if (search) params.search = search;
  if (status) params.status = status;
  if (organizationId) params.organizationId = organizationId;
  if (projectManagerId) params.projectManagerId = projectManagerId;
  if (active !== undefined) params.active = active;
  const response = await axiosInstance.get("/api/projects", { params });
  return response.data.data;
};

export const getProjectById = async (id: string): Promise<ProjectResponse> => {
  const response = await axiosInstance.get(`/api/projects/${id}`);
  return response.data.data;
};

export const getProjectByProposalId = async (proposalId: string): Promise<ProjectResponse | null> => {
  try {
    const response = await axiosInstance.get(`/api/projects/by-proposal/${proposalId}`);
    return response.data.data ?? null;
  } catch {
    return null;
  }
};

export const getProjectByOpportunityId = async (opportunityId: string): Promise<ProjectResponse | null> => {
  try {
    const response = await axiosInstance.get(`/api/projects/by-opportunity/${opportunityId}`);
    return response.data.data ?? null;
  } catch {
    return null;
  }
};

export const createProject = async (data: ProjectRequest): Promise<ProjectResponse> => {
  const response = await axiosInstance.post("/api/projects", data);
  return response.data.data;
};

export const updateProject = async (id: string, data: ProjectRequest): Promise<ProjectResponse> => {
  const response = await axiosInstance.put(`/api/projects/${id}`, data);
  return response.data.data;
};

export const updateProjectStatus = async (id: string, status: ProjectStatus): Promise<ProjectResponse> => {
  const response = await axiosInstance.patch(`/api/projects/${id}/status`, { status });
  return response.data.data;
};

export const archiveProject = async (id: string): Promise<ProjectResponse> => {
  const response = await axiosInstance.patch(`/api/projects/${id}/archive`);
  return response.data.data;
};

/** Attach (or replace) an Agreement and/or Purchase Order on an existing project.
 *  Sends a partial PUT – only the provided fields are updated. */
export const attachLegalDocuments = async (
  id: string,
  data: { agreementId?: string; purchaseOrderId?: string }
): Promise<ProjectResponse> => {
  const response = await axiosInstance.put(`/api/projects/${id}`, data);
  return response.data.data;
};

export const getProjectDocuments = async (
  projectId?: string,
  documentType?: string,
  status?: string,
  approvalStatus?: string,
  search?: string,
  page = 0,
  size = 20
) => {
  const params: Record<string, string | number> = { page, size };
  if (projectId) params.projectId = projectId;
  if (documentType) params.documentType = documentType;
  if (status) params.status = status;
  if (approvalStatus) params.approvalStatus = approvalStatus;
  if (search) params.search = search;
  const response = await axiosInstance.get("/api/projects/documents", { params });
  return response.data.data;
};

export const createProjectDocument = async (data: ProjectDocumentRequest): Promise<ProjectDocumentResponse> => {
  const response = await axiosInstance.post("/api/projects/documents", data);
  return response.data.data;
};

export const uploadProjectDocumentVersion = async (documentId: string, file: File): Promise<DocumentVersionResponse> => {
  const formData = new FormData();
  formData.append("file", file);
  const response = await axiosInstance.post(`/api/projects/documents/${documentId}/upload`, formData, { headers: { "Content-Type": "multipart/form-data" } });
  return response.data.data;
};

export const uploadProjectDocument = async (projectId: string, documentType: string, file: File): Promise<ProjectDocumentResponse> => {
  const formData = new FormData();
  formData.append("file", file);
  const response = await axiosInstance.post(`/api/projects/${projectId}/documents/${documentType}/upload`, formData, { headers: { "Content-Type": "multipart/form-data" } });
  return response.data.data;
};

export const updateProjectDocument = async (
  projectId: string,
  documentId: string,
  status?: string,
  file?: File,
  docType?: string,
  title?: string
): Promise<ProjectDocumentResponse> => {
  // If a file is provided, use multipart PUT (new no-overwrite versioning endpoint)
  if (file) {
    const formData = new FormData();
    if (status) formData.append("status", status);
    formData.append("file", file);
    const response = await axiosInstance.put(
      `/api/projects/${projectId}/documents/${documentId}`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    return response.data.data;
  }
  // Status-only update: use existing JSON endpoint
  const response = await axiosInstance.put(`/api/projects/documents/${documentId}`, {
    projectId,
    documentType: docType,
    title: title || "Document",
    status,
  });
  return response.data.data;
};

export const approveProjectDocument = async (documentId: string): Promise<ProjectDocumentResponse> => {
  const response = await axiosInstance.patch(`/api/projects/documents/${documentId}/approve`);
  return response.data.data;
};

export const rejectProjectDocument = async (documentId: string): Promise<ProjectDocumentResponse> => {
  const response = await axiosInstance.patch(`/api/projects/documents/${documentId}/reject`);
  return response.data.data;
};

export const addProjectDocumentComment = async (documentId: string, comment: string): Promise<DocumentCommentResponse> => {
  const response = await axiosInstance.post(`/api/projects/documents/${documentId}/comments`, { comment });
  return response.data.data;
};

export const getProjectDocumentHistory = async (documentId: string): Promise<DocumentVersionResponse[]> => {
  const response = await axiosInstance.get(`/api/projects/documents/${documentId}/history`);
  return response.data.data;
};

export const getProjectDocumentComments = async (documentId: string): Promise<DocumentCommentResponse[]> => {
  const response = await axiosInstance.get(`/api/projects/documents/${documentId}/comments`);
  return response.data.data;
};

export const getDocumentByType = async (projectId: string, documentType: string): Promise<ProjectDocumentResponse> => {
  const response = await axiosInstance.get(`/api/projects/${projectId}/documents/${documentType}`);
  return response.data.data;
};

export const uploadNewVersion = async (projectId: string, documentType: string, file: File): Promise<DocumentVersionResponse> => {
  const formData = new FormData();
  formData.append("file", file);
  const response = await axiosInstance.post(`/api/projects/${projectId}/documents/${documentType}/versions`, formData, {
    headers: { "Content-Type": "multipart/form-data" }
  });
  return response.data.data;
};

export const updateDocumentStatus = async (projectId: string, documentType: string, status: string): Promise<ProjectDocumentResponse> => {
  const response = await axiosInstance.put(`/api/projects/${projectId}/documents/${documentType}/status`, null, {
    params: { status }
  });
  return response.data.data;
};

export const getDocumentVersionFileBlobUrl = async (versionId: string): Promise<string> => {
  const response = await axiosInstance.get(`/api/projects/documents/versions/${versionId}/download`, {
    responseType: "blob",
  });
  const blob = new Blob([response.data], { type: "application/pdf" });
  return URL.createObjectURL(blob);
};
