import axiosInstance from "../api/axiosConfig";

export type PurchaseOrderStatus =
  | "DRAFT"
  | "RECEIVED"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "EXPIRED"
  | "CONVERTED";

export interface PurchaseOrderSummaryResponse {
  id: string;
  purchaseOrderNumber: string;
  title: string;
  organizationName?: string;
  opportunityName?: string;
  projectId?: string;
  projectName?: string;
  amount: number;
  currency: string;
  issueDate?: string;
  expiryDate?: string;
  status: PurchaseOrderStatus;
}

export interface PurchaseOrderResponse {
  id: string;
  purchaseOrderNumber: string;
  proposalId?: string;
  proposalCode?: string;
  opportunityId?: string;
  opportunityName?: string;
  organizationId?: string;
  organizationName?: string;
  projectId?: string;
  projectName?: string;
  title: string;
  description?: string;
  amount: number;
  currency: string;
  issueDate?: string;
  expiryDate?: string;
  receivedDate?: string;
  status: PurchaseOrderStatus;
  customerRemarks?: string;
  internalRemarks?: string;
  poFilePath?: string;
  poFileName?: string;
  poFileUrl?: string;
  approvedBy?: string;
  approvedByName?: string;
  approvedDate?: string;
  convertedAgreementId?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseOrderPageResponse {
  content: PurchaseOrderSummaryResponse[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export interface PurchaseOrderCreateRequest {
  title: string;
  description?: string;
  amount: number;
  currency?: string;
  issueDate?: string;
  expiryDate?: string;
  receivedDate?: string;
  proposalId?: string;
  opportunityId?: string;
  organizationId?: string;
  projectId?: string;
  customerRemarks?: string;
  internalRemarks?: string;
}

export interface PurchaseOrderUpdateRequest {
  title?: string;
  description?: string;
  amount?: number;
  currency?: string;
  issueDate?: string;
  expiryDate?: string;
  receivedDate?: string;
  customerRemarks?: string;
  internalRemarks?: string;
}

export interface PurchaseOrderStatsResponse {
  totalPurchaseOrders: number;
  draft: number;
  received: number;
  underReview: number;
  approved: number;
  rejected: number;
  expired: number;
  converted: number;
  expiringSoon: number;
}

// ── API functions ─────────────────────────────────────────────────────────────

export const getPurchaseOrders = async (
  page = 0,
  size = 10,
  search?: string,
  status?: string,
  organizationId?: string,
  opportunityId?: string,
  proposalId?: string,
  projectId?: string
): Promise<PurchaseOrderPageResponse> => {
  const params: Record<string, string | number> = { page, size };
  if (search)         params.search = search;
  if (status)         params.status = status;
  if (organizationId) params.organizationId = organizationId;
  if (opportunityId)  params.opportunityId = opportunityId;
  if (proposalId)     params.proposalId = proposalId;
  if (projectId)      params.projectId = projectId;

  const response = await axiosInstance.get("/api/purchase-orders", { params });
  return response.data.data;
};

export const getPurchaseOrderById = async (id: string): Promise<PurchaseOrderResponse> => {
  const response = await axiosInstance.get(`/api/purchase-orders/${id}`);
  return response.data.data;
};

export const createPurchaseOrder = async (
  data: PurchaseOrderCreateRequest
): Promise<PurchaseOrderResponse> => {
  const response = await axiosInstance.post("/api/purchase-orders", data);
  return response.data.data;
};

export const updatePurchaseOrder = async (
  id: string,
  data: PurchaseOrderUpdateRequest
): Promise<PurchaseOrderResponse> => {
  const response = await axiosInstance.put(`/api/purchase-orders/${id}`, data);
  return response.data.data;
};

export const deletePurchaseOrder = async (id: string): Promise<void> => {
  await axiosInstance.delete(`/api/purchase-orders/${id}`);
};

export const updatePurchaseOrderStatus = async (
  id: string,
  status: PurchaseOrderStatus,
  internalRemarks?: string
): Promise<PurchaseOrderResponse> => {
  const response = await axiosInstance.patch(`/api/purchase-orders/${id}/status`, {
    status,
    internalRemarks,
  });
  return response.data.data;
};

export const uploadPurchaseOrderFile = async (
  id: string,
  file: File
): Promise<PurchaseOrderResponse> => {
  const formData = new FormData();
  formData.append("file", file);
  const response = await axiosInstance.post(`/api/purchase-orders/${id}/upload`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data.data;
};

export const getPurchaseOrderFileBlobUrl = async (id: string): Promise<string> => {
  const response = await axiosInstance.get(`/api/purchase-orders/${id}/file`, {
    responseType: "blob",
  });
  const blob = new Blob([response.data], { type: "application/pdf" });
  return URL.createObjectURL(blob);
};

export const convertPurchaseOrderToAgreement = async (id: string) => {
  const response = await axiosInstance.post(`/api/purchase-orders/${id}/convert-to-agreement`);
  return response.data.data;
};

export const getPurchaseOrderStats = async (): Promise<PurchaseOrderStatsResponse> => {
  const response = await axiosInstance.get("/api/purchase-orders/stats");
  return response.data.data;
};
