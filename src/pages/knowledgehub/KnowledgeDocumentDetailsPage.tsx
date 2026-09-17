import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  CloudUpload,
  FileText,
  History,
  Download,
  Printer,
  ShieldCheck,
  AlertCircle
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import KnowledgeAiSummary from "../../components/KnowledgeAiSummary";

interface DocVersion {
  versionNumber: number;
  fileName: string;
  uploadedDate: string;
  fileUrl: string;
}

interface KnowledgeDoc {
  id: string;
  categoryId: string;
  title: string;
  status: 'NOT_STARTED' | 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'SUPERSEDED';
  currentVersion: number;
  updatedAt: string;
  versions: DocVersion[];
}

const STATUS_CONFIG = {
  NOT_STARTED: { label: "Not Started", dot: "bg-slate-400", bg: "bg-slate-500/10", text: "text-slate-300", border: "border-slate-500/20" },
  DRAFT:       { label: "Draft",       dot: "bg-blue-400",    bg: "bg-blue-500/10",    text: "text-blue-300",   border: "border-blue-500/20" },
  IN_REVIEW:   { label: "In Review",   dot: "bg-amber-400",   bg: "bg-amber-500/10",   text: "text-amber-300",  border: "border-amber-500/20" },
  APPROVED:    { label: "Approved",    dot: "bg-blue-400", bg: "bg-blue-500/10", text: "text-blue-300",border: "border-blue-500/20" },
  SUPERSEDED:  { label: "Superseded",  dot: "bg-purple-400",  bg: "bg-purple-500/10",  text: "text-purple-300", border: "border-purple-500/20" },
};

const STATUS_OPTIONS: (keyof typeof STATUS_CONFIG)[] = ["NOT_STARTED", "DRAFT", "IN_REVIEW", "APPROVED", "SUPERSEDED"];

