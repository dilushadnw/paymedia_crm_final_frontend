import axiosInstance from "../api/axiosConfig";
import type {
  DashboardSummary,
  SearchResult,
  DocumentTemplate,
  TemplateCategory,
  TokenDefinition,
  ValidateTokensResponse,
  DocumentTemplateVersion,
  TokenResolutionRequest,
  TokenResolutionResponse,
  GenerateDocumentRequest,
  GeneratedDocument,
  KnowledgeArticle,
  KnowledgeCategory,
  KnowledgeLibraryDocument,
} from "../types/knowledgeHub";

const BASE_V1 = "/api/v1";
const BASE_DEFAULT = "/api";

async function getWithFallback<T>(primaryPath: string, fallbackPath: string, params?: Record<string, unknown>): Promise<T> {
  try {
    const res = await axiosInstance.get<T>(primaryPath, { params });
    return res.data;
  } catch (err) {
    const res = await axiosInstance.get<T>(fallbackPath, { params });
    return res.data;
  }
}

async function postWithFallback<T>(primaryPath: string, fallbackPath: string, body?: unknown): Promise<T> {
  try {
    const res = await axiosInstance.post<T>(primaryPath, body);
    return res.data;
  } catch (err) {
    const res = await axiosInstance.post<T>(fallbackPath, body);
    return res.data;
  }
}

