import axiosInstance from "../api/axiosConfig";

export type AgreementType = "MSA" | "NDA" | "SLA" | "PARTNER" | "OTHER";
export type AgreementStatus = "DRAFT" | "ACTIVE" | "UNDER_LEGAL_REVIEW" | "EXPIRED" | "TERMINATED";

export interface AgreementResponse {
  id: string;
  agreementCode: string;
  agreementTitle: string;
  agreementType: AgreementType;
  opportunityId?: string;
  opportunityName?: string;
  organizationId?: string;
  organizationName?: string;
  proposalId?: string;
  proposalCode?: string;
  projectId?: string;
  projectName?: string;
  effectiveDate: string;
  expirationDate?: string;
  autoRenewal: boolean;
  filePath?: string;
  fileName?: string;
  fileUrl?: string;
  amendmentNotes?: string;
  status: AgreementStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AgreementPageResponse {
  content: AgreementResponse[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export interface AgreementCreateRequest {
  agreementTitle: string;
  agreementType: AgreementType;
  opportunityId?: string;
  organizationId?: string;
  proposalId?: string;
  projectId?: string;
  effectiveDate: string;
  expirationDate?: string;
  autoRenewal: boolean;
  amendmentNotes?: string;
  status?: AgreementStatus;
}

export const getAgreements = async (
  page = 0,
  size = 20,
  search?: string,
  type?: string,
  status?: string,
  projectId?: string
): Promise<AgreementPageResponse> => {
  const params: Record<string, string | number> = { page, size };
  if (search) params.search = search;
  if (type) params.type = type;
  if (status) params.status = status;
  if (projectId) params.projectId = projectId;

  const response = await axiosInstance.get("/api/agreements", { params });
  return response.data.data;
};

export const getWonOpportunities = async (): Promise<any[]> => {
  const response = await axiosInstance.get("/api/agreements/won-opportunities");
  return response.data.data;
};

export const getAgreementById = async (id: string): Promise<AgreementResponse> => {
  const response = await axiosInstance.get(`/api/agreements/${id}`);
  return response.data.data;
};

export const createAgreement = async (
  data: AgreementCreateRequest,
  file?: File
): Promise<AgreementResponse> => {
  const formData = new FormData();
  formData.append("data", JSON.stringify(data));
  if (file) {
    formData.append("file", file);
  }

  const response = await axiosInstance.post("/api/agreements", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data.data;
};

export const updateAgreementStatus = async (
  id: string,
  data: { status?: AgreementStatus; amendmentNotes?: string }
): Promise<AgreementResponse> => {
  const response = await axiosInstance.patch(`/api/agreements/${id}`, data);
  return response.data.data;
};

export const getAgreementFileBlobUrl = async (id: string): Promise<string> => {
  const response = await axiosInstance.get(`/api/agreements/${id}/file`, {
    responseType: "blob",
  });
  const blob = new Blob([response.data], { type: "application/pdf" });
  return URL.createObjectURL(blob);
};

export interface AgreementVersionResponse {
  id: string;
  agreementId: string;
  versionNumber: number;
  filePath: string;
  fileName: string;
  uploadedBy?: string;
  uploadedDate: string;
  effectiveDate?: string;
  expirationDate?: string;
  versionNotes?: string;
}

export const uploadAgreementVersion = async (
  id: string,
  file: File,
  effectiveDate?: string,
  expirationDate?: string,
  notes?: string
): Promise<AgreementResponse> => {
  const formData = new FormData();
  formData.append("file", file);
  if (effectiveDate) formData.append("effectiveDate", effectiveDate);
  if (expirationDate) formData.append("expirationDate", expirationDate);
  if (notes) formData.append("notes", notes);

  const response = await axiosInstance.post(`/api/agreements/${id}/versions`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data.data;
};

export const getAgreementVersions = async (id: string): Promise<AgreementVersionResponse[]> => {
  const response = await axiosInstance.get(`/api/agreements/${id}/versions`);
  return response.data.data;
};

export const getAgreementVersionFileBlobUrl = async (id: string, versionNumber: number): Promise<string> => {
  const response = await axiosInstance.get(`/api/agreements/${id}/versions/${versionNumber}/file`, {
    responseType: "blob",
  });
  const blob = new Blob([response.data], { type: "application/pdf" });
  return URL.createObjectURL(blob);
};
