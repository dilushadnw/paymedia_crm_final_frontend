import axiosInstance from "../api/axiosConfig";

export interface DashboardStatsResponse {
  totalOrganizations: number;
  totalContacts: number;
  totalLeads: number;
  totalOpportunities: number;
  activeOpportunities: number;
  leadConversionRate: number;
  opportunityPipelineValue?: number | null;
  leadsByStage: Record<string, number>;
  opportunitiesByStage: Record<string, number>;
  totalPurchaseOrders?: number | null;
  approvedPurchaseOrders?: number | null;
  pendingPurchaseOrders?: number | null;
  convertedPurchaseOrders?: number | null;
  expiringContracts30Days?: number | null;
  overdueInvoicesCount?: number | null;
  overdueInvoicesAmount?: number | null;
  activeProjectsCount?: number | null;
  criticalRisksCount?: number | null;
  atRiskOrganizationsCount?: number | null;
}

export interface SalesAnalyticsResponse {
  totalLeads: number;
  wonLeads: number;
  leadConversionRate: number;
  totalOpportunities: number;
  activeOpportunities: number;
  pipelineValue: number;
  leadValue: number;
  combinedPipelineValue: number;
  leadsByStage: Record<string, number>;
  leadValueByStage?: Record<string, number>;
  leadsBySource?: Record<string, number>;
  opportunitiesByStage: Record<string, number>;
  opportunityValueByStage?: Record<string, number>;
  totalProposals?: number;
  submittedProposals?: number;
  approvedProposals?: number;
  rejectedProposals?: number;
  proposalApprovalRate?: number;
  wonOpportunitiesCount?: number;
  lostOpportunitiesCount?: number;
  winRatePercent?: number;
}

export interface FinanceAnalyticsResponse {
  totalInvoicedAmount: number;
  totalPaidAmount: number;
  totalOutstandingAmount: number;
  draftInvoices: number;
  issuedInvoices: number;
  paidInvoices: number;
  overdueInvoices: number;
  totalPurchaseOrders: number;
  approvedPurchaseOrders: number;
  pendingPurchaseOrders: number;
  convertedPurchaseOrders: number;
  ageing30DaysAmount?: number;
  ageing60DaysAmount?: number;
  ageing90DaysPlusAmount?: number;
  totalContractedRevenue?: number;
  invoicedVsCollectedRatio?: number;
}

export interface ProjectAnalyticsResponse {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  planningProjects?: number;
  inProgressProjects?: number;
  onHoldProjects?: number;
  completedProjectsByStatus?: number;
  cancelledProjects?: number;
  totalChangeRequests: number;
  pendingChangeRequests: number;
  approvedChangeRequests: number;
  totalRisks: number;
  criticalRisks: number;
  highRisks: number;
  mediumRisks?: number;
  lowRisks?: number;
  totalResources?: number;
  allocatedResources?: number;
  benchResources?: number;
  utilizationRatePercent?: number;
  totalDocuments?: number;
  overdueDocuments?: number;
}

export interface ContractAnalyticsResponse {
  totalAgreements: number;
  activeAgreements: number;
  draftAgreements: number;
  expiredAgreements: number;
  expiringIn30Days: number;
  expiringIn60Days: number;
  expiringIn90Days: number;
  totalContractValue?: number;
  pendingSignatureAgreements?: number;
}

export interface AuditAnalyticsResponse {
  totalAuditLogs: number;
  userActivityLogs: number;
  documentDownloadLogs: number;
  exportLogs: number;
  securityEventLogs: number;
}

export interface SupportAnalyticsResponse {
  totalTickets: number;
  openTickets: number;
  inProgressTickets: number;
  resolvedTickets: number;
  closedTickets: number;
  slaBreachedTickets: number;
  slaComplianceRatePercent: number;
  avgResolutionTimeHours: number;
  ticketsByPriority: Record<string, number>;
  ticketsByStatus: Record<string, number>;
}

export interface CustomerHealthAnalyticsResponse {
  totalOrganizations: number;
  activeOrganizations: number;
  atRiskOrganizations: number;
  organizationsWithOpenTickets: number;
  averageTicketsPerOrganization: number;
  totalContractedValue: number;
}

const buildDateParams = (startDate?: string, endDate?: string) => {
  const params: Record<string, string> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  return { params };
};

export const getDashboardStats = async (startDate?: string, endDate?: string): Promise<DashboardStatsResponse> => {
  const response = await axiosInstance.get("/api/dashboard/stats", buildDateParams(startDate, endDate));
  return response.data;
};

export const getSalesAnalytics = async (startDate?: string, endDate?: string): Promise<SalesAnalyticsResponse> => {
  const response = await axiosInstance.get("/api/dashboard/sales", buildDateParams(startDate, endDate));
  return response.data;
};

export const getFinanceAnalytics = async (startDate?: string, endDate?: string): Promise<FinanceAnalyticsResponse> => {
  const response = await axiosInstance.get("/api/dashboard/finance", buildDateParams(startDate, endDate));
  return response.data;
};

export const getProjectAnalytics = async (startDate?: string, endDate?: string): Promise<ProjectAnalyticsResponse> => {
  const response = await axiosInstance.get("/api/dashboard/projects", buildDateParams(startDate, endDate));
  return response.data;
};

export const getContractAnalytics = async (startDate?: string, endDate?: string): Promise<ContractAnalyticsResponse> => {
  const response = await axiosInstance.get("/api/dashboard/contract", buildDateParams(startDate, endDate));
  return response.data;
};

export const getAuditAnalytics = async (startDate?: string, endDate?: string): Promise<AuditAnalyticsResponse> => {
  const response = await axiosInstance.get("/api/dashboard/audit", buildDateParams(startDate, endDate));
  return response.data;
};

export const getSupportAnalytics = async (startDate?: string, endDate?: string): Promise<SupportAnalyticsResponse> => {
  const response = await axiosInstance.get("/api/dashboard/support", buildDateParams(startDate, endDate));
  return response.data;
};

export const getCustomerHealthAnalytics = async (startDate?: string, endDate?: string): Promise<CustomerHealthAnalyticsResponse> => {
  const response = await axiosInstance.get("/api/dashboard/customer-health", buildDateParams(startDate, endDate));
  return response.data;
};

export const downloadReportExcel = async (reportType: string): Promise<void> => {
  const response = await axiosInstance.get(`/api/dashboard/export/excel?reportType=${reportType}`, {
    responseType: "blob",
  });
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `${reportType}-report.xlsx`);
  document.body.appendChild(link);
  link.click();
  link.remove();
};
