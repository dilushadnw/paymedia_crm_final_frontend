export type ResourceStatus = "ACTIVE" | "ON_LEAVE" | "TERMINATED" | "PROBATION" | "BENCH";
export type EmploymentType = "FULL_TIME" | "PART_TIME" | "CONTRACTOR" | "INTERN";
export type SkillLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "EXPERT" | "MASTER";
export type AllocationType = "SOFT" | "HARD";
export type AllocationStatus = "REQUESTED" | "APPROVED" | "ACTIVE" | "COMPLETED" | "REJECTED" | "CANCELLED";
export type RequestStatus = "DRAFT" | "SUBMITTED" | "PENDING" | "UNDER_REVIEW" | "APPROVED" | "REJECTED" | "ALLOCATED" | "CLOSED" | "CANCELLED";
export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED" | "DELEGATED";

export interface EmployeeSkillDto {
  id?: string;
  skillId: string;
  skillName?: string;
  skillCategoryName?: string;
  skillLevel: SkillLevel;
  yearsExperience?: number;
  isVerified?: boolean;
}

export interface ResourceCertificationDto {
  id?: string;
  certificationName: string;
  issuingOrganization?: string;
  credentialId?: string;
  issueDate?: string;
  expiryDate?: string;
}

export interface ResourceAllocationResponse {
  id: string;
  resourceId: string;
  resourceFullName?: string;
  employeeCode?: string;
  projectId: string;
  projectName?: string;
  requestId?: string;
  allocationPercentage: number;
  allocationType: AllocationType;
  status: AllocationStatus;
  startDate: string;
  endDate: string;
  roleName?: string;
  overrideJustification?: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ResourceProfileResponse {
  id: string;
  userId: string;
  userFullName?: string;
  userEmail?: string;
  employeeCode: string;
  departmentId?: string;
  departmentName?: string;
  designationId?: string;
  designationTitle?: string;
  reportsToUserId?: string;
  reportsToUserName?: string;
  employmentType: EmploymentType;
  status: ResourceStatus;
  costRate?: number;
  billingRate?: number;
  overtimeRate?: number;
  currency?: string;
  isBillable?: boolean;
  costCenter?: string;
  isExternal?: boolean;
  vendorName?: string;
  contractorEndDate?: string;
  weeklyCapacityHours?: number;
  activeAllocationPercentage?: number;
  location?: string;
  joiningDate?: string;
  skills?: EmployeeSkillDto[];
  certifications?: ResourceCertificationDto[];
  activeAllocations?: ResourceAllocationResponse[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ResourceProfileSummaryResponse {
  id: string;
  userId: string;
  userFullName?: string;
  userEmail?: string;
  employeeCode: string;
  departmentName?: string;
  designationTitle?: string;
  employmentType: EmploymentType;
  status: ResourceStatus;
  billingRate?: number;
  isBillable?: boolean;
  weeklyCapacityHours?: number;
  currentAllocationPercentage?: number;
  location?: string;
}

export interface ResourceRequestResponse {
  id: string;
  requestCode: string;
  projectId: string;
  projectName?: string;
  requestedByUserId: string;
  requestedByUserName?: string;
  roleName: string;
  requiredSkillIds?: string[];
  requiredSkillNames?: string[];
  allocationPercentage: number;
  startDate: string;
  endDate: string;
  status: RequestStatus;
  priority: string;
  justification?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CandidateMatchResponse {
  resourceId: string;
  userFullName: string;
  employeeCode: string;
  departmentName?: string;
  designationTitle?: string;
  matchScore: number;
  availableCapacityPercentage: number;
  matchedSkills: string[];
  missingSkills: string[];
  billingRate?: number;
}

export interface DepartmentCapacityDto {
  departmentId: string;
  departmentName: string;
  departmentCode: string;
  totalResources: number;
  totalCapacityHours: number;
  allocatedHours: number;
  availableHours: number;
  utilizationPercentage: number;
}

export interface CapacityOverviewResponse {
  totalResources: number;
  activeResources: number;
  benchResources: number;
  overallocatedResources: number;
  grossCapacityHours: number;
  allocatedCapacityHours: number;
  availableCapacityHours: number;
  overallUtilizationPercentage: number;
  departmentBreakdown: DepartmentCapacityDto[];
}

export interface BenchResourceResponse {
  id: string;
  resourceId: string;
  userFullName: string;
  employeeCode: string;
  departmentName?: string;
  designationTitle?: string;
  benchStartDate: string;
  idleDays: number;
  allocationPercentage: number;
  dailyCostRate: number;
  totalBenchCost: number;
  reskillingNotes?: string;
}

export interface ResourceStatsResponse {
  totalResources: number;
  activeResources: number;
  benchResources: number;
  onLeaveResources: number;
  overallocatedResources: number;
  pendingRequests: number;
  averageUtilizationPercentage: number;
  totalMonthlyCost: number;
  totalMonthlyBilling: number;
}

export interface SkillCategory {
  id: string;
  name: string;
  description?: string;
}

export interface Skill {
  id: string;
  name: string;
  skillCategoryId?: string;
  description?: string;
}