export const knowledgeHubService = {
  // Dashboard & Search
  getDashboardSummary: async (): Promise<DashboardSummary> => {
    return getWithFallback<DashboardSummary>(
      `${BASE_V1}/knowledge-hub/dashboard`,
      `${BASE_DEFAULT}/knowledge-hub/dashboard`
    );
  },

  search: async (query: string): Promise<SearchResult> => {
    return getWithFallback<SearchResult>(
      `${BASE_V1}/knowledge-hub/search`,
      `${BASE_DEFAULT}/knowledge-hub/search`,
      { q: query }
    );
  },

  // Templates & Categories
  getTemplates: async (params?: { categoryId?: string; status?: string; search?: string }): Promise<DocumentTemplate[]> => {
    return getWithFallback<DocumentTemplate[]>(
      `${BASE_V1}/document-templates`,
      `${BASE_DEFAULT}/document-templates`,
      params
    );
  },

  getTemplateCategories: async (): Promise<TemplateCategory[]> => {
    return getWithFallback<TemplateCategory[]>(
      `${BASE_V1}/document-templates/categories`,
      `${BASE_DEFAULT}/document-templates/categories`
    );
  },

  getTokens: async (): Promise<TokenDefinition[]> => {
    return getWithFallback<TokenDefinition[]>(
      `${BASE_V1}/document-templates/tokens`,
      `${BASE_DEFAULT}/document-templates/tokens`
    );
  },

  validateTokens: async (content: string): Promise<ValidateTokensResponse> => {
    return postWithFallback<ValidateTokensResponse>(
      `${BASE_V1}/document-templates/validate-tokens`,
      `${BASE_DEFAULT}/document-templates/validate-tokens`,
      { content }
    );
  },

  getTemplateById: async (id: string): Promise<DocumentTemplate> => {
    return getWithFallback<DocumentTemplate>(
      `${BASE_V1}/document-templates/${id}`,
      `${BASE_DEFAULT}/document-templates/${id}`
    );
  },

  createTemplate: async (payload: Partial<DocumentTemplate>): Promise<DocumentTemplate> => {
    return postWithFallback<DocumentTemplate>(
      `${BASE_V1}/document-templates`,
      `${BASE_DEFAULT}/document-templates`,
      payload
    );
  },

  updateTemplate: async (id: string, payload: Partial<DocumentTemplate>): Promise<DocumentTemplate> => {
    try {
      const res = await axiosInstance.put<DocumentTemplate>(`${BASE_V1}/document-templates/${id}`, payload);
      return res.data;
    } catch {
      const res = await axiosInstance.put<DocumentTemplate>(`${BASE_DEFAULT}/document-templates/${id}`, payload);
      return res.data;
    }
  },

  publishTemplate: async (id: string): Promise<DocumentTemplate> => {
    return postWithFallback<DocumentTemplate>(
      `${BASE_V1}/document-templates/${id}/publish`,
      `${BASE_DEFAULT}/document-templates/${id}/publish`
    );
  },

  duplicateTemplate: async (id: string): Promise<DocumentTemplate> => {
    return postWithFallback<DocumentTemplate>(
      `${BASE_V1}/document-templates/${id}/duplicate`,
      `${BASE_DEFAULT}/document-templates/${id}/duplicate`
    );
  },

  getTemplateVersions: async (id: string): Promise<DocumentTemplateVersion[]> => {
    return getWithFallback<DocumentTemplateVersion[]>(
      `${BASE_V1}/document-templates/${id}/versions`,
      `${BASE_DEFAULT}/document-templates/${id}/versions`
    );
  },

  // Document Generation
  previewDocument: async (request: TokenResolutionRequest): Promise<TokenResolutionResponse> => {
    return postWithFallback<TokenResolutionResponse>(
      `${BASE_V1}/document-generation/preview`,
      `${BASE_DEFAULT}/document-generation/preview`,
      request
    );
  },

  generateDocument: async (request: GenerateDocumentRequest): Promise<GeneratedDocument> => {
    return postWithFallback<GeneratedDocument>(
      `${BASE_V1}/document-generation/generate`,
      `${BASE_DEFAULT}/document-generation/generate`,
      request
    );
  },

  getGeneratedDocuments: async (): Promise<GeneratedDocument[]> => {
    return getWithFallback<GeneratedDocument[]>(
      `${BASE_V1}/document-generation/documents`,
      `${BASE_DEFAULT}/document-generation/documents`
    );
  },

  getGeneratedDocumentById: async (id: string): Promise<GeneratedDocument> => {
    return getWithFallback<GeneratedDocument>(
      `${BASE_V1}/document-generation/documents/${id}`,
      `${BASE_DEFAULT}/document-generation/documents/${id}`
    );
  },

  // Knowledge Articles & Categories
  getArticles: async (params?: { categoryId?: string; status?: string; search?: string }): Promise<KnowledgeArticle[]> => {
    return getWithFallback<KnowledgeArticle[]>(
      `${BASE_V1}/knowledge-articles`,
      `${BASE_DEFAULT}/knowledge-articles`,
      params
    );
  },

  getArticleCategories: async (): Promise<KnowledgeCategory[]> => {
    return getWithFallback<KnowledgeCategory[]>(
      `${BASE_V1}/knowledge-articles/categories`,
      `${BASE_DEFAULT}/knowledge-articles/categories`
    );
  },

  getArticleById: async (id: string): Promise<KnowledgeArticle> => {
    return getWithFallback<KnowledgeArticle>(
      `${BASE_V1}/knowledge-articles/${id}`,
      `${BASE_DEFAULT}/knowledge-articles/${id}`
    );
  },

  createArticle: async (payload: Partial<KnowledgeArticle>): Promise<KnowledgeArticle> => {
    return postWithFallback<KnowledgeArticle>(
      `${BASE_V1}/knowledge-articles`,
      `${BASE_DEFAULT}/knowledge-articles`,
      payload
    );
  },

  updateArticle: async (id: string, payload: Partial<KnowledgeArticle>): Promise<KnowledgeArticle> => {
    try {
      const res = await axiosInstance.put<KnowledgeArticle>(`${BASE_V1}/knowledge-articles/${id}`, payload);
      return res.data;
    } catch {
      const res = await axiosInstance.put<KnowledgeArticle>(`${BASE_DEFAULT}/knowledge-articles/${id}`, payload);
      return res.data;
    }
  },

  // ── Knowledge Library Documents (server-persisted uploads) ──────────────────

  getLibraryDocuments: async (params?: { category?: string; search?: string }): Promise<KnowledgeLibraryDocument[]> => {
    return getWithFallback<KnowledgeLibraryDocument[]>(
      `${BASE_V1}/knowledge-hub/library-documents`,
      `${BASE_DEFAULT}/knowledge-hub/library-documents`,
      params as Record<string, unknown>
    );
  },

  getLibraryDocumentById: async (id: string): Promise<KnowledgeLibraryDocument> => {
    return getWithFallback<KnowledgeLibraryDocument>(
      `${BASE_V1}/knowledge-hub/library-documents/${id}`,
      `${BASE_DEFAULT}/knowledge-hub/library-documents/${id}`
    );
  },

  createLibraryDocument: async (title: string, categoryId: string): Promise<KnowledgeLibraryDocument> => {
    return postWithFallback<KnowledgeLibraryDocument>(
      `${BASE_V1}/knowledge-hub/library-documents`,
      `${BASE_DEFAULT}/knowledge-hub/library-documents`,
      { title, categoryId }
    );
  },

  uploadLibraryDocumentVersion: async (id: string, file: File): Promise<KnowledgeLibraryDocument> => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await axiosInstance.post<KnowledgeLibraryDocument>(
      `${BASE_V1}/knowledge-hub/library-documents/${id}/upload`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    return res.data;
  },

  updateLibraryDocumentStatus: async (id: string, status: string): Promise<KnowledgeLibraryDocument> => {
    const res = await axiosInstance.patch<KnowledgeLibraryDocument>(
      `${BASE_V1}/knowledge-hub/library-documents/${id}/status`,
      { status }
    );
    return res.data;
  },

  deleteLibraryDocument: async (id: string): Promise<void> => {
    await axiosInstance.delete(`${BASE_V1}/knowledge-hub/library-documents/${id}`);
  },

  getLibraryDocumentFileBlobUrl: async (id: string): Promise<string> => {
    try {
      const res = await axiosInstance.get(`${BASE_V1}/knowledge-hub/library-documents/${id}/download`, {
        responseType: "blob",
      });
      return URL.createObjectURL(res.data);
    } catch {
      const res = await axiosInstance.get(`${BASE_DEFAULT}/knowledge-hub/library-documents/${id}/download`, {
        responseType: "blob",
      });
      return URL.createObjectURL(res.data);
    }
  },
};
