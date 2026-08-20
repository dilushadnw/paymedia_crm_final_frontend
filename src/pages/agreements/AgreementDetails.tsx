import React, { useEffect, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, CalendarClock, CheckCircle2, Download, ExternalLink, FileText, GitBranch, Printer, ShieldCheck, XCircle, ChevronDown, CloudUpload, History } from "lucide-react";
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
  ACTIVE: { label: "Active / Executed", className: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20" },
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

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getAgreementById(id)
      .then((data) => {
        setAgreement(data);
        return getAgreementVersions(data.id);
      })
      .then((historyList) => {
        setVersions(historyList);
        if (historyList.length > 0) {
          setSelectedVersion(historyList[0]);
        }
      })
      .catch(() => setError("Failed to load agreement details."))
      .finally(() => setLoading(false));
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

    loadPdf();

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

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !agreement) return;

    if (!file.type.includes("pdf")) {
      showToast("Only PDF files are supported.", "error");
      return;
    }

    setUploading(true);
    try {
      const updated = await uploadAgreementVersion(agreement.id, file);
      setAgreement(updated);
      showToast("New version uploaded successfully.", "success");
      
      const historyList = await getAgreementVersions(agreement.id);
      setVersions(historyList);
      
      if (historyList.length > 0) {
        setSelectedVersion(historyList[0]);
      }
    } catch {
      showToast("Failed to upload new version.", "error");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  if (loading) {
    return (
      <DashboardLayout pageTitle="Agreement View">
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#0d9488] border-t-transparent" />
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
          <button onClick={() => navigate("/agreements")} className="mt-4 text-sm text-[#2dd4bf] hover:underline">
            Back to agreements
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const status = STATUS_CONFIG[agreement.status] ?? STATUS_CONFIG.DRAFT;
  const remainingDays = daysUntil(agreement.expirationDate);
  const displayVersion = selectedVersion ? `v${selectedVersion.versionNumber}.0` : `v1.0`;
  const isLatestSelected = selectedVersion ? selectedVersion.versionNumber === Math.max(...versions.map(v => v.versionNumber), 1) : true;

  return (
    <DashboardLayout pageTitle="Agreement View">
      <div className="space-y-5">
        {toast && (
          <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm font-semibold shadow-2xl ${
            toast.type === "success" 
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300" 
              : "bg-rose-500/10 border-rose-500/30 text-rose-300"
          }`}>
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

        <div className="flex flex-col gap-4 border-b border-white/5 pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="hidden rounded-sm bg-[#99f6e4] px-3 py-2 text-[10px] font-black uppercase tracking-widest text-[#064e3b] sm:block">
              {TYPE_LABEL[agreement.agreementType]}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2 flex-wrap">
                <span>{agreement.agreementCode} - {agreement.agreementTitle}</span>
                <span className="text-xs font-semibold text-gray-400 bg-white/5 px-2.5 py-0.5 rounded-lg border border-white/5">
                  {displayVersion} {!isLatestSelected && "(Viewing History)"}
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
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 px-4 py-2.5 text-sm font-bold text-emerald-300 transition hover:bg-emerald-500/10 disabled:cursor-not-allowed disabled:opacity-50"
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
              className="inline-flex items-center gap-2 rounded-xl bg-[#0d9488] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#0f766e] disabled:opacity-50"
            >
              <GitBranch size={16} />
              Create Amendment
            </button>

            {/* Versioning Buttons */}
            {agreement.status === "TERMINATED" && (
              <>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept="application/pdf"
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="flex items-center gap-2 bg-[#1e2028] border border-white/10 hover:bg-white/5 text-white px-4 py-2.5 rounded-xl font-semibold text-sm transition"
                >
                  {uploading ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border border-teal-400 border-t-transparent" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <CloudUpload size={16} className="text-[#2dd4bf]" />
                      Upload New Version
                    </>
                  )}
                </button>
              </>
            )}

            {versions.length > 1 && (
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
                      Select a Version to View
                    </div>
                    <div className="max-h-60 overflow-y-auto">
                      {versions.map((ver) => {
                        const isSelected = selectedVersion?.versionNumber === ver.versionNumber;
                        const isLatest = ver.versionNumber === Math.max(...versions.map(v => v.versionNumber));
                        return (
                          <button
                            key={ver.id || ver.versionNumber}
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
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                  Active
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-gray-400">
                              Uploaded on {new Date(ver.uploadedDate).toLocaleDateString()}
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

        <div className="grid gap-4 rounded-2xl border border-white/5 bg-[#15171e] p-4 text-sm text-gray-300 md:grid-cols-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-gray-500">Effective</p>
            <p className="mt-1 font-semibold text-white">{formatDate(agreement.effectiveDate)}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-gray-500">Expiration</p>
            <p className="mt-1 font-semibold text-white">{formatDate(agreement.expirationDate)}</p>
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

        <div className="rounded-2xl border border-white/5 bg-[#15171e] p-4">
          {agreement.projectId ? (
            <>
              <p className="text-xs uppercase tracking-widest text-gray-500">Associated Project</p>
              <button
                type="button"
                onClick={() => navigate(`/projects/${agreement.projectId}`)}
                className="mt-2 inline-flex items-center gap-2 rounded-lg border border-teal-500/30 bg-teal-500/10 px-3 py-2 text-sm font-semibold text-teal-200 transition hover:bg-teal-500/15"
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
                className="mt-2 inline-flex items-center gap-2 rounded-lg border border-teal-500/30 bg-teal-500/10 px-3 py-2 text-sm font-semibold text-teal-200 transition hover:bg-teal-500/15"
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

        <div className="overflow-hidden rounded-2xl border border-white/5 bg-[#15171e]">
          <div className="flex items-center justify-between border-b border-white/5 bg-[#1e2028] px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-300">
              <ShieldCheck size={16} className="text-[#2dd4bf]" />
              {selectedVersion ? selectedVersion.fileName : (agreement.fileName || "Agreement PDF")}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => window.print()} className="rounded-lg p-2 text-gray-400 transition hover:bg-white/5 hover:text-white" aria-label="Print agreement">
                <Printer size={17} />
              </button>
              {pdfBlobUrl && (
                <a href={pdfBlobUrl} download={selectedVersion ? selectedVersion.fileName : (agreement.fileName || "agreement.pdf")} className="rounded-lg p-2 text-gray-400 transition hover:bg-white/5 hover:text-white" aria-label="Download agreement">
                  <Download size={17} />
                </a>
              )}
            </div>
          </div>

          <div className="min-h-[650px] bg-[#0f1117]">
            {pdfLoading ? (
              <div className="flex min-h-[650px] items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#0d9488] border-t-transparent" />
              </div>
            ) : pdfBlobUrl && !pdfError ? (
              <iframe src={pdfBlobUrl} title="Agreement PDF" className="h-[650px] w-full border-0" />
            ) : (
              <div className="flex min-h-[650px] flex-col items-center justify-center p-8 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
                  <FileText size={32} className="text-gray-500" />
                </div>
                <p className="font-semibold text-white">{pdfError ? "Failed to load PDF" : "No PDF Document Uploaded"}</p>
                <p className="mt-1 text-sm text-gray-500">Upload a signed PDF when creating the agreement to preview it here.</p>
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
      </div>
    </DashboardLayout>
  );
};

export default AgreementDetails;
