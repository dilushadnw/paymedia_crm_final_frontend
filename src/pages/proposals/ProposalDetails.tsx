import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ChevronDown,
  Printer,
  Download,
  Share2,
  Trophy,
  XCircle,
  FolderPlus,
  FolderCheck,
  ArrowUpRight,
  FileText,
  AlertTriangle,
  Check,
  Upload,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  getProposalById,
  updateProposalStatus,
  getProposalFileBlobUrl,
  type ProposalResponse,
  type ProposalStatus,
} from "../../services/proposalService";
import {
  getProjectByProposalId,
  getProjectByOpportunityId,
  type ProjectResponse,
} from "../../services/projectLifecycleService";

// ── Status Badge Config ───────────────────────────────────────────────────────

const STATUS_CONFIG: Record<ProposalStatus, { label: string; dot: string; bg: string; text: string; border: string }> = {
  DRAFT:        { label: "Draft",        dot: "bg-slate-400",   bg: "bg-slate-500/10",   text: "text-slate-300",  border: "border-slate-500/20" },
  UNDER_REVIEW: { label: "Under Review", dot: "bg-amber-400",   bg: "bg-amber-500/10",   text: "text-amber-300",  border: "border-amber-500/20" },
  APPROVED:     { label: "Approved",     dot: "bg-blue-400",    bg: "bg-blue-500/10",    text: "text-blue-300",   border: "border-blue-500/20" },
  SUBMITTED:    { label: "Sent",         dot: "bg-blue-400",    bg: "bg-blue-500/10",    text: "text-blue-300",   border: "border-blue-500/20" },
  REVISED:      { label: "Revised",      dot: "bg-violet-400",  bg: "bg-violet-500/10",  text: "text-violet-300", border: "border-violet-500/20" },
  ACCEPTED:     { label: "Accepted",     dot: "bg-blue-400", bg: "bg-blue-500/10", text: "text-blue-300",border: "border-blue-500/20" },
  REJECTED:     { label: "Rejected",     dot: "bg-rose-400",    bg: "bg-rose-500/10",    text: "text-rose-300",   border: "border-rose-500/20" },
  WON:          { label: "Won",          dot: "bg-blue-400", bg: "bg-blue-500/10", text: "text-blue-300",border: "border-blue-500/20" },
  LOST:         { label: "Lost",         dot: "bg-gray-500",    bg: "bg-gray-500/10",    text: "text-gray-400",   border: "border-gray-500/20" },
};

const Toast: React.FC<{ message: string; type: "success" | "error" | "info" }> = ({ message, type }) => {
  const colors = {
    success: "bg-blue-500/10 border-blue-500/30 text-blue-300",
    error:   "bg-rose-500/10 border-rose-500/30 text-rose-300",
    info:    "bg-blue-500/10 border-blue-500/30 text-blue-300",
  };
  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm font-semibold shadow-2xl animate-in slide-in-from-bottom-4 ${colors[type]}`}>
      <Check size={16} />
      {message}
    </div>
  );
};

const WonLostMenu: React.FC<{
  onMark: (status: "WON" | "LOST") => void;
  saving: boolean;
}> = ({ onMark, saving }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        disabled={saving}
        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1e2028] border border-white/10 text-white hover:bg-white/5 text-sm font-semibold transition disabled:opacity-50"
      >
        Mark as Won/Lost
        <ChevronDown size={16} className={`text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-30 bg-[#1e2028] border border-white/10 rounded-xl shadow-2xl py-1 w-44">
          <button
            onClick={() => { onMark("WON"); setOpen(false); }}
            className="w-full text-left px-4 py-2.5 text-sm flex items-center gap-2.5 text-blue-400 hover:bg-white/5 transition"
          >
            <Trophy size={14} /> Mark as Won
          </button>
          <button
            onClick={() => { onMark("LOST"); setOpen(false); }}
            className="w-full text-left px-4 py-2.5 text-sm flex items-center gap-2.5 text-rose-400 hover:bg-white/5 transition"
          >
            <XCircle size={14} /> Mark as Lost
          </button>
        </div>
      )}
    </div>
  );
};

const ProposalDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [proposal, setProposal] = useState<ProposalResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);

  const [existingProject, setExistingProject] = useState<ProjectResponse | null>(null);
  const [checkingProject, setCheckingProject] = useState(false);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getProposalById(id)
      .then(setProposal)
      .catch(() => setError("Failed to load proposal details."))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!proposal || proposal.status !== 'WON') {
      setExistingProject(null);
      return;
    }
    let isCurrent = true;
    setCheckingProject(true);
    getProjectByProposalId(proposal.id)
      .then(async (proj) => {
        if (!isCurrent) return;
        if (proj) {
          setExistingProject(proj);
        } else if (proposal.opportunityId) {
          const oppProj = await getProjectByOpportunityId(proposal.opportunityId);
          if (isCurrent) setExistingProject(oppProj);
        } else {
          setExistingProject(null);
        }
      })
      .catch(() => {
        if (isCurrent) setExistingProject(null);
      })
      .finally(() => {
        if (isCurrent) setCheckingProject(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [proposal]);

  useEffect(() => {
    if (!proposal || !proposal.filePath) return;
    let isActive = true;
    setPdfLoading(true);

    getProposalFileBlobUrl(proposal.id)
      .then((url) => {
        if (isActive) {
          setPdfBlobUrl(url);
          setPdfError(false);
        } else {
          URL.revokeObjectURL(url);
        }
      })
      .catch(() => {
        if (isActive) setPdfError(true);
      })
      .finally(() => {
        if (isActive) setPdfLoading(false);
      });

    return () => {
      isActive = false;
      if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
    };
  }, [proposal]);

  const handleStatusUpdate = async (status: ProposalStatus) => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await updateProposalStatus(id, { status });
      setProposal(updated);
      showToast(`Proposal marked as ${STATUS_CONFIG[status].label}`, "success");
    } catch {
      showToast("Failed to update status.", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <DashboardLayout pageTitle="Proposal Detail">
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-[#2563eb] border-t-transparent rounded-full animate-spin"></div>
      </div>
    </DashboardLayout>
  );

  if (error || !proposal) return (
    <DashboardLayout pageTitle="Proposal Detail">
      <div className="text-center py-20">
        <AlertTriangle size={32} className="mx-auto text-rose-400 mb-3" />
        <p className="text-gray-400">{error ?? "Proposal not found."}</p>
        <button onClick={() => navigate("/proposals")} className="mt-4 text-[#2563eb] hover:underline text-sm">
          ← Back to Proposals
        </button>
      </div>
    </DashboardLayout>
  );

  const statusCfg = STATUS_CONFIG[proposal.status] ?? STATUS_CONFIG.DRAFT;

  return (
    <DashboardLayout pageTitle="Proposal Detail">
      <div className="flex flex-col h-full space-y-6">

        {/* ── Top Header ────────────────────────────────────────────── */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/5 pb-5">
          <h1 className="text-xl font-bold text-white tracking-tight">Proposal Detail</h1>

          <div className="flex flex-wrap items-center gap-3">
            {proposal.status !== 'WON' && proposal.status !== 'LOST' && (
              <WonLostMenu onMark={handleStatusUpdate} saving={saving} />
            )}

            {proposal.status === 'WON' && (
              <>
                {existingProject ? (
                  <button
                    onClick={() => navigate(`/projects/${existingProject.id}`)}
                    className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition shadow-lg shadow-emerald-900/20"
                    title={`Project ${existingProject.projectNumber} is already created`}
                  >
                    <FolderCheck size={16} />
                    <span>View Project ({existingProject.projectNumber})</span>
                    <ArrowUpRight size={14} className="opacity-80" />
                  </button>
                ) : (
                  <button
                    onClick={() =>
                      navigate("/projects/new", {
                        state: {
                          opportunityId: proposal.opportunityId,
                          organizationId: proposal.organizationId ?? "",
                          proposalId: proposal.id,
                          opportunityName: proposal.opportunityName ?? "",
                          organizationName: proposal.organizationName ?? "",
                        },
                      })
                    }
                    disabled={checkingProject}
                    className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition shadow-lg shadow-blue-900/20 disabled:opacity-50"
                  >
                    <FolderPlus size={16} />
                    {checkingProject ? "Checking..." : "Create Project"}
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* ── Sub Header (ID & Actions) ─────────────────────────────── */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-bold text-white">Proposal ID: {proposal.proposalCode}</h2>
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest ${statusCfg.bg} ${statusCfg.text} border ${statusCfg.border}`}>
              {statusCfg.label}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button onClick={() => window.print()} className="p-2 text-gray-400 hover:text-white transition">
              <Printer size={18} />
            </button>
            {pdfBlobUrl && (
              <a href={pdfBlobUrl} download={proposal.fileName ?? "proposal.pdf"} className="p-2 text-gray-400 hover:text-white transition">
                <Download size={18} />
              </a>
            )}
            <button onClick={() => { navigator.clipboard.writeText(window.location.href); showToast("Link copied", "info"); }} className="p-2 text-gray-400 hover:text-white transition">
              <Share2 size={18} />
            </button>
          </div>
        </div>

        {/* ── PDF Document Viewer Area ──────────────────────────────── */}
        <div className="flex-1 bg-[#15171e] border border-white/5 rounded-2xl overflow-hidden flex flex-col min-h-[600px] relative">
          {pdfLoading ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="w-8 h-8 border-2 border-[#2563eb] border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : pdfBlobUrl && !pdfError ? (
            <iframe
              src={pdfBlobUrl}
              title="Proposal PDF"
              className="w-full h-full border-0 flex-1 rounded-2xl"
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
              <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-4">
                <FileText size={32} className="text-gray-500" />
              </div>
              <p className="text-white font-semibold mb-1">
                {pdfError ? "Failed to load PDF" : "No PDF Document Uploaded"}
              </p>
              <p className="text-sm text-gray-400 mb-6">
                Please upload the signed proposal PDF to view it here.
              </p>
              <button
                onClick={() => navigate(`/proposals/new?opportunityId=${proposal.opportunityId}&revise=${proposal.id}`)}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white rounded-xl text-sm font-semibold transition"
              >
                <Upload size={16} />
                Upload Proposal
              </button>
            </div>
          )}
        </div>

        {proposal.amendmentNotes && (
          <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl">
            <p className="text-xs font-bold text-amber-400 uppercase tracking-wider mb-1">Amendment Notes</p>
            <p className="text-sm text-gray-300">{proposal.amendmentNotes}</p>
          </div>
        )}
      </div>

      {toast && <Toast message={toast.message} type={toast.type} />}
    </DashboardLayout>
  );
};

export default ProposalDetails;
