import React, { useEffect, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  GitBranch,
  Printer,
  ShieldCheck,
  XCircle,
  ChevronDown,
  CloudUpload,
  History,
  X,
  Calendar,
  Layers,
  Sparkles,
  Info,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  getAgreementById,
  getAgreementFileBlobUrl,
  updateAgreementStatus,
  uploadAgreementVersion,
  getAgreementVersions,
  getAgreementVersionFileBlobUrl,
  type AgreementResponse,
  type AgreementStatus,
  type AgreementType,
  type AgreementVersionResponse,
} from "../../services/agreementService";

const TYPE_LABEL: Record<AgreementType, string> = {
  MSA: "Master Agreement",
  NDA: "Non-Disclosure Agreement",
  SLA: "Service Level Agreement",
  PARTNER: "Partner Agreement",
  OTHER: "Agreement",
};

const STATUS_CONFIG: Record<AgreementStatus, { label: string; className: string }> = {
  DRAFT: { label: "Draft", className: "bg-slate-500/10 text-slate-300 border-slate-500/20" },
  ACTIVE: { label: "Active / Executed", className: "bg-blue-500/10 text-blue-300 border-blue-500/20" },
  UNDER_LEGAL_REVIEW: { label: "Under Legal Review", className: "bg-amber-500/10 text-amber-300 border-amber-500/20" },
  EXPIRED: { label: "Expired", className: "bg-rose-500/10 text-rose-300 border-rose-500/20" },
  TERMINATED: { label: "Terminated", className: "bg-red-500/10 text-red-300 border-red-500/20" },
};

