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
