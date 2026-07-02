import axiosInstance from "../api/axiosConfig";

export type BillingFrequency = "ONE_TIME" | "MONTHLY" | "QUARTERLY" | "MILESTONE";
export type InvoiceStatus = "DRAFT" | "SENT" | "PARTIALLY_PAID" | "PAID" | "OVERDUE";
export type PaymentStatus = "PENDING" | "PROOF_UPLOADED" | "RECONCILED" | "REJECTED";

export interface BillingRecord {
  id: string;
  projectId: string;
  projectNumber?: string;
  projectName?: string;
  organizationName?: string;
  poReferenceNumber?: string;
  poValue: number;
  totalProjectAmount: number;
  advancePayment: number;
  paidAmount: number;
  outstandingAmount: number;
  currency: string;
  startDate?: string;
  endDate?: string;
  billingFrequency: BillingFrequency;
  projectManagerName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BillingRecordRequest {
  projectId: string;
  poReferenceNumber?: string;
  poValue: number;
  totalProjectAmount: number;
  advancePayment: number;
  currency?: string;
  startDate?: string;
  endDate?: string;
  billingFrequency?: BillingFrequency;
  projectManagerName?: string;
}

export interface InvoiceItemRequest {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Invoice {
  id: string;
  billingRecordId: string;
  invoiceNumber: string;
  billingCycleStart?: string;
  billingCycleEnd?: string;
  issuedDate?: string;
  dueDate?: string;
  status: InvoiceStatus;
  subtotal: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  internalMemo?: string;
  items: Array<InvoiceItemRequest & { id: string; lineTotal: number }>;
  createdAt: string;
}

export interface Payment {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  payerName: string;
  bankReference?: string;
  amount: number;
  paymentDate?: string;
  status: PaymentStatus;
  proofFileName?: string;
  receipt?: { id: string; receiptNumber: string; issuedDate: string };
  createdAt: string;
}

export interface FinancialSummary {
  totalAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  invoiceCount: number;
  pendingPaymentCount: number;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export const getBillingRecords = async (page = 0, size = 10, search?: string): Promise<PageResponse<BillingRecord>> => {
  const response = await axiosInstance.get("/api/billing/records", { params: { page, size, search } });
  return response.data.data;
};

export const createBillingRecord = async (data: BillingRecordRequest): Promise<BillingRecord> => {
  const response = await axiosInstance.post("/api/billing/records", data);
  return response.data.data;
};

export const getInvoices = async (page = 0, size = 10, search?: string, status?: InvoiceStatus): Promise<PageResponse<Invoice>> => {
  const response = await axiosInstance.get("/api/billing/invoices", { params: { page, size, search, status } });
  return response.data.data;
};

export const getInvoice = async (id: string): Promise<Invoice> => {
  const response = await axiosInstance.get(`/api/billing/invoices/${id}`);
  return response.data.data;
};

export const generateInvoice = async (data: {
  billingRecordId: string;
  billingCycleStart?: string;
  billingCycleEnd?: string;
  dueDate?: string;
  discountAmount?: number;
  taxRate?: number;
  internalMemo?: string;
  items: InvoiceItemRequest[];
}): Promise<Invoice> => {
  const response = await axiosInstance.post("/api/billing/invoices", data);
  return response.data.data;
};

export const dispatchInvoice = async (id: string): Promise<Invoice> => {
  const response = await axiosInstance.patch(`/api/billing/invoices/${id}/dispatch`);
  return response.data.data;
};

export const recordPayment = async (data: {
  invoiceId: string;
  payerName: string;
  bankReference?: string;
  amount: number;
  paymentDate?: string;
}): Promise<Payment> => {
  const response = await axiosInstance.post("/api/billing/payments", data);
  return response.data.data;
};

export const getInvoicePayments = async (invoiceId: string): Promise<Payment[]> => {
  const response = await axiosInstance.get(`/api/billing/invoices/${invoiceId}/payments`);
  return response.data.data;
};

export const uploadPaymentProof = async (paymentId: string, file: File): Promise<Payment> => {
  const formData = new FormData();
  formData.append("file", file);
  const response = await axiosInstance.post(`/api/billing/payments/${paymentId}/proof`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data.data;
};

export const reconcilePayment = async (
  paymentId: string,
  data: { bankReference?: string; reconciledAmount?: number; settlementDate?: string }
): Promise<Payment> => {
  const response = await axiosInstance.post(`/api/billing/payments/${paymentId}/reconcile`, data);
  return response.data.data;
};

export const getFinancialSummary = async (): Promise<FinancialSummary> => {
  const response = await axiosInstance.get("/api/billing/summary");
  return response.data.data;
};

export const getInvoicePdfUrl = (invoiceId: string) =>
  `${axiosInstance.defaults.baseURL}/api/billing/invoices/${invoiceId}/pdf`;