const daysUntil = (date?: string) => {
  if (!date) return null;
  const end = new Date(`${date}T00:00:00`);
  const now = new Date();
  const diff = end.getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

const formatDate = (value?: string) => {
  if (!value) return "-";
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
};

const AgreementDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [agreement, setAgreement] = useState<AgreementResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState(false);
  const [saving, setSaving] = useState(false);

  // Versioning states
  const [versions, setVersions] = useState<AgreementVersionResponse[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<AgreementVersionResponse | null>(null);
  const [historyDropdownOpen, setHistoryDropdownOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Upload modal states
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [effectiveDateInput, setEffectiveDateInput] = useState<string>("");
  const [expirationDateInput, setExpirationDateInput] = useState<string>("");
  const [notesInput, setNotesInput] = useState<string>("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const historyRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (historyRef.current && !historyRef.current.contains(event.target as Node)) {
        setHistoryDropdownOpen(false);
      }
    };
    window.document.addEventListener("mousedown", handleClickOutside);
    return () => window.document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const loadData = async (agreementId: string) => {
    try {
      const data = await getAgreementById(agreementId);
      setAgreement(data);

      try {
        const historyList = await getAgreementVersions(data.id);
        setVersions(historyList);
        if (historyList.length > 0) {
          // Select the latest by default
          setSelectedVersion(historyList[0]);
        } else if (data.filePath) {
          const v1: AgreementVersionResponse = {
            id: data.id,
            agreementId: data.id,
            versionNumber: 1,
            filePath: data.filePath,
            fileName: data.fileName || "version_1.pdf",
            uploadedDate: data.createdAt || new Date().toISOString(),
            effectiveDate: data.effectiveDate,
            expirationDate: data.expirationDate,
            versionNotes: "Initial executed agreement",
          };
          setVersions([v1]);
          setSelectedVersion(v1);
        }
      } catch {
        // Fallback if versions fetch fails
        if (data.filePath) {
          const v1: AgreementVersionResponse = {
            id: data.id,
            agreementId: data.id,
            versionNumber: 1,
            filePath: data.filePath,
            fileName: data.fileName || "version_1.pdf",
            uploadedDate: data.createdAt || new Date().toISOString(),
            effectiveDate: data.effectiveDate,
            expirationDate: data.expirationDate,
            versionNotes: "Initial executed agreement",
          };
          setVersions([v1]);
          setSelectedVersion(v1);
        }
      }
    } catch {
      setError("Failed to load agreement details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    void loadData(id);
  }, [id]);

  useEffect(() => {
    if (!agreement) return;

    let active = true;
    setPdfLoading(true);
    setPdfError(false);

    const loadPdf = async () => {
      try {
        let url;
        if (selectedVersion) {
          url = await getAgreementVersionFileBlobUrl(agreement.id, selectedVersion.versionNumber);
        } else {
          url = await getAgreementFileBlobUrl(agreement.id);
        }
        if (active) {
          setPdfBlobUrl(url);
        } else {
          URL.revokeObjectURL(url);
        }
      } catch {
        if (active) setPdfError(true);
      } finally {
        if (active) setPdfLoading(false);
      }
    };

    void loadPdf();

    return () => {
      active = false;
      if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
    };
  }, [agreement, selectedVersion]);

  const handleTerminate = async () => {
    if (!agreement) return;
    const confirmed = window.confirm("Terminate this agreement?");
    if (!confirmed) return;

    setSaving(true);
    try {
      const updated = await updateAgreementStatus(agreement.id, { status: "TERMINATED" });
      setAgreement(updated);
      showToast("Agreement terminated successfully.", "success");
    } catch {
      setError("Failed to terminate agreement.");
    } finally {
      setSaving(false);
    }
  };

  const handleAmendment = async () => {
    if (!agreement) return;
    const notes = window.prompt("Add amendment notes", agreement.amendmentNotes || "");
    if (notes === null) return;

    setSaving(true);
    try {
      const updated = await updateAgreementStatus(agreement.id, {
        status: "UNDER_LEGAL_REVIEW",
        amendmentNotes: notes,
      });
      setAgreement(updated);
      showToast("Amendment created successfully.", "success");
    } catch {
      setError("Failed to create amendment.");
    } finally {
      setSaving(false);
    }
  };

  const handleAccept = async () => {
    if (!agreement) return;

    setSaving(true);
    setError(null);
    try {
      const updated = await updateAgreementStatus(agreement.id, { status: "ACTIVE" });
      setAgreement(updated);
      showToast("Agreement accepted successfully.", "success");
    } catch {
      setError("Failed to accept agreement.");
    } finally {
      setSaving(false);
    }
  };

  const openUploadModal = () => {
    setSelectedFile(null);
    setEffectiveDateInput(agreement?.effectiveDate || new Date().toISOString().split("T")[0]);
    setExpirationDateInput(agreement?.expirationDate || "");
    setNotesInput("");
    setUploadModalOpen(true);
  };

  const handleVersionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !agreement) {
      showToast("Please choose a PDF file to upload.", "error");
      return;
    }

    if (!selectedFile.type.includes("pdf")) {
      showToast("Only PDF files are supported.", "error");
      return;
    }

    setUploading(true);
    try {
      const updated = await uploadAgreementVersion(
        agreement.id,
        selectedFile,
        effectiveDateInput || undefined,
        expirationDateInput || undefined,
        notesInput || undefined
      );
      setAgreement(updated);
      showToast(
        `New version uploaded successfully! Effective date updated to ${formatDate(effectiveDateInput)}.`,
        "success"
      );

      const historyList = await getAgreementVersions(agreement.id);
      setVersions(historyList);
      if (historyList.length > 0) {
        setSelectedVersion(historyList[0]);
      }
      setUploadModalOpen(false);
    } catch {
      showToast("Failed to upload new version.", "error");
    } finally {
      setUploading(false);
    }
  };

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  if (loading) {
    return (
      <DashboardLayout pageTitle="Agreement View">
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#2563eb] border-t-transparent" />
        </div>
      </DashboardLayout>
    );
  }

  if (error || !agreement) {
    return (
      <DashboardLayout pageTitle="Agreement View">
        <div className="py-20 text-center">
          <AlertTriangle size={32} className="mx-auto mb-3 text-rose-400" />
          <p className="text-gray-400">{error ?? "Agreement not found."}</p>
          <button onClick={() => navigate("/agreements")} className="mt-4 text-sm text-[#60a5fa] hover:underline">
            Back to agreements
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const status = STATUS_CONFIG[agreement.status] ?? STATUS_CONFIG.DRAFT;
  const remainingDays = daysUntil(selectedVersion?.expirationDate || agreement.expirationDate);
  const maxVersionNumber = versions.length > 0 ? Math.max(...versions.map((v) => v.versionNumber)) : 1;
  const isLatestSelected = selectedVersion ? selectedVersion.versionNumber === maxVersionNumber : true;
  const displayVersion = selectedVersion ? `v${selectedVersion.versionNumber}.0` : `v1.0`;

  return (
    <DashboardLayout pageTitle="Agreement View">
      <div className="space-y-5">
        {toast && (
          <div
            className={`fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm font-semibold shadow-2xl ${
              toast.type === "success"
                ? "bg-blue-500/10 border-blue-500/30 text-blue-300"
                : "bg-rose-500/10 border-rose-500/30 text-rose-300"
            }`}
          >
            <CheckCircle2 size={16} />
            {toast.message}
          </div>
        )}

        <button
          type="button"
          onClick={() => navigate("/agreements")}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-sm font-semibold text-gray-300 transition hover:bg-white/5 hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to Agreements
        </button>

        {/* Top Header */}
        <div className="flex flex-col gap-4 border-b border-white/5 pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="hidden rounded-sm bg-[#bfdbfe] px-3 py-2 text-[10px] font-black uppercase tracking-widest text-[#1e3a8a] sm:block">
              {TYPE_LABEL[agreement.agreementType]}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2 flex-wrap">
                <span>{agreement.agreementCode} - {agreement.agreementTitle}</span>
                <span className="text-xs font-semibold text-gray-400 bg-white/5 px-2.5 py-0.5 rounded-lg border border-white/5">
                  {displayVersion} {!isLatestSelected && "(Viewing Historical Revision)"}
                </span>
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-400">
                <span className={`inline-flex rounded-full border px-2.5 py-1 font-semibold ${status.className}`}>{status.label}</span>
                {remainingDays !== null && (
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarClock size={14} />
                    {remainingDays >= 0 ? `${remainingDays} days remaining until expiration` : `Expired ${Math.abs(remainingDays)} days ago`}
                  </span>
                )}
                {agreement.organizationName && <span>{agreement.organizationName}</span>}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleAccept}
              disabled={saving || agreement.status === "ACTIVE" || agreement.status === "TERMINATED" || agreement.status === "EXPIRED"}
              className="inline-flex items-center gap-2 rounded-xl border border-blue-500/40 px-4 py-2.5 text-sm font-bold text-blue-300 transition hover:bg-blue-500/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCircle2 size={16} />
              Accept Agreement
            </button>
            <button
              onClick={handleTerminate}
              disabled={saving || agreement.status === "TERMINATED"}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-500/40 px-4 py-2.5 text-sm font-bold text-rose-300 transition hover:bg-rose-500/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <XCircle size={16} />
              Terminate Agreement
            </button>
            <button
              onClick={handleAmendment}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563eb] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#1d4ed8] disabled:opacity-50"
            >
              <GitBranch size={16} />
              Create Amendment
            </button>

            {/* Upload New Version Button */}
            <button
              onClick={openUploadModal}
              disabled={uploading}
              className="flex items-center gap-2 bg-[#1e2028] border border-white/10 hover:bg-white/5 text-white px-4 py-2.5 rounded-xl font-semibold text-sm transition shadow-sm"
            >
              <CloudUpload size={16} className="text-[#60a5fa]" />
              Upload New Version
            </button>
          </div>
        </div>

        {/* 4 Metrics Cards (displays active or selected revision's effective date) */}
        <div className="grid gap-4 rounded-2xl border border-white/5 bg-[#15171e] p-4 text-sm text-gray-300 md:grid-cols-4">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-widest text-gray-500">Effective Date</p>
              {selectedVersion && (
                <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                  !isLatestSelected ? "bg-amber-500/15 text-amber-300" : "bg-blue-500/15 text-blue-300"
                }`}>
                  v{selectedVersion.versionNumber}.0
                </span>
              )}
            </div>
            <p className="mt-1 font-semibold text-white">
              {formatDate(selectedVersion?.effectiveDate || agreement.effectiveDate)}
            </p>
          </div>
          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-widest text-gray-500">Expiration Date</p>
              {selectedVersion?.expirationDate && (
                <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                  !isLatestSelected ? "bg-amber-500/15 text-amber-300" : "bg-blue-500/15 text-blue-300"
                }`}>
                  v{selectedVersion.versionNumber}.0
                </span>
              )}
            </div>
            <p className="mt-1 font-semibold text-white">
              {formatDate(selectedVersion?.expirationDate || agreement.expirationDate)}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-gray-500">Auto Renewal</p>
            <p className="mt-1 font-semibold text-white">{agreement.autoRenewal ? "Enabled" : "Disabled"}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-gray-500">Source Proposal</p>
            <p className="mt-1 font-semibold text-white">{agreement.proposalCode || "-"}</p>
          </div>
        </div>

        {/* Associated Project / Opportunity */}
        <div className="rounded-2xl border border-white/5 bg-[#15171e] p-4">
          {agreement.projectId ? (
            <>
              <p className="text-xs uppercase tracking-widest text-gray-500">Associated Project</p>
              <button
                type="button"
                onClick={() => navigate(`/projects/${agreement.projectId}`)}
                className="mt-2 inline-flex items-center gap-2 rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-sm font-semibold text-blue-200 transition hover:bg-blue-500/15"
              >
                {agreement.projectName || "View Project"}
                <ExternalLink size={14} />
              </button>
            </>
          ) : agreement.opportunityId ? (
            <>
              <p className="text-xs uppercase tracking-widest text-gray-500">Associated Opportunity</p>
              <button
                type="button"
                onClick={() => navigate(`/opportunities/${agreement.opportunityId}`)}
                className="mt-2 inline-flex items-center gap-2 rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-sm font-semibold text-blue-200 transition hover:bg-blue-500/15"
              >
                {agreement.opportunityName || "View Opportunity"}
                <ExternalLink size={14} />
              </button>
            </>
          ) : (
            <>
              <p className="text-xs uppercase tracking-widest text-gray-500">Associated Project / Opportunity</p>
              <p className="mt-2 text-sm text-gray-400">No project or opportunity is linked to this agreement.</p>
            </>
          )}
        </div>

        {/* ─── DEDICATED VERSION CONTROLLER ─── */}
        <div className="rounded-2xl border border-white/10 bg-[#15171e] p-5 shadow-lg space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600/15 text-blue-400 border border-blue-500/25">
                <GitBranch size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-white">Version Controller</h3>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                    {versions.length > 0 ? versions.length : 1} {versions.length <= 1 ? "Version" : "Versions"}
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">
                  Select and switch between previous revisions and current agreement version.
                </p>
              </div>
            </div>

            <button
              onClick={openUploadModal}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white transition shadow-sm self-start sm:self-center"
            >
              <CloudUpload size={14} />
              Upload New Version
            </button>
          </div>

          {/* Version Switcher Tabs */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs text-gray-400 font-semibold mr-1">Select Version:</span>
              {versions.map((ver) => {
                const isSelected = selectedVersion?.versionNumber === ver.versionNumber;
                const isLatest = ver.versionNumber === maxVersionNumber;
                return (
                  <button
                    key={ver.id || ver.versionNumber}
                    onClick={() => setSelectedVersion(ver)}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition border ${
                      isSelected
                        ? "bg-blue-600 text-white border-blue-500 shadow-md shadow-blue-900/30 ring-2 ring-blue-400/40"
                        : "bg-[#1e2028] text-gray-300 border-white/10 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <span>Version {ver.versionNumber}.0</span>
                    {isLatest ? (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-black ${
                          isSelected ? "bg-white/20 text-white" : "bg-emerald-500/20 text-emerald-400"
                        }`}
                      >
                        Now / Current
                      </span>
                    ) : (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                          isSelected ? "bg-white/20 text-white" : "bg-amber-500/15 text-amber-300"
                        }`}
                      >
                        Previous
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected Version Meta Details Card */}
            {selectedVersion && (
              <div
                className={`p-4 rounded-xl border transition ${
                  !isLatestSelected
                    ? "bg-amber-500/[0.05] border-amber-500/25"
                    : "bg-white/[0.02] border-white/5"
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-white">
                        Version {selectedVersion.versionNumber}.0
                      </span>
                      {!isLatestSelected ? (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          Historical Revision
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          Current Active Version
                        </span>
                      )}
                      <span className="text-xs text-gray-400">
                        • Document: <strong className="text-gray-200">{selectedVersion.fileName}</strong>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-gray-400">
                      <span>
                        <strong className="text-gray-300">Effective Date:</strong>{" "}
                        <span className="text-white font-medium">
                          {formatDate(selectedVersion.effectiveDate || agreement.effectiveDate)}
                        </span>
                      </span>
                      <span>
                        <strong className="text-gray-300">Expiration Date:</strong>{" "}
                        <span className="text-white font-medium">
                          {formatDate(selectedVersion.expirationDate || agreement.expirationDate)}
                        </span>
                      </span>
                      <span>
                        <strong className="text-gray-300">Uploaded On:</strong>{" "}
                        {formatDate(selectedVersion.uploadedDate)}
                      </span>
                    </div>

                    {selectedVersion.versionNotes && (
                      <p className="text-xs text-gray-300 italic pt-1">
                        Revision note: "{selectedVersion.versionNotes}"
                      </p>
                    )}
                  </div>

                  {!isLatestSelected && (
                    <button
                      onClick={() => {
                        const latest = versions.find((v) => v.versionNumber === maxVersionNumber);
                        if (latest) setSelectedVersion(latest);
                      }}
                      className="self-start md:self-center px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition flex items-center gap-1.5 shadow-sm shrink-0"
                    >
                      Switch to Current Version (v{maxVersionNumber}.0)
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* PDF Document Viewer for Selected Version */}
        <div className="overflow-hidden rounded-2xl border border-white/5 bg-[#15171e]">
          <div className="flex items-center justify-between border-b border-white/5 bg-[#1e2028] px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-300">
              <ShieldCheck size={16} className="text-[#60a5fa]" />
              <span>
                {selectedVersion ? selectedVersion.fileName : agreement.fileName || "Agreement PDF"}
              </span>
              <span className="text-xs text-gray-500 font-mono">
                ({selectedVersion ? `Version ${selectedVersion.versionNumber}.0` : "v1.0"})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => window.print()}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-white/5 hover:text-white"
                aria-label="Print agreement"
              >
                <Printer size={17} />
              </button>
              {pdfBlobUrl && (
                <a
                  href={pdfBlobUrl}
                  download={selectedVersion ? selectedVersion.fileName : agreement.fileName || "agreement.pdf"}
                  className="rounded-lg p-2 text-gray-400 transition hover:bg-white/5 hover:text-white"
                  aria-label="Download agreement"
                >
                  <Download size={17} />
                </a>
              )}
            </div>
          </div>

          <div className="min-h-[650px] bg-[#0f1117]">
            {pdfLoading ? (
              <div className="flex min-h-[650px] items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#2563eb] border-t-transparent" />
              </div>
            ) : pdfBlobUrl && !pdfError ? (
              <iframe src={pdfBlobUrl} title="Agreement PDF" className="h-[650px] w-full border-0" />
            ) : (
              <div className="flex min-h-[650px] flex-col items-center justify-center p-8 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
                  <FileText size={32} className="text-gray-500" />
                </div>
                <p className="font-semibold text-white">{pdfError ? "Failed to load PDF" : "No PDF Document Uploaded"}</p>
                <p className="mt-1 text-sm text-gray-500">Upload a signed PDF version to preview it here.</p>
              </div>
            )}
          </div>
        </div>

        {agreement.amendmentNotes && (
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4">
            <p className="mb-1 text-xs font-bold uppercase tracking-widest text-amber-300">Amendment Notes</p>
            <p className="text-sm text-gray-300">{agreement.amendmentNotes}</p>
          </div>
        )}

        {/* ─── UPLOAD NEW VERSION MODAL ─── */}
        {uploadModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
            <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#15171e] p-6 shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-white/5 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
                    <CloudUpload size={18} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">Upload New Agreement Version</h3>
                    <p className="text-xs text-gray-400">
                      Creates Version {maxVersionNumber + 1}.0 and sets effective date
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(false)}
                  className="rounded-lg p-1.5 text-gray-400 hover:bg-white/5 hover:text-white transition"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleVersionSubmit} className="space-y-4">
                {/* File picker */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-300 mb-2">
                    Agreement PDF Document *
                  </label>
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition ${
                      selectedFile
                        ? "border-blue-500/50 bg-blue-500/[0.05]"
                        : "border-white/10 bg-[#1e2028] hover:border-white/20"
                    }`}
                  >
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          if (!file.type.includes("pdf")) {
                            showToast("Only PDF files are supported.", "error");
                            return;
                          }
                          setSelectedFile(file);
                        }
                      }}
                      accept="application/pdf"
                      className="hidden"
                    />
                    <FileText size={28} className={`mx-auto mb-2 ${selectedFile ? "text-blue-400" : "text-gray-500"}`} />
                    {selectedFile ? (
                      <div>
                        <p className="text-sm font-semibold text-white truncate">{selectedFile.name}</p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {(selectedFile.size / 1024).toFixed(1)} KB • Click to choose a different file
                        </p>
                      </div>
                    ) : (
                      <div>
                        <p className="text-sm font-semibold text-gray-300">Click to browse or drop new agreement PDF</p>
                        <p className="text-xs text-gray-500 mt-1">PDF format only (Max 10MB)</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Effective Date & Expiration Date */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-300 mb-1.5">
                      New Effective Date *
                    </label>
                    <input
                      type="date"
                      value={effectiveDateInput}
                      onChange={(e) => setEffectiveDateInput(e.target.value)}
                      required
                      className="w-full rounded-xl border border-white/10 bg-[#1e2028] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-hidden"
                    />
                    <p className="text-[11px] text-gray-400 mt-1">When this new version takes effect</p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-300 mb-1.5">
                      Expiration Date
                    </label>
                    <input
                      type="date"
                      value={expirationDateInput}
                      onChange={(e) => setExpirationDateInput(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#1e2028] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-hidden"
                    />
                    <p className="text-[11px] text-gray-400 mt-1">Leave blank to retain current</p>
                  </div>
                </div>

                {/* Version Notes */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-300 mb-1.5">
                    Version Notes / Change Summary
                  </label>
                  <textarea
                    rows={2}
                    value={notesInput}
                    onChange={(e) => setNotesInput(e.target.value)}
                    placeholder="e.g. Terms revised as per Change Request CR-002, updated scope & pricing"
                    className="w-full rounded-xl border border-white/10 bg-[#1e2028] px-3.5 py-2 text-sm text-white placeholder-gray-500 focus:border-blue-500 focus:outline-hidden"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/5">
                  <button
                    type="button"
                    onClick={() => setUploadModalOpen(false)}
                    className="rounded-xl border border-white/10 px-4 py-2 text-sm font-semibold text-gray-300 hover:bg-white/5 hover:text-white transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={uploading || !selectedFile || !effectiveDateInput}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2 text-sm font-semibold text-white transition shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {uploading ? (
                      <>
                        <div className="h-4 w-4 animate-spin rounded-full border border-white border-t-transparent" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <CloudUpload size={16} />
                        Upload Version & Apply
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AgreementDetails;
