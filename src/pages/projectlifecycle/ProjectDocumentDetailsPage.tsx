import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  CheckCircle,
  ChevronDown,
  CloudUpload,
  FileText,
  FolderOpen,
  User,
  History,
  Download,
  Share2,
  AlertCircle,
  Loader2
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  getDocumentByType,
  getProjectById,
  getProjectDocumentHistory,
  updateDocumentStatus,
  uploadNewVersion,
  getDocumentVersionFileBlobUrl,
  type ProjectDocumentResponse,
  type ProjectResponse,
  type DocumentVersionResponse,
  type DocumentStatus
} from "../../services/projectLifecycleService";

// Status configuration for badges and styling
const STATUS_CONFIG: Record<DocumentStatus, { label: string; dot: string; bg: string; text: string; border: string }> = {
  NOT_STARTED: { label: "Not Started", dot: "bg-slate-400", bg: "bg-slate-500/10", text: "text-slate-300", border: "border-slate-500/20" },
  DRAFT:       { label: "Draft",       dot: "bg-blue-400",    bg: "bg-blue-500/10",    text: "text-blue-300",   border: "border-blue-500/20" },
  IN_REVIEW:   { label: "In Review",   dot: "bg-amber-400",   bg: "bg-amber-500/10",   text: "text-amber-300",  border: "border-amber-500/20" },
  APPROVED:    { label: "Approved",    dot: "bg-emerald-400", bg: "bg-emerald-500/10", text: "text-emerald-300",border: "border-emerald-500/20" },
  SUPERSEDED:  { label: "Superseded",  dot: "bg-purple-400",  bg: "bg-purple-500/10",  text: "text-purple-300", border: "border-purple-500/20" },
};

const STATUS_OPTIONS: DocumentStatus[] = ["NOT_STARTED", "DRAFT", "IN_REVIEW", "APPROVED", "SUPERSEDED"];