export default function KnowledgeDocumentDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [doc, setDoc] = useState<KnowledgeDoc | null>(null);
  const [selectedVersion, setSelectedVersion] = useState<DocVersion | null>(null);
  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);
  const [historyDropdownOpen, setHistoryDropdownOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const historyRef = useRef<HTMLDivElement>(null);

  // Load document from localStorage
  useEffect(() => {
    if (!id) return;
    const stored = localStorage.getItem("paymedia_knowledge_docs");
    if (stored) {
      const docs: KnowledgeDoc[] = JSON.parse(stored);
      const found = docs.find((d) => d.id === id);
      if (found) {
        setDoc(found);
        if (found.versions.length > 0) {
          // Newest version first
          const sorted = [...found.versions].sort((a, b) => b.versionNumber - a.versionNumber);
          setSelectedVersion(sorted[0]);
        }
      }
    }
  }, [id]);

  // Click away listener for dropdowns
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (statusRef.current && !statusRef.current.contains(e.target as Node)) {
        setStatusDropdownOpen(false);
      }
      if (historyRef.current && !historyRef.current.contains(e.target as Node)) {
        setHistoryDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const saveDocToLocalStorage = (updatedDoc: KnowledgeDoc) => {
    const stored = localStorage.getItem("paymedia_knowledge_docs");
    if (stored) {
      const docs: KnowledgeDoc[] = JSON.parse(stored);
      const updatedList = docs.map((d) => (d.id === updatedDoc.id ? updatedDoc : d));
      localStorage.setItem("paymedia_knowledge_docs", JSON.stringify(updatedList));
      setDoc(updatedDoc);
    }
  };

  const handleStatusChange = (newStatus: keyof typeof STATUS_CONFIG) => {
    if (!doc) return;
    const updated = {
      ...doc,
      status: newStatus,
      updatedAt: new Date().toISOString()
    };
    saveDocToLocalStorage(updated);
    showToast(`Status updated to ${STATUS_CONFIG[newStatus].label}`, "success");
    setStatusDropdownOpen(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !doc) return;

    if (!/\.(pdf|docx|txt|md|csv|html|htm)$/i.test(file.name)) {
      showToast("Use PDF, DOCX, TXT, Markdown, CSV or HTML files.", "error");
      return;
    }

    setUploading(true);
    const reader = new FileReader();
    reader.onload = () => {
      const base64Data = reader.result as string;
      const nextVersionNumber = doc.currentVersion + 1;
      const newVersion: DocVersion = {
        versionNumber: nextVersionNumber,
        fileName: file.name,
        uploadedDate: new Date().toLocaleDateString(),
        fileUrl: base64Data
      };

      const updated = {
        ...doc,
        currentVersion: nextVersionNumber,
        status: "DRAFT" as const,
        updatedAt: new Date().toISOString(),
        versions: [newVersion, ...doc.versions]
      };

      try {
        saveDocToLocalStorage(updated);
        setSelectedVersion(newVersion);
        showToast("New version uploaded successfully.", "success");
      } catch {
        showToast("Browser storage is full. Please use a smaller document.", "error");
      } finally {
        setUploading(false);
      }
    };
    reader.onerror = () => {
      setUploading(false);
      showToast("Unable to read this document. Please try again.", "error");
    };
    reader.readAsDataURL(file);
  };

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  if (!doc) {
    return (
      <DashboardLayout pageTitle="Document Not Found">
        <div className="py-20 text-center">
          <AlertCircle size={48} className="mx-auto mb-4 text-rose-500" />
          <h2 className="text-xl font-bold text-white mb-2">Document Not Found</h2>
          <p className="text-gray-400 mb-6">We couldn't retrieve the specified document details.</p>
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 rounded-xl bg-white/5 border border-white/10 px-4 py-2 text-sm text-gray-300 hover:text-white transition"
          >
            <ArrowLeft size={16} /> Go Back
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const currentStatusConfig = STATUS_CONFIG[doc.status] || STATUS_CONFIG.NOT_STARTED;
  const displayVersion = selectedVersion ? `v${selectedVersion.versionNumber}.0` : `v${doc.currentVersion}.0`;
  const isLatestSelected = selectedVersion && selectedVersion.versionNumber === doc.currentVersion;

  return (
    <DashboardLayout pageTitle={`${doc.title} - Details`}>
      <div className="space-y-6 flex flex-col min-h-[calc(100vh-80px)]">

        {/* Toast Notification */}
        {toast && (
          <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm font-semibold shadow-2xl ${
            toast.type === "success"
              ? "bg-blue-500/10 border-blue-500/30 text-blue-300"
              : "bg-rose-500/10 border-rose-500/30 text-rose-300"
          }`}>
            <CheckCircle2 size={16} />
            {toast.message}
          </div>
        )}

        {/* Top Navigation */}
        <div>
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition"
          >
            <ArrowLeft size={16} />
            Back to Category Library
          </button>
        </div>

        {/* Header Section */}
        <div className="flex flex-col gap-4 border-b border-white/5 pb-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4">
            <div className="hidden rounded-xl bg-[#2563eb]/10 p-3 text-[#2563eb] sm:flex">
              <FileText size={24} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold text-white">{doc.title}</h1>
                <span className="text-sm font-medium text-gray-400 bg-white/5 px-2.5 py-0.5 rounded-lg border border-white/5">
                  {displayVersion} {!isLatestSelected && selectedVersion && "(Viewing History)"}
                </span>
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${currentStatusConfig.bg} ${currentStatusConfig.text} ${currentStatusConfig.border}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${currentStatusConfig.dot}`} />
                  {currentStatusConfig.label}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-1 uppercase tracking-wider">Knowledge Library Document</p>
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
                        <span className={`h-2 w-2 rounded-full ${cfg.dot}`} />
                        {cfg.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Upload New Version */}
            <div>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept=".pdf,.docx,.txt,.md,.csv,.html,.htm"
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1e2028] border border-white/10 text-white hover:bg-white/5 text-sm font-semibold transition disabled:opacity-50"
              >
                {uploading ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border border-blue-500 border-t-transparent" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <CloudUpload size={16} className="text-[#60a5fa]" />
                    Upload New Version
                  </>
                )}
              </button>
            </div>

            {/* Version History Dropdown */}
            {doc.versions.length >= 1 && (
              <div ref={historyRef} className="relative">
                <button
                  onClick={() => setHistoryDropdownOpen(!historyDropdownOpen)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1e2028] border border-white/10 text-white hover:bg-white/5 text-sm font-semibold transition"
                >
                  <History size={16} className="text-gray-400" />
                  Version History
                  <ChevronDown size={16} className={`text-gray-400 transition-transform ${historyDropdownOpen ? "rotate-180" : ""}`} />
                </button>

                {historyDropdownOpen && (
                  <div className="absolute right-0 top-12 z-30 bg-[#1e2028] border border-white/10 rounded-xl shadow-2xl py-1 w-64">
                    <div className="px-4 py-2 text-[10px] font-bold text-gray-500 uppercase tracking-widest border-b border-white/5">
                      Select a version to view
                    </div>
                    <div className="max-h-60 overflow-y-auto">
                      {doc.versions.map((ver) => {
                        const isSelected = selectedVersion?.versionNumber === ver.versionNumber;
                        const isLatest = ver.versionNumber === doc.currentVersion;
                        return (
                          <button
                            key={ver.versionNumber}
                            onClick={() => {
                              setSelectedVersion(ver);
                              setHistoryDropdownOpen(false);
                            }}
                            className={`w-full text-left px-4 py-3 hover:bg-white/5 transition flex flex-col gap-0.5 border-b border-white/5 last:border-0 ${
                              isSelected ? "bg-white/5" : ""
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-sm text-white">Version {ver.versionNumber}.0</span>
                              {isLatest && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                                  Active
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-gray-400">
                              Uploaded on {ver.uploadedDate}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Metadata Details Row */}
        <div className="grid gap-4 rounded-2xl border border-white/5 bg-[#15171e] p-4 text-sm text-gray-300 md:grid-cols-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-gray-500">UPLOAD DATE</p>
            <p className="mt-1 font-semibold text-white">
              {selectedVersion ? selectedVersion.uploadedDate : new Date(doc.updatedAt).toLocaleDateString()}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-gray-500">CATEGORY</p>
            <p className="mt-1 font-semibold text-white capitalize">{doc.categoryId.replace("-", " & ")}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-gray-500">UPLOADED BY</p>
            <p className="mt-1 font-semibold text-white">Admin</p>
          </div>
        </div>

        <KnowledgeAiSummary key={`${doc.id}:${selectedVersion?.versionNumber ?? 0}`} source={{
          kind: "library", id: doc.id, title: doc.title,
          fileUrl: selectedVersion?.fileUrl, fileName: selectedVersion?.fileName,
        }} revision={doc.updatedAt} />

        {/* PDF Viewer Block */}
        <div className="flex-1 overflow-hidden rounded-2xl border border-white/5 bg-[#15171e] flex flex-col">
          <div className="flex items-center justify-between border-b border-white/5 bg-[#1e2028] px-4 py-3 shrink-0">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-300">
              <ShieldCheck size={16} className="text-[#60a5fa]" />
              {selectedVersion ? selectedVersion.fileName : "Document File"}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => window.print()} className="rounded-lg p-2 text-gray-400 transition hover:bg-white/5 hover:text-white" aria-label="Print Document">
                <Printer size={17} />
              </button>
              {selectedVersion && (
                <a href={selectedVersion.fileUrl} download={selectedVersion.fileName} className="rounded-lg p-2 text-gray-400 transition hover:bg-white/5 hover:text-white" aria-label="Download Document">
                  <Download size={17} />
                </a>
              )}
            </div>
          </div>

          <div className="flex-1 min-h-[500px] bg-[#0f1117]">
            {selectedVersion?.fileUrl && /\.(pdf|txt)$/i.test(selectedVersion.fileName) ? (
              <iframe
                src={selectedVersion.fileUrl}
                sandbox=""
                title="Document PDF Preview"
                className="h-full min-h-[500px] w-full border-0"
              />
            ) : (
              <div className="flex h-full min-h-[500px] flex-col items-center justify-center p-8 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
                  <FileText size={32} className="text-gray-500" />
                </div>
                <p className="font-semibold text-white">{selectedVersion?.fileUrl ? "Preview unavailable for this format" : "No Document Uploaded"}</p>
                <p className="mt-1 text-sm text-gray-500">{selectedVersion?.fileUrl ? "Download the file to view it, or generate an AI summary above." : "Upload a PDF, DOCX or text document to get started."}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
