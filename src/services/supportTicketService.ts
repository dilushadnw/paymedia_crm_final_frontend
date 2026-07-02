import axiosInstance from "../api/axiosConfig";

export type TicketStatus = "OPEN" | "IN_PROGRESS" | "WAITING_CLIENT" | "RESOLVED" | "CLOSED";
export type TicketPriority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export interface SupportTicketSummary {
  id: string;
  ticketReference: string;
  organizationId: string;
  organizationName: string;
  subject: string;
  priority: TicketPriority;
  status: TicketStatus;
  assignedEngineerId?: string;
  assignedEngineerName?: string;
  slaBreached: boolean;
  firstResponseDueAt?: string;
  resolutionDueAt?: string;
  createdAt: string;
}

export interface TicketAttachment {
  id: string;
  originalFileName: string;
  contentType?: string;
  fileSize: number;
  uploadedBy?: string;
  createdAt: string;
}

export interface TicketMessage {
  id: string;
  senderId?: string;
  senderName?: string;
  message: string;
  internalNote: boolean;
  createdAt: string;
}

export interface TicketStatusHistory {
  id: string;
  fromStatus?: TicketStatus;
  toStatus: TicketStatus;
  note?: string;
  changedBy?: string;
  changedByName?: string;
  createdAt: string;
}

export interface SupportTicket extends SupportTicketSummary {
  organizationEmail?: string;
  projectId?: string;
  description: string;
  firstRespondedAt?: string;
  resolvedAt?: string;
  resolvedBy?: string;
  resolvedByName?: string;
  internalNotes?: string;
  updatedAt: string;
  attachments: TicketAttachment[];
  messages: TicketMessage[];
  statusHistory: TicketStatusHistory[];
}

export interface SupportTicketStats {
  openTickets: number;
  inProgress: number;
  resolved: number;
  closed: number;
  waitingClient: number;
  slaBreached: number;
}

export interface SupportEngineer {
  id: string;
  fullName: string;
  email: string;
  role: string;
}

export interface CreateSupportTicketRequest {
  organizationId: string;
  projectId?: string;
  subject: string;
  description: string;
  priority: TicketPriority;
}

export const getSupportTicketStats = async (): Promise<SupportTicketStats> => {
  const response = await axiosInstance.get("/api/support-tickets/stats");
  return response.data;
};

export const getSupportTickets = async (
  page = 0,
  size = 10,
  search?: string,
  status?: string,
  priority?: string,
  sortBy = "createdAt",
  direction = "desc"
): Promise<PageResponse<SupportTicketSummary>> => {
  const params: Record<string, string | number> = { page, size, sortBy, direction };
  if (search) params.search = search;
  if (status) params.status = status;
  if (priority) params.priority = priority;
  const response = await axiosInstance.get("/api/support-tickets", { params });
  return response.data;
};

export const getSupportTicket = async (id: string): Promise<SupportTicket> => {
  const response = await axiosInstance.get(`/api/support-tickets/${id}`);
  return response.data;
};

export const createSupportTicket = async (request: CreateSupportTicketRequest): Promise<SupportTicket> => {
  const response = await axiosInstance.post("/api/support-tickets", request);
  return response.data;
};

export const getSupportEngineers = async (): Promise<SupportEngineer[]> => {
  const response = await axiosInstance.get("/api/support-tickets/engineers");
  return response.data;
};

export const assignTicketEngineer = async (id: string, engineerId: string): Promise<SupportTicket> => {
  const response = await axiosInstance.patch(`/api/support-tickets/${id}/assign`, { engineerId });
  return response.data;
};

export const updateTicketPriority = async (id: string, priority: TicketPriority): Promise<SupportTicket> => {
  const response = await axiosInstance.patch(`/api/support-tickets/${id}/priority`, { priority });
  return response.data;
};

export const updateTicketStatus = async (id: string, status: TicketStatus, note?: string): Promise<SupportTicket> => {
  const response = await axiosInstance.patch(`/api/support-tickets/${id}/status`, { status, note });
  return response.data;
};

export const addTicketReply = async (id: string, message: string, internalNote = false): Promise<SupportTicket> => {
  const response = await axiosInstance.post(`/api/support-tickets/${id}/messages`, { message, internalNote });
  return response.data;
};

export const updateTicketInternalNotes = async (id: string, internalNotes: string): Promise<SupportTicket> => {
  const response = await axiosInstance.patch(`/api/support-tickets/${id}/internal-notes`, { internalNotes });
  return response.data;
};

export const resolveTicket = async (id: string): Promise<SupportTicket> => {
  const response = await axiosInstance.post(`/api/support-tickets/${id}/resolve`);
  return response.data;
};

export const uploadTicketAttachment = async (id: string, file: File): Promise<TicketAttachment> => {
  const formData = new FormData();
  formData.append("file", file);
  const response = await axiosInstance.post(`/api/support-tickets/${id}/attachments`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};
