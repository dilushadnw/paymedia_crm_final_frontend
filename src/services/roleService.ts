import axiosInstance from "../api/axiosConfig";

export interface PermissionResponse {
  id: string;
  name: string;
  description: string;
}

export interface RoleResponse {
  name: string;
  description: string;
}

export interface RoleDetailsResponse {
  name: string;
  description: string;
  permissions: PermissionResponse[];
}

export interface PermissionCreateRequest {
  name: string;
  description: string;
}

export const getRoles = async (): Promise<RoleResponse[]> => {
  const response = await axiosInstance.get("/api/roles");
  return response.data;
};

export const getRoleDetails = async (roleName: string): Promise<RoleDetailsResponse> => {
  const response = await axiosInstance.get(`/api/roles/${roleName}`);
  return response.data;
};

export const updateRolePermissions = async (
  roleName: string,
  permissionIds: string[]
): Promise<void> => {
  await axiosInstance.put(`/api/roles/${roleName}/permissions`, permissionIds);
};

export const getPermissions = async (): Promise<PermissionResponse[]> => {
  const response = await axiosInstance.get("/api/permissions");
  return response.data;
};

export const createPermission = async (
  permission: PermissionCreateRequest
): Promise<PermissionResponse> => {
  const response = await axiosInstance.post("/api/permissions", permission);
  return response.data;
};

export const deletePermission = async (id: string): Promise<void> => {
  await axiosInstance.delete(`/api/permissions/${id}`);
};
