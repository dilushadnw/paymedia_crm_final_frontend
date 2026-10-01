import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Clock,
  ChevronRight,
  AlertTriangle,
  Building2,
  Edit3,
  Save,
  X,
  FileText,
  Plus
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  getOpportunityById,
  updateOpportunity,
  type OpportunityResponse,
  type OpportunityStage,
  type OpportunityUpdateRequest,
} from "../../services/opportunityService";
import {
  getProposalsByOpportunity,
  type ProposalResponse,
  type ProposalStatus
} from "../../services/proposalService";
import { formatCurrency } from "../../utils/currency";

// ── Proposal Status Badge Config ──────────────────────────────────────────────
const PROPOSAL_STATUS_CONFIG: Record<ProposalStatus, { label: string; dot: string; bg: string; border: string }> = {
  DRAFT:        { label: "Draft",        dot: "bg-slate-400",   bg: "bg-slate-500/10 text-slate-300",  border: "border-slate-500/20" },
  UNDER_REVIEW: { label: "Under Review", dot: "bg-amber-400",   bg: "bg-amber-500/10 text-amber-300",  border: "border-amber-500/20" },
  APPROVED:     { label: "Approved",     dot: "bg-blue-400",    bg: "bg-blue-500/10 text-blue-300",    border: "border-blue-500/20" },
  SUBMITTED:    { label: "Sent",         dot: "bg-blue-400",    bg: "bg-blue-500/10 text-blue-300",    border: "border-blue-500/20" },
  REVISED:      { label: "Revised",      dot: "bg-violet-400",  bg: "bg-violet-500/10 text-violet-300", border: "border-violet-500/20" },
  ACCEPTED:     { label: "Accepted",     dot: "bg-blue-400", bg: "bg-blue-500/10 text-blue-300",border: "border-blue-500/20" },
  REJECTED:     { label: "Rejected",     dot: "bg-rose-400",    bg: "bg-rose-500/10 text-rose-300",    border: "border-rose-500/20" },
  WON:          { label: "Won",          dot: "bg-blue-400", bg: "bg-blue-500/10 text-blue-300",border: "border-blue-500/20" },
  LOST:         { label: "Lost",         dot: "bg-gray-500",    bg: "bg-gray-500/10 text-gray-400",    border: "border-gray-500/20" },
};

const ProposalStatusBadge: React.FC<{ status: ProposalStatus }> = ({ status }) => {
  const cfg = PROPOSAL_STATUS_CONFIG[status] ?? PROPOSAL_STATUS_CONFIG.DRAFT;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${cfg.bg} ${cfg.border}`}>
      <span className={`w-1 h-1 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
};



// ── Helpers ───────────────────────────────────────────────────────────────────

