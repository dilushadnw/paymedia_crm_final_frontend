import axiosInstance from "../api/axiosConfig";

export interface UserResponse {
  id: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  status: "PENDING_VERIFICATION" | "ACTIVE" | "LOCKED" | "INACTIVE";
  role: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserPageResponse {
  content: UserResponse[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export interface UserCreateRequest {
  fullName: string;
  email: string;
  mobileNumber: string;
  status: string;
  role?: string;
}

export interface UserUpdateRequest {
  fullName: string;
  email: string;
  mobileNumber: string;
  status: string;
  role?: string;
}

export const getUsers = async (
  page = 0,
  size = 10,
  search?: string,
  status?: string,
  sortBy = "createdAt",
  direction = "desc"
): Promise<UserPageResponse> => {
  const params: any = { page, size, sortBy, direction };
  if (search) params.search = search;
  if (status) params.status = status;

  const response = await axiosInstance.get("/api/users", { params });
  return response.data;
};

export const getUserById = async (id: string): Promise<UserResponse> => {
  const response = await axiosInstance.get(`/api/users/${id}`);
  return response.data;
};

export const createUser = async (user: UserCreateRequest): Promise<UserResponse> => {
  const response = await axiosInstance.post("/api/users", user);
  return response.data;
};

export const updateUser = async (id: string, user: UserUpdateRequest): Promise<UserResponse> => {
  const response = await axiosInstance.put(`/api/users/${id}`, user);
  return response.data;
};

export const updateUserStatus = async (id: string, status: string): Promise<void> => {
  await axiosInstance.patch(`/api/users/${id}/status`, null, { params: { status } });
};

export const resetUserPassword = async (id: string): Promise<void> => {
  await axiosInstance.post(`/api/users/${id}/reset-password`);
};

// ---------------------------------------------------------------------------
// @Mention support
// ---------------------------------------------------------------------------

/**
 * Lightweight user projection for the @mention dropdown.
 * Only contains id + fullName to avoid leaking sensitive data.
 */
export interface ActiveUser {
  id: string;
  fullName: string;
}

/**
 * Fetches all ACTIVE users for the @mention dropdown.
 * Any authenticated user may call this endpoint.
 */
export const getActiveUsers = async (): Promise<ActiveUser[]> => {
  const response = await axiosInstance.get("/api/users/active");
  return response.data;
};
