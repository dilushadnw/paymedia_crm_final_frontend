export type DocumentType =
  | "NDA"
  | "MASTER_SERVICE_AGREEMENT"
  | "PROPOSAL"
  | "SRS"
  | "CONTRACT"
  | "STATEMENT_OF_WORK"
  | "PURCHASE_DOCUMENT"
  | "ONBOARDING"
  | "PROJECT_DOCUMENT"
  | "CUSTOM";

export type TemplateStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type ArticleVisibility = "INTERNAL" | "DEPARTMENT" | "PUBLIC";
export type ArticleStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type DocumentStatus = "DRAFT" | "GENERATED" | "FINALIZED" | "SENT" | "SIGNED" | "CANCELLED" | "ARCHIVED";
export type LibraryDocumentStatus = "NOT_STARTED" | "DRAFT" | "IN_REVIEW" | "APPROVED" | "SUPERSEDED";

export interface KnowledgeLibraryDocument {
  id: string;
  title: string;
  categoryId: string | null;
  status: LibraryDocumentStatus;
  currentVersion: number;
  fileName: string | null;
  fileType: string | null;
  fileSize: number | null;
  /** Relative server path, e.g. "uploads/knowledge-library/{id}/{filename}" */
  filePath: string | null;
  uploadedBy: string | null;
  createdAt: string;
  updatedAt: string;
  /** True when filePath is non-null — convenience flag from backend. */
  hasFile: boolean;
}

export interface TemplateCategory {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  frequent?: boolean;
}

export interface DocumentTemplate {
  id: string;
  name: string;
  description?: string;
  categoryId?: string;
  categoryName?: string;
  documentType: DocumentType;
  content: string;
  status: TemplateStatus;
  currentVersion: string;
  createdBy: string;
  createdAt: string;
  updatedBy?: string;
  updatedAt?: string;
  publishedAt?: string;
  archivedAt?: string;
}

export interface DocumentTemplateVersion {
  id: string;
  templateId: string;
  versionNumber: string;
  content: string;
  changeSummary?: string;
  createdBy: string;
  createdAt: string;
}

export interface KnowledgeCategory {
  id: string;
  name: string;
  description?: string;
  icon?: string;
}

export interface KnowledgeArticle {
  id: string;
  title: string;
  slug: string;
  summary?: string;
  content: string;
  categoryId?: string;
  categoryName?: string;
  visibility: ArticleVisibility;
  status: ArticleStatus;
  tags?: string;
  createdBy: string;
  createdAt: string;
  updatedBy?: string;
  updatedAt?: string;
  publishedAt?: string;
}

export interface GeneratedDocument {
  id: string;
  documentNumber: string;
  templateId: string;
  templateName: string;
  templateVersionId?: string;
  organizationId?: string;
  organizationName?: string;
  contactId?: string;
  contactName?: string;
  projectId?: string;
  projectName?: string;
  opportunityId?: string;
  contractId?: string;
  title: string;
  resolvedContent: string;
  status: DocumentStatus;
  filePath?: string;
  generatedBy: string;
  generatedAt: string;
  finalizedAt?: string;
}

export interface DashboardSummary {
  totalTemplates: number;
  activeArticles: number;
  mostUsedTemplate?: {
    id: string;
    name: string;
    usageCount: number;
  };
  downloadsThisMonth: number;
}

export interface TokenDefinition {
  key: string;
  displayName: string;
  category: string;
  description: string;
  sampleValue: string;
}

export interface ValidateTokensResponse {
  valid: boolean;
  validTokensFound: string[];
  unknownTokensFound: string[];
}

export interface TokenResolutionRequest {
  templateId: string;
  organizationId?: string;
  contactId?: string;
  projectId?: string;
  opportunityId?: string;
  contractId?: string;
}

export interface TokenResolutionResponse {
  templateId: string;
  resolvedTokens: Record<string, string>;
  missingRequiredTokens: string[];
  resolvedContent: string;
}

export interface GenerateDocumentRequest {
  templateId: string;
  organizationId?: string;
  contactId?: string;
  projectId?: string;
  opportunityId?: string;
  contractId?: string;
  customTitle?: string;
}

export interface SearchResult {
  query: string;
  templates: DocumentTemplate[];
  articles: KnowledgeArticle[];
}