const formatValue = (val?: number, currency?: string) => {
  if (val == null) return "—";
  return formatCurrency(val, currency, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
};

const daysUntil = (dateStr?: string): number | null => {
  if (!dateStr) return null;
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

const fiscalQuarter = (dateStr?: string): string => {
  if (!dateStr) return "";
  const month = new Date(dateStr).getMonth();
  return `Q${Math.ceil((month + 1) / 3)} Fiscal`;
};

// ── Component ─────────────────────────────────────────────────────────────────

const OpportunityDetails: React.FC = () => {
  const { id }   = useParams<{ id: string }>();
  const navigate  = useNavigate();

  const [opp, setOpp]           = useState<OpportunityResponse | null>(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [stageSaving, setStageSaving] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState<OpportunityUpdateRequest | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  const [proposals, setProposals] = useState<ProposalResponse[]>([]);
  const [proposalsLoading, setProposalsLoading] = useState(true);

  const [isEditingNote, setIsEditingNote] = useState(false);
  const [noteContent, setNoteContent] = useState("");
  const [noteSaving, setNoteSaving] = useState(false);

  const startEditNote = () => {
    setNoteContent(opp?.description || "");
    setIsEditingNote(true);
  };

  const handleSaveNote = async () => {
    if (!id || !opp) return;
    setNoteSaving(true);
    try {
      const updated = await updateOpportunity(id, { description: noteContent });
      setOpp(updated);
      setIsEditingNote(false);
    } catch {
      // ignore
    } finally {
      setNoteSaving(false);
    }
  };

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getOpportunityById(id)
      .then(setOpp)
      .catch(() => setError("Failed to load opportunity."))
      .finally(() => setLoading(false));

    setProposalsLoading(true);
    getProposalsByOpportunity(id)
      .then(setProposals)
      .catch(() => {}) // Handle silently
      .finally(() => setProposalsLoading(false));
  }, [id]);


  const openEdit = () => {
    if (!opp) return;
    setEditForm({
      opportunityName: opp.opportunityName,
      projectType: opp.projectType || "",
      description: opp.description || "",
      organizationId: opp.organizationId,
      currency: opp.currency,
      targetValue: opp.targetValue,
      expectedCloseDate: opp.expectedCloseDate,
      ownerId: opp.assignedOwnerId,
      stage: opp.stage,
    });
    setEditError(null);
    setEditOpen(true);
  };

  const setEditField = <K extends keyof OpportunityUpdateRequest>(key: K, value: OpportunityUpdateRequest[K]) => {
    setEditForm((current) => current ? { ...current, [key]: value } : current);
  };

  const handleUpdate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!id || !editForm) return;
    if (!editForm.opportunityName?.trim()) {
      setEditError("Opportunity name is required");
      return;
    }

    setStageSaving(true);
    setEditError(null);
    try {
      const updated = await updateOpportunity(id, editForm);
      setOpp(updated);
      setEditOpen(false);
    } catch (err: any) {
      setEditError(err?.response?.data?.message || "Failed to update opportunity");
    } finally {
      setStageSaving(false);
    }
  };

  if (loading) return (
    <DashboardLayout pageTitle="Opportunity Details">
      <div className="flex items-center justify-center h-64">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-solid border-blue-500 border-r-transparent" />
      </div>
    </DashboardLayout>
  );

  if (error || !opp) return (
    <DashboardLayout pageTitle="Opportunity Details">
      <div className="text-center py-20">
        <AlertTriangle size={32} className="mx-auto text-rose-400 mb-3" />
        <p className="text-gray-400">{error ?? "Opportunity not found."}</p>
        <button
          onClick={() => navigate("/opportunities")}
          className="mt-4 text-blue-400 text-sm hover:underline"
        >
          ← Back to Opportunities
        </button>
      </div>
    </DashboardLayout>
  );

  const days = daysUntil(opp.expectedCloseDate);

  return (
    <DashboardLayout pageTitle="Opportunity Details">
      <div className="max-w-4xl mx-auto">

        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-gray-500 mb-4">
          <button onClick={() => navigate("/opportunities")} className="hover:text-blue-400 transition">
            Opportunities
          </button>
          <ChevronRight size={12} />
          <span className="text-gray-300 font-medium">{opp.opportunityName}</span>
        </div>

        {/* Title + Meta */}
        <div className="mb-6">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-3xl font-extrabold text-white leading-tight">
                {opp.opportunityName}
              </h1>
              <div className="flex items-center gap-3 mt-2 flex-wrap">
                {opp.projectType && (
                  <span className="px-2.5 py-1 rounded-lg text-xs font-bold border bg-blue-500/10 text-blue-300 border-blue-500/20 uppercase tracking-wider">
                    {opp.projectType}
                  </span>
                )}
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <Clock size={12} />
                  <span>Last updated {new Date(opp.updatedAt).toLocaleString()}</span>
                </div>
                {opp.organizationName && (
                  <div className="flex items-center gap-1.5 text-xs text-gray-500">
                    <Building2 size={12} />
                    <span>{opp.organizationName}</span>
                  </div>
                )}
              </div>
            </div>
            <button
              onClick={openEdit}
              className="flex items-center gap-2 text-gray-300 hover:text-white text-sm transition px-3 py-2 rounded-xl bg-white/5 border border-white/5"
            >
              <Edit3 size={16} />
              Edit
            </button>
            <button
              onClick={() => navigate("/opportunities")}
              className="flex items-center gap-2 text-gray-500 hover:text-white text-sm transition"
            >
              <ArrowLeft size={16} />
              Back
            </button>
          </div>
        </div>


        {/* ── Stats Grid ────────────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">

          {/* Target Value */}
          <div className="bg-[#15171e] border border-white/5 rounded-2xl p-6 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-3">
              Target Value
            </p>
            <p className="text-5xl font-extrabold text-[#2563eb] leading-none mb-2">
              {formatValue(opp.targetValue, opp.currency)}
            </p>
            <div className="h-1 w-16 bg-[#2563eb] rounded-full mt-4" />
          </div>

          {/* Expected Close Date */}
          <div className="bg-[#15171e] border border-white/5 rounded-2xl p-6 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-3">
              Expected Close Date
            </p>
            {opp.expectedCloseDate ? (
              <div className="flex items-start gap-4">
                {/* Calendar widget */}
                <div className="bg-[#2563eb] rounded-xl overflow-hidden text-center shrink-0 w-14">
                  <div className="bg-[#1d4ed8] text-white text-[10px] font-bold py-0.5 uppercase tracking-widest">
                    {new Date(opp.expectedCloseDate).toLocaleString("en-US", { month: "short" })}
                  </div>
                  <div className="text-white text-2xl font-extrabold py-1">
                    {new Date(opp.expectedCloseDate).getDate()}
                  </div>
                </div>
                <div>
                  {days != null && (
                    <p className="text-xl font-bold text-white">
                      {days > 0 ? `In ${days} Days` : days === 0 ? "Today!" : `${Math.abs(days)} Days Ago`}
                    </p>
                  )}
                  <p className="text-xs text-gray-400 mt-0.5">Projected {fiscalQuarter(opp.expectedCloseDate)}</p>
                  {days != null && (
                    <p className="text-xs text-gray-400 mt-2">
                      Probability of slippage:{" "}
                      <span className={`font-semibold ${days > 30 ? "text-blue-400" : days > 7 ? "text-amber-400" : "text-rose-400"}`}>
                        {days > 30 ? "Low" : days > 7 ? "Medium" : "High"}
                      </span>
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-2xl font-bold text-gray-500">Not set</p>
            )}
          </div>
        </div>

        {/* ── Note / Description Section ────────────────────────── */}
        <div className="bg-[#15171e] border border-white/5 rounded-2xl p-6 shadow-sm mb-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <FileText size={15} className="text-blue-400" />
              <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400">
                Note & Description
              </p>
            </div>
            {!isEditingNote && (
              <button
                type="button"
                onClick={startEditNote}
                className="flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300 bg-blue-500/10 hover:bg-blue-500/20 px-3 py-1.5 rounded-lg transition"
              >
                {opp.description ? (
                  <>
                    <Edit3 size={13} />
                    Edit Note
                  </>
                ) : (
                  <>
                    <Plus size={13} />
                    Add Note
                  </>
                )}
              </button>
            )}
          </div>

          {isEditingNote ? (
            <div className="space-y-3">
              <textarea
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Write a note or description for this opportunity..."
                rows={3}
                className="w-full bg-[#1e2028] border border-white/10 rounded-xl px-4 py-3 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-blue-500 transition resize-y"
                autoFocus
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditingNote(false)}
                  disabled={noteSaving}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveNote}
                  disabled={noteSaving}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 transition disabled:opacity-50"
                >
                  <Save size={13} />
                  {noteSaving ? "Saving..." : "Save Note"}
                </button>
              </div>
            </div>
          ) : opp.description ? (
            <p className="text-sm text-gray-300 whitespace-pre-wrap leading-relaxed bg-[#1e2028]/50 border border-white/5 rounded-xl p-4">
              {opp.description}
            </p>
          ) : (
            <button
              type="button"
              onClick={startEditNote}
              className="w-full text-left py-4 px-4 border border-dashed border-white/10 hover:border-blue-500/40 rounded-xl text-xs text-gray-500 hover:text-gray-300 transition flex items-center gap-2 group cursor-pointer"
            >
              <Plus size={14} className="text-gray-500 group-hover:text-blue-400" />
              <span>No notes or description added yet. Click to add a note...</span>
            </button>
          )}
        </div>

        {/* ── Proposals & BoQ Section ──────────────────────────── */}
        <div className="bg-[#15171e] rounded-2xl shadow-sm border border-white/5 p-6 mt-6">
          <div className="border-b border-white/5 pb-2 mb-6 flex gap-8">
            <span className="text-blue-400 font-bold border-b-2 border-blue-400 pb-2 -mb-2.5 px-1">Proposals & BoQ</span>
          </div>

          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-300">Generated Proposals</h3>
            <button
              onClick={() => navigate(`/proposals/new?opportunityId=${id}`)}
              className="flex items-center gap-2 bg-[#2563eb] hover:bg-[#1d4ed8] text-white px-4 py-2 rounded-xl font-semibold text-sm transition shadow-sm"
            >
              <Plus size={16} />
              New Proposal
            </button>
          </div>

          <div className="border border-white/5 rounded-xl overflow-hidden bg-[#1e2028]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="px-5 py-3 text-xs font-bold text-gray-500 uppercase tracking-widest">Proposal Name</th>
                  <th className="px-5 py-3 text-xs font-bold text-gray-500 uppercase tracking-widest">Created Date</th>
                  <th className="px-5 py-3 text-xs font-bold text-gray-500 uppercase tracking-widest text-center">Status</th>
                  <th className="px-5 py-3 text-xs font-bold text-gray-500 uppercase tracking-widest text-right">Total Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {proposalsLoading ? (
                  <tr>
                    <td colSpan={4} className="text-center py-10 text-gray-500">Loading proposals...</td>
                  </tr>
                ) : proposals.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-16">
                      <FileText size={32} className="mx-auto text-gray-600 mb-3" />
                      <p className="text-gray-400 text-sm">No proposals yet.</p>
                      <p className="text-gray-500 text-xs mt-1">Click '+ New Proposal' to generate one.</p>
                    </td>
                  </tr>
                ) : (
                  proposals.map((p) => (
                    <tr key={p.id} className="hover:bg-white/5 transition cursor-pointer" onClick={() => navigate(`/proposals/${p.id}`)}>
                      <td className="px-5 py-4">
                        <span className="text-sm font-semibold text-[#2563eb]">{p.proposalCode}</span>
                        <p className="text-xs text-gray-400 mt-0.5">{p.proposalName}</p>
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-300">
                        {new Date(p.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-4 text-center">
                        <ProposalStatusBadge status={p.status} />
                      </td>
                      <td className="px-5 py-4 text-sm font-bold text-gray-200 text-right">
                        {formatValue(p.totalValue, p.currency)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Meta footer */}
        <div className="mt-5 px-2 flex gap-6 text-xs text-gray-600">
          <span>Created: {new Date(opp.createdAt).toLocaleString()}</span>
          {opp.leadId && <span className="text-blue-500">Converted from Lead</span>}
        </div>
      </div>

      {editOpen && editForm && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleUpdate} className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-start justify-between p-6 pb-4 border-b border-gray-100">
              <div>
                <h3 className="text-xl font-bold text-gray-900">Edit Opportunity</h3>
                <p className="text-sm text-gray-500 mt-0.5">Update deal details and ownership.</p>
              </div>
              <button type="button" onClick={() => setEditOpen(false)} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {editError && (
                <div className="bg-red-50 border border-red-200 text-red-600 text-sm p-3 rounded-lg">
                  {editError}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Opportunity Name">
                  <input value={editForm.opportunityName || ""} onChange={(e) => setEditField("opportunityName", e.target.value)} className={inputClass} />
                </Field>
                <Field label="Project Type">
                  <input value={editForm.projectType || ""} onChange={(e) => setEditField("projectType", e.target.value)} className={inputClass} />
                </Field>
                <Field label="Currency">
                  <input value={editForm.currency || ""} onChange={(e) => setEditField("currency", e.target.value)} className={inputClass} />
                </Field>
                <Field label="Target Value">
                  <input type="number" min="0" step="0.01" value={editForm.targetValue ?? ""} onChange={(e) => setEditField("targetValue", e.target.value ? Number(e.target.value) : undefined)} className={inputClass} />
                </Field>
                <Field label="Expected Close Date">
                  <input type="date" value={editForm.expectedCloseDate || ""} onChange={(e) => setEditField("expectedCloseDate", e.target.value || undefined)} className={inputClass} />
                </Field>
                <Field label="Stage">
                  <select value={editForm.stage || "QUALIFICATION"} onChange={(e) => setEditField("stage", e.target.value as OpportunityStage)} className={inputClass}>
                    <option value="QUALIFICATION">Qualification</option>
                    <option value="PROPOSAL_IN_PROGRESS">Proposal In-Progress</option>
                    <option value="CLOSED_WON">Closed Won</option>
                    <option value="CLOSED_LOST">Closed Lost</option>
                  </select>
                </Field>
                <Field label="Assigned Owner ID">
                  <input value={editForm.ownerId || ""} onChange={(e) => setEditField("ownerId", e.target.value || undefined)} className={inputClass} placeholder="User UUID" />
                </Field>
              </div>

              <Field label="Description">
                <textarea value={editForm.description || ""} onChange={(e) => setEditField("description", e.target.value)} className={`${inputClass} min-h-28 resize-none`} />
              </Field>
            </div>

            <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3">
              <button type="button" onClick={() => setEditOpen(false)} className="px-5 py-2.5 rounded-lg text-sm font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 transition">
                Cancel
              </button>
              <button type="submit" disabled={stageSaving} className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-blue-700 hover:bg-blue-600 disabled:opacity-50 transition">
                <Save size={14} />
                {stageSaving ? "Saving..." : "Save Opportunity"}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <label className="block text-xs font-semibold uppercase tracking-widest text-gray-500 mb-2">{label}</label>
    {children}
  </div>
);

const inputClass =
  "w-full px-4 py-3 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 transition text-sm text-gray-800";

export default OpportunityDetails;
