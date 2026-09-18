import axiosInstance from "../api/axiosConfig";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CommunicationLogResponse {
  id: string;
  entityType: string;
  entityId: string;
  /** Raw content — may contain @[Full Name](uuid) mention tokens */
  content: string;
  authorId: string;
  authorName: string;
  createdAt: string;
}

export interface CommunicationLogRequest {
  entityType: string;
  entityId: string;
  /** Content with optional @[Full Name](uuid) mention tokens */
  content: string;
}

// ---------------------------------------------------------------------------
// API calls
// ---------------------------------------------------------------------------

/**
 * Fetches all communication log entries for a given entity, oldest-first.
 * Used to render the Unified Timeline.
 */
export const getCommunicationLogs = async (
  entityType: string,
  entityId: string
): Promise<CommunicationLogResponse[]> => {
  const response = await axiosInstance.get("/api/communication-logs", {
    params: { entityType, entityId },
  });
  return response.data;
};

/**
 * Saves a new communication log message.
 * If content contains @[Name](uuid) tokens the backend fires USER_MENTION
 * notifications automatically.
 */
export const saveCommunicationLog = async (
  request: CommunicationLogRequest
): Promise<CommunicationLogResponse> => {
  const response = await axiosInstance.post("/api/communication-logs", request);
  return response.data;
};

export interface ClientCommunication {
  id: string;
  channelType: "CALL" | "EMAIL" | "MEETING" | "NOTE" | "WHATSAPP";
  direction?: "INBOUND" | "OUTBOUND";
  status: "COMPLETED" | "SCHEDULED" | "CANCELLED";
  subject: string;
  content?: string;
  organizationId?: string;
  organizationName?: string;
  contactId?: string;
  contactName?: string;
  loggedByUserId?: string;
  loggedByName?: string;
  communicationDate?: string;
  nextFollowUpDate?: string;
  createdAt: string;
  linkedEntityType?: string;
  linkedEntityId?: string;
  linkedEntityLabel?: string;
}

export const getClientCommunications = async (
  organizationId?: string,
  channelType?: string
): Promise<ClientCommunication[]> => {
  const params: Record<string, string> = {};
  if (organizationId) params.organizationId = organizationId;
  if (channelType) params.channelType = channelType;
  const response = await axiosInstance.get<ClientCommunication[]>("/api/communications", { params });
  return response.data;
};