const ProjectDocumentDetailsPage: React.FC = () => {
  const { id: projectId, docType } = useParams<{ id: string; docType: string }>();
  const navigate = useNavigate();

  // Data states
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [document, setDocument] = useState<ProjectDocumentResponse | null>(null);
  const [versions, setVersions] = useState<DocumentVersionResponse[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<DocumentVersionResponse | null>(null);
  
  // UI states
  const [loading, setLoading] = useState(true);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState(false);
  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);
  const [historyDropdownOpen, setHistoryDropdownOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const historyRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (statusRef.current && !statusRef.current.contains(event.target as Node)) {
        setStatusDropdownOpen(false);
      }
      if (historyRef.current && !historyRef.current.contains(event.target as Node)) {
        setHistoryDropdownOpen(false);
      }
    };
    window.document.addEventListener("mousedown", handleClickOutside);
    return () => window.document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch initial data
  useEffect(() => {
    if (!projectId || !docType) return;
    
    const loadData = async () => {
      setLoading(true);
      try {
        const projData = await getProjectById(projectId);
        setProject(projData);

        const docData = await getDocumentByType(projectId, docType);
        setDocument(docData);

        const historyData = await getProjectDocumentHistory(docData.id);
        setVersions(historyData);

        if (historyData.length > 0) {
          // Select the latest version by default
          setSelectedVersion(historyData[0]);
        }
      } catch (err) {
        console.error("Error loading document details:", err);
        showToast("Failed to load document details.", "error");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [projectId, docType]);

  // Load PDF when selectedVersion changes
  useEffect(() => {
    if (!selectedVersion?.id) {
      setPdfBlobUrl(null);
      return;
    }
    
    let active = true;
    setPdfLoading(true);
    setPdfError(false);

    getDocumentVersionFileBlobUrl(selectedVersion.id)
      .then((url) => {
        if (active) {
          setPdfBlobUrl(url);
        } else {
          URL.revokeObjectURL(url);
        }
      })
      .catch((err) => {
        console.error("Error loading PDF blob:", err);
        if (active) setPdfError(true);
      })
      .finally(() => {
        if (active) setPdfLoading(false);
      });

    return () => {
      active = false;
      if (pdfBlobUrl) {
        URL.revokeObjectURL(pdfBlobUrl);
      }
    };
  }, [selectedVersion]);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Handle status update
  const handleStatusChange = async (newStatus: DocumentStatus) => {
    if (!projectId || !docType || !document) return;
    try {
      const updated = await updateDocumentStatus(projectId, docType, newStatus);
      setDocument(updated);
      showToast(`Status updated to ${STATUS_CONFIG[newStatus].label}`, "success");
      setStatusDropdownOpen(false);
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Failed to update status.", "error");
    }
  };

  // Handle new file upload (no-overwrite versioning)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !projectId || !docType || !document) return;

    if (!file.type.includes("pdf")) {
      showToast("Only PDF files are supported in this view.", "error");
      return;
    }

    setUploading(true);
    try {
      const newVersion = await uploadNewVersion(projectId, docType, file);
      showToast("New version uploaded successfully.", "success");
      
      // Refresh document & history
      const docData = await getDocumentByType(projectId, docType);
      setDocument(docData);

      const historyData = await getProjectDocumentHistory(docData.id);
      setVersions(historyData);

      // Select the newly uploaded version
      const newlyUploaded = historyData.find(v => v.versionNumber === newVersion.versionNumber) || historyData[0];
      setSelectedVersion(newlyUploaded);
    } catch (err: any) {
      showToast(err?.response?.data?.message || "Failed to upload new version.", "error");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  if (loading) {
    return (
      <DashboardLayout pageTitle="Loading Document Details...">
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#0d9488] border-t-transparent" />
        </div>
      </DashboardLayout>
    );
  }

  if (!document || !project) {
    return (
      <DashboardLayout pageTitle="Document Not Found">
        <div className="py-20 text-center">
          <AlertCircle size={48} className="mx-auto mb-4 text-rose-500" />
          <h2 className="text-xl font-bold text-white mb-2">Document Not Found</h2>
          <p className="text-gray-400 mb-6">We couldn't retrieve the specified document details.</p>
          <button
            onClick={() => navigate(`/projects/${projectId}`)}
            className="inline-flex items-center gap-2 rounded-xl bg-white/5 border border-white/10 px-4 py-2 text-sm text-gray-300 hover:text-white transition"
          >
            <ArrowLeft size={16} /> Back to Project
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const currentStatusConfig = STATUS_CONFIG[document.status] || STATUS_CONFIG.NOT_STARTED;
  const displayVersion = selectedVersion ? `v${selectedVersion.versionNumber}.0` : `v${document.currentVersion}.0`;
  const isLatestSelected = selectedVersion && selectedVersion.versionNumber === document.currentVersion;

  return (
    <DashboardLayout pageTitle={`${document.title} - Details`}>
      <div className="space-y-6 flex flex-col min-h-[calc(100vh-80px)]">
        
        {/* Toast Notification */}
        {toast && (
          <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm font-semibold shadow-2xl ${
            toast.type === "success" 
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300" 
              : "bg-rose-500/10 border-rose-500/30 text-rose-300"
          }`}>
            <CheckCircle size={16} />
            {toast.message}
          </div>
        )}

        {/* Top Navigation */}
        <div>
          <button
            onClick={() => navigate(`/projects/${projectId}`)}
            className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition"
          >
            <ArrowLeft size={16} />
            Back to Project Documents
          </button>
        </div>

        {/* Header Section */}
        <div className="flex flex-col gap-4 border-b border-white/5 pb-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4">
            <div className="hidden rounded-xl bg-[#0d9488]/10 p-3 text-[#0d9488] sm:flex">
              <FileText size={24} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold text-white">{document.title}</h1>
                <span className="text-sm font-medium text-gray-400 bg-white/5 px-2.5 py-0.5 rounded-lg border border-white/5">
                  {displayVersion} {!isLatestSelected && selectedVersion && "(Viewing History)"}
                </span>
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${currentStatusConfig.bg} ${currentStatusConfig.text} ${currentStatusConfig.border}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${currentStatusConfig.dot}`} />
                  {currentStatusConfig.label}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-1 uppercase tracking-wider">{document.documentType}</p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            
            {/* Update Status Dropdown */}
            <div ref={statusRef} className="relative">
              <button
                onClick={() => setStatusDropdownOpen(!statusDropdownOpen)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1e2028] border border-white/10 text-white hover:bg-white/5 text-sm font-semibold transition"
              >
                Update Status
                <ChevronDown size={16} className={`text-gray-400 transition-transform ${statusDropdownOpen ? "rotate-180" : ""}`} />
              </button>
              
              {statusDropdownOpen && (
                <div className="absolute right-0 top-12 z-30 bg-[#1e2028] border border-white/10 rounded-xl shadow-2xl py-1 w-52">
                  {STATUS_OPTIONS.map((statusVal) => {
                    const cfg = STATUS_CONFIG[statusVal];
                    return (
                      <button
                        key={statusVal}
                        onClick={() => handleStatusChange(statusVal)}
                        className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-2.5 ${cfg.text} hover:bg-white/5 transition`}
                      >
                        <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                        {cfg.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Upload New Version Button */}
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-gray-300 transition hover:bg-white/5 disabled:opacity-50"
            >
              {uploading ? <Loader2 size={15} className="animate-spin" /> : <CloudUpload size={15} />}
              Upload New Version
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={handleFileUpload}
            />

            {/* Version History Dropdown */}
            <div ref={historyRef} className="relative">
              <button
                onClick={() => setHistoryDropdownOpen(!historyDropdownOpen)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1e2028] border border-white/10 text-white hover:bg-white/5 text-sm font-semibold transition"
              >
                <History size={15} />
                Version History
                <ChevronDown size={16} className={`text-gray-400 transition-transform ${historyDropdownOpen ? "rotate-180" : ""}`} />
              </button>

              {historyDropdownOpen && (
                <div className="absolute right-0 top-12 z-30 bg-[#1e2028] border border-white/10 rounded-xl shadow-2xl py-2 w-72 max-h-80 overflow-y-auto">
                  <div className="px-4 py-1 text-xs font-semibold text-gray-500 uppercase border-b border-white/5 mb-1">
                    Select a version to view
                  </div>
                  {versions.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => {
                        setSelectedVersion(v);
                        setHistoryDropdownOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-sm flex flex-col gap-1 border-b border-white/5 last:border-0 hover:bg-white/5 transition ${
                        selectedVersion?.id === v.id ? "bg-[#0d9488]/10 text-white font-medium" : "text-gray-300"
                      }`}
                    >
                      <div className="flex justify-between items-center w-full">
                        <span>Version {v.versionNumber}.0</span>
                        {v.versionNumber === document.currentVersion && (
                          <span className="text-[10px] bg-[#0d9488]/20 text-[#2dd4bf] px-1.5 py-0.5 rounded">Active</span>
                        )}
                      </div>
                      <span className="text-xs text-gray-500">
                        Uploaded on {v.uploadedDate ? new Date(v.uploadedDate).toLocaleDateString() : "N/A"}
                      </span>
                    </button>
                  ))}
                  {versions.length === 0 && (
                    <div className="px-4 py-3 text-sm text-gray-500 text-center">No versions found</div>
                  )}
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Metadata Section */}
        <div className="grid gap-4 rounded-2xl border border-white/5 bg-[#15171e] p-4 sm:grid-cols-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/5 rounded-xl text-gray-400">
              <Calendar size={18} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Upload Date</p>
              <p className="text-sm font-semibold text-white">
                {selectedVersion?.uploadedDate ? new Date(selectedVersion.uploadedDate).toLocaleDateString(undefined, {
                  year: "numeric",
                  month: "long",
                  day: "numeric"
                }) : "N/A"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/5 rounded-xl text-gray-400">
              <FolderOpen size={18} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Project</p>
              <p className="text-sm font-semibold text-white truncate max-w-[200px]">
                {project.projectName} ({project.projectNumber})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/5 rounded-xl text-gray-400">
              <User size={18} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Uploaded By</p>
              <p className="text-sm font-semibold text-white">
                {selectedVersion?.uploadedByName || "N/A"}
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Section - Document Viewer */}
        <div className="flex-1 min-h-[500px] flex flex-col overflow-hidden rounded-2xl border border-white/5 bg-[#15171e]">
          <div className="flex items-center justify-between border-b border-white/5 bg-[#1e2028] px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-300">
              <FileText size={16} className="text-[#2dd4bf]" />
              {selectedVersion ? `Viewing Version ${selectedVersion.versionNumber}.0` : "No Document Selected"}
            </div>
            {pdfBlobUrl && (
              <div className="flex items-center gap-2">
                <a
                  href={pdfBlobUrl}
                  download={selectedVersion?.uploadedFile?.split("/").pop() || "document.pdf"}
                  className="rounded-lg p-2 text-gray-400 transition hover:bg-white/5 hover:text-white"
                  title="Download File"
                >
                  <Download size={18} />
                </a>
                <a
                  href={pdfBlobUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg p-2 text-gray-400 transition hover:bg-white/5 hover:text-white"
                  title="Open in new tab"
                >
                  <Share2 size={18} />
                </a>
              </div>
            )}
          </div>

          <div className="flex-1 min-h-[500px] w-full bg-[#0f1117] flex items-center justify-center relative">
            {pdfLoading ? (
              <div className="flex flex-col items-center justify-center gap-3">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#0d9488] border-t-transparent" />
                <span className="text-sm text-gray-400">Loading document...</span>
              </div>
            ) : pdfBlobUrl && !pdfError ? (
              <iframe
                src={pdfBlobUrl}
                title="Document PDF Viewer"
                className="w-full h-full min-h-[500px] border-0"
              />
            ) : (
              <div className="flex flex-col items-center justify-center p-8 text-center max-w-sm">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
                  <CloudUpload size={32} className="text-gray-500" />
                </div>
                <h3 className="font-semibold text-white mb-1">No Document File</h3>
                <p className="text-sm text-gray-500 mb-4">
                  {pdfError
                    ? "An error occurred while loading this document file."
                    : "No file has been uploaded for this document type."}
                </p>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 bg-[#0d9488] text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-[#0f766e] transition"
                >
                  <CloudUpload size={16} /> Upload Now
                </button>
              </div>
            )}
          </div>
        </div>

      </div>
    </DashboardLayout>
  );
};

export default ProjectDocumentDetailsPage;
