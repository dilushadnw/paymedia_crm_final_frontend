import axiosInstance from "../api/axiosConfig";

export interface OrganizationResponse {
  id: string;
  organizationName: string;
  tradingName?: string;
  registrationNumber?: string;
  industrySector?: string;
  contactNumber?: string;
  emailAddress?: string;
  address?: string;
  companySize?: string;
  healthStatus?: string;
  accountTier?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
}

export interface OrganizationPageResponse {
  content: OrganizationResponse[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export interface OrganizationCreateRequest {
  organizationName: string;
  tradingName?: string;
  registrationNumber?: string;
  industrySector?: string;
  contactNumber?: string;
  emailAddress?: string;
  address?: string;
  companySize?: string;
  healthStatus?: string;
  accountTier?: string;
  notes?: string;
}

export interface ContactResponse {
  id: string;
  organizationId: string;
  fullName: string;
  department?: string;
  jobTitle?: string;
  businessEmail?: string;
  mobileNumber?: string;
  roleTags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ContactCreateRequest {
  fullName: string;
  department?: string;
  jobTitle?: string;
  businessEmail?: string;
  mobileNumber?: string;
  roleTags: string[];
}

export const getOrganizations = async (
  page = 0,
  size = 10,
  search?: string,
  accountTier?: string,
  sortBy = "createdAt",
  direction = "desc"
): Promise<OrganizationPageResponse> => {
  const params: Record<string, string | number> = { page, size, sortBy, direction };
  if (search) params.search = search;
  if (accountTier) params.accountTier = accountTier;

  const response = await axiosInstance.get("/api/organizations", { params });
  return response.data;
};

export const createOrganization = async (
  organization: OrganizationCreateRequest
): Promise<OrganizationResponse> => {
  const response = await axiosInstance.post("/api/organizations", organization);
  return response.data;
};

export const updateOrganization = async (
  id: string,
  organization: OrganizationCreateRequest
): Promise<OrganizationResponse> => {
  const response = await axiosInstance.put(`/api/organizations/${id}`, organization);
  return response.data;
};

export const archiveOrganization = async (id: string): Promise<void> => {
  await axiosInstance.patch(`/api/organizations/${id}/archive`);
};

export const unarchiveOrganization = async (id: string): Promise<void> => {
  await axiosInstance.patch(`/api/organizations/${id}/unarchive`);
};

export const getArchivedOrganizations = async (
  page = 0,
  size = 10,
  search?: string,
  sortBy = "createdAt",
  direction = "desc"
): Promise<OrganizationPageResponse> => {
  const params: Record<string, string | number> = { page, size, sortBy, direction };
  if (search) params.search = search;

  const response = await axiosInstance.get("/api/organizations/archived", { params });
  return response.data;
};

export const deleteOrganization = async (id: string): Promise<void> => {
  await axiosInstance.delete(`/api/organizations/${id}`);
};

export const getOrganizationById = async (id: string): Promise<OrganizationResponse> => {
  const response = await axiosInstance.get(`/api/organizations/${id}`);
  return response.data;
};

export const getOrganizationContacts = async (organizationId: string): Promise<ContactResponse[]> => {
  const response = await axiosInstance.get(`/api/organizations/${organizationId}/contacts`);
  return response.data;
};

export const createOrganizationContact = async (
  organizationId: string,
  contact: ContactCreateRequest
): Promise<ContactResponse> => {
  const response = await axiosInstance.post(`/api/organizations/${organizationId}/contacts`, contact);
  return response.data;
};
