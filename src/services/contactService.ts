import axiosInstance from "../api/axiosConfig";

export interface ContactResponse {
  id: string;
  organizationId: string;
  organizationName: string;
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

export interface ContactHistoryResponse {
  id: string;
  title: string;
  description: string;
  type: string;
  occurredAt: string;
}

export const getContacts = async (): Promise<ContactResponse[]> => {
  const response = await axiosInstance.get("/api/contacts");
  return response.data;
};

export const getContactsByOrganization = async (orgId: string): Promise<ContactResponse[]> => {
  const response = await axiosInstance.get(`/api/organizations/${orgId}/contacts`);
  return response.data;
};

export const getContactById = async (id: string): Promise<ContactResponse> => {
  const response = await axiosInstance.get(`/api/contacts/${id}`);
  return response.data;
};

export const updateContact = async (
  id: string,
  contact: ContactCreateRequest
): Promise<ContactResponse> => {
  const response = await axiosInstance.put(`/api/contacts/${id}`, contact);
  return response.data;
};

export const deleteContact = async (id: string): Promise<void> => {
  await axiosInstance.delete(`/api/contacts/${id}`);
};

export const getContactHistory = async (id: string): Promise<ContactHistoryResponse[]> => {
  const response = await axiosInstance.get(`/api/contacts/${id}/history`);
  return response.data;
};
