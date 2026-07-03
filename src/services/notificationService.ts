import axiosInstance from "../api/axiosConfig";

export type NotificationCategory = "FINANCE" | "LEGAL" | "SUPPORT" | "PROJECT_LIFECYCLE" | "SYSTEM";
export type NotificationSeverity = "SUCCESS" | "INFO" | "WARNING" | "CRITICAL";
export type DeliveryChannel = "IN_APP" | "EMAIL" | "SMS";

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export interface NotificationItem {
  id: string;
  eventTypeCode: string;
  eventTypeName: string;
  category: NotificationCategory;
  severity: NotificationSeverity;
  title: string;
  message: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
  linkUrl?: string;
  read: boolean;
  readAt?: string;
  archived: boolean;
  createdAt: string;
}

export interface NotificationAuditLog {
  id: string;
  notificationId?: string;
  eventTypeCode: string;
  category: NotificationCategory;
  severity: NotificationSeverity;
  description: string;
  deliveryChannel: DeliveryChannel;
  delivered: boolean;
  createdAt: string;
}

export interface NotificationPreference {
  id?: string;
  eventTypeId: string;
  eventTypeCode: string;
  eventTypeName: string;
  description: string;
  category: NotificationCategory;
  severity: NotificationSeverity;
  inAppEnabled: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
}

export interface PreferenceUpdateRequest {
  eventTypeId: string;
  inAppEnabled: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
}

export const getNotifications = async (
  page = 0,
  size = 10,
  category?: string,
  severity?: string,
  unreadOnly = false,
  sortBy = "createdAt",
  direction = "desc"
): Promise<PageResponse<NotificationItem>> => {
  const params: Record<string, string | number | boolean> = { page, size, unreadOnly, sortBy, direction };
  if (category) params.category = category;
  if (severity) params.severity = severity;
  const response = await axiosInstance.get("/api/notifications", { params });
  return response.data;
};

export const getUnreadNotificationCount = async (): Promise<number> => {
  const response = await axiosInstance.get("/api/notifications/unread-count");
  return response.data.count ?? response.data;
};

export const markNotificationAsRead = async (id: string): Promise<NotificationItem> => {
  const response = await axiosInstance.patch(`/api/notifications/${id}/read`);
  return response.data;
};

export const markAllNotificationsAsRead = async (): Promise<void> => {
  await axiosInstance.patch("/api/notifications/mark-all-read");
};

export const archiveNotification = async (id: string): Promise<void> => {
  await axiosInstance.delete(`/api/notifications/${id}`);
};

export const getNotificationAuditLogs = async (
  page = 0,
  size = 10,
  category?: string,
  severity?: string,
  sortBy = "createdAt",
  direction = "desc"
): Promise<PageResponse<NotificationAuditLog>> => {
  const params: Record<string, string | number> = { page, size, sortBy, direction };
  if (category) params.category = category;
  if (severity) params.severity = severity;
  const response = await axiosInstance.get("/api/notifications/audit-logs", { params });
  return response.data;
};

export const getNotificationPreferences = async (): Promise<NotificationPreference[]> => {
  const response = await axiosInstance.get("/api/notifications/preferences");
  return response.data;
};

export const updateNotificationPreferences = async (
  preferences: PreferenceUpdateRequest[]
): Promise<NotificationPreference[]> => {
  const response = await axiosInstance.put("/api/notifications/preferences", { preferences });
  return response.data;
};
