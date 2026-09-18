import api from "../api/axiosConfig";

export interface AiSummary {
  knowledgeId: string;
  summary: string | null;
  generatedAt: string | null;
  cached: boolean;
  outdated: boolean;
  enabled: boolean;
}

export interface SummarySource {
  kind: "articles" | "templates" | "documents" | "library" | "library-documents";
  id: string;
  title?: string;
  fileUrl?: string;
  fileName?: string;
}

export async function requestAiSummary(source: SummarySource, generate: boolean, regenerate = false, signal?: AbortSignal): Promise<AiSummary> {
  const path = `/api/v1/knowledge-hub/${source.kind}/${encodeURIComponent(source.id)}/ai-summary`;
  // Do not use the legacy POST fallback: retries can repeat a paid generation request.
  if (source.kind === "library") {
    const body = new FormData();
    body.append("title", source.title ?? "");
    if (source.fileUrl) {
      // Existing Knowledge Library uploads are data URLs. Never fetch arbitrary remote URLs.
      if (!source.fileUrl.startsWith("data:")) throw new Error("The stored document is unavailable. Please upload it again.");
      const blob = await (await fetch(source.fileUrl, { signal })).blob();
      body.append("file", blob, source.fileName ?? "document.pdf");
    }
    const response = await api.post<AiSummary>(path, body, {
      params: { generate, regenerate }, signal, headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  }
  const response = generate
    ? await api.post<AiSummary>(path, null, { params: { regenerate }, signal })
    : await api.get<AiSummary>(path, { signal });
  return response.data;
}

export function summaryErrorMessage(error: unknown): string {
  // Status-based messages avoid rendering arbitrary server/provider response bodies.
  const status = (error as { response?: { status?: number } })?.response?.status;
  switch (status) {
    case 400: return "This summary request is invalid. Reload the item and try again.";
    case 401: return "Please sign in to use AI Summary.";
    case 403: return "You do not have permission to summarize this item.";
    case 404: return "This Knowledge Hub item could not be found.";
    case 409: return "A summary is already running or the content changed. Please wait, then try again.";
    case 413: return "This document exceeds the configured size limit. Please use a smaller document.";
    case 415: return "This document format is not supported. Use PDF, DOCX, TXT, Markdown, CSV or HTML.";
    case 422: return "No usable document text could be extracted. Check for an empty, scanned, password-protected, missing or damaged file.";
    case 429: return "AI Summary is busy or its quota is exhausted. Please try again later.";
    case 503: return "AI Summary is disabled or unavailable. Please contact your administrator.";
    case 504: return "Summary generation timed out. Please try again or use a smaller document.";
    default: return "Unable to generate the summary. Please try again.";
  }
}
