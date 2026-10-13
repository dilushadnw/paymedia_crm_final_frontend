import axiosInstance from "../api/axiosConfig";

// ── Types ─────────────────────────────────────────────────────────────────────

export type MilestonePaymentStatus =
  | "PENDING"
  | "INVOICED"
  | "PARTIALLY_PAID"
  | "PAID"
  | "OVERDUE";

export interface PaymentMilestone {
  id: string;
  projectId: string;
  purchaseOrderId?: string;
  projectNumber?: string;
  projectName?: string;
  organizationName?: string;
  agreementCode?: string;
  purchaseOrderNumber?: string;
  milestoneName: string;
  deliverableName?: string;
  amount: number;
  dueDate?: string;
  paymentStatus: MilestonePaymentStatus;
  invoiceNumber?: string;
  invoiceAmount?: number;
  invoiceDate?: string;
  invoiceFileName?: string;
  invoiceStatus?: "NOT_PREPARED" | "PREPARED" | "SENT_TO_CUSTOMER";
  overdue: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentMilestoneRequest {
  projectId: string;
  purchaseOrderId?: string;
  milestoneName: string;
  deliverableName?: string;
  amount: number;
  dueDate?: string;
  paymentStatus?: MilestonePaymentStatus;
  notes?: string;
}

export interface RevenueTracking {
  totalContractValue: number;
  totalInvoiced: number;
  totalPaid: number;
  totalOutstanding: number;
  totalOverdue: number;
  milestoneCount: number;
  overdueCount: number;
  invoicedCount: number;
  paidCount: number;
}

export interface ProjectPaymentSummary {
  projectId: string | null;
  purchaseOrderId?: string;
  projectNumber?: string;
  projectName: string;
  organizationName?: string;
  purchaseOrderNumber?: string;
  totalValue: number;
  totalInvoiced: number;
  totalPaid: number;
  milestoneCount: number;
  overdueCount: number;
  currency: string;
}

// ── API Functions ──────────────────────────────────────────────────────────────

/** Fetch Actual vs Forecast revenue tracking dashboard data */
export const getRevenueSummary = async (): Promise<RevenueTracking> => {
  const response = await axiosInstance.get("/api/payment-milestones/revenue-summary");
  return response.data.data;
};

/** Fetch project-level payment summaries for the master list */
export const getProjectPaymentSummaries = async (): Promise<ProjectPaymentSummary[]> => {
  const response = await axiosInstance.get("/api/payment-milestones/project-summaries");
  return response.data.data;
};

/** Get all milestones for a specific project */
export const getMilestonesForProject = async (projectId: string): Promise<PaymentMilestone[]> => {
  const response = await axiosInstance.get("/api/payment-milestones", { params: { projectId } });
  return response.data.data;
};

/** Get all milestones for a specific purchase order */
export const getMilestonesForPurchaseOrder = async (purchaseOrderId: string): Promise<PaymentMilestone[]> => {
  const response = await axiosInstance.get("/api/payment-milestones", { params: { purchaseOrderId } });
  return response.data.data;
};

/** Get single milestone by ID */
export const getMilestoneById = async (id: string): Promise<PaymentMilestone> => {
  const response = await axiosInstance.get(`/api/payment-milestones/${id}`);
  return response.data.data;
};

/** Create a new payment milestone */
export const createMilestone = async (data: PaymentMilestoneRequest): Promise<PaymentMilestone> => {
  const response = await axiosInstance.post("/api/payment-milestones", data);
  return response.data.data;
};

/** Update milestone details */
export const updateMilestone = async (id: string, data: PaymentMilestoneRequest): Promise<PaymentMilestone> => {
  const response = await axiosInstance.put(`/api/payment-milestones/${id}`, data);
  return response.data.data;
};

/** Update only the payment status of a milestone */
export const updateMilestoneStatus = async (
  id: string,
  status: MilestonePaymentStatus
): Promise<PaymentMilestone> => {
  const response = await axiosInstance.patch(`/api/payment-milestones/${id}/status`, null, {
    params: { status },
  });
  return response.data.data;
};

/** Upload invoice PDF + metadata for a milestone */
export const uploadMilestoneInvoice = async (
  milestoneId: string,
  invoiceNumber: string,
  invoiceAmount: number,
  invoiceDate: string,
  file: File
): Promise<PaymentMilestone> => {
  const formData = new FormData();
  formData.append("invoiceNumber", invoiceNumber);
  formData.append("invoiceAmount", invoiceAmount.toString());
  formData.append("invoiceDate", invoiceDate);
  formData.append("file", file);

  const response = await axiosInstance.post(
    `/api/payment-milestones/${milestoneId}/invoice`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return response.data.data;
};

/** Delete a milestone */
export const deleteMilestone = async (id: string): Promise<void> => {
  await axiosInstance.delete(`/api/payment-milestones/${id}`);
};

/** Get milestone invoice file as a local Blob URL */
export const getMilestoneInvoiceFileBlobUrl = async (id: string): Promise<string> => {
  const response = await axiosInstance.get(`/api/payment-milestones/${id}/invoice/file`, {
    responseType: "blob",
  });
  const blob = new Blob([response.data], { type: "application/pdf" });
  return URL.createObjectURL(blob);
};
