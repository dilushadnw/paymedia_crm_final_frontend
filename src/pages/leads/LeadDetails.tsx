import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  Mail,
  Phone,
  MapPin,
  Edit2,
  Rocket,
  XCircle,
  Paperclip,
  AtSign,
  Smile,
  Save,
  AlertTriangle,
  ChevronDown,
  X,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  getLeadById,
  markLeadAsLost,
  updateLead,
  type LeadResponse,
  type LeadStage,
} from "../../services/leadService";
import { convertLeadToOpportunity } from "../../services/opportunityService";

const CURRENCIES = [
  { code: "USD", label: "USD - US Dollar" },
  { code: "EUR", label: "EUR - Euro" },
  { code: "GBP", label: "GBP - British Pound" },
  { code: "LKR", label: "LKR - Sri Lankan Rupee" },
  { code: "SGD", label: "SGD - Singapore Dollar" },
  { code: "AUD", label: "AUD - Australian Dollar" },
];

// ── Badge styles ─────────────────────────────────────────────────────────────

const STAGE_STYLES: Record<LeadStage, string> = {
  NEW:           "bg-slate-500/15 text-slate-300 border-slate-500/20",
  QUALIFIED:     "bg-teal-500/15 text-teal-300 border-teal-500/20",
  IN_DISCUSSION: "bg-violet-500/15 text-violet-300 border-violet-500/20",
  PROPOSAL_SENT: "bg-blue-500/15 text-blue-300 border-blue-500/20",
  WON:           "bg-emerald-500/15 text-emerald-300 border-emerald-500/20",
  LOST:          "bg-rose-500/15 text-rose-300 border-rose-500/20",
  DORMANT:       "bg-amber-500/15 text-amber-300 border-amber-500/20",
};

const STAGE_LABELS: Record<LeadStage, string> = {
  NEW: "New", QUALIFIED: "Qualified", IN_DISCUSSION: "In Discussion",
  PROPOSAL_SENT: "Proposal Sent", WON: "Won", LOST: "Lost", DORMANT: "Dormant",
};

const toLabel = (s?: string) =>
  s ? s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ") : "—";

// ── Component ─────────────────────────────────────────────────────────────────

const LeadDetails: React.FC = () => {
  const { id }   = useParams<{ id: string }>();
  const navigate  = useNavigate();

  const [lead, setLead]                     = useState<LeadResponse | null>(null);
  const [loading, setLoading]               = useState(true);
  const [error, setError]                   = useState<string | null>(null);
  const [actionLoading, setActionLoading]   = useState(false);
  const [actionError, setActionError]       = useState<string | null>(null);
  const [actionSuccess, setActionSuccess]   = useState<string | null>(null);

  // Note state
  const [note, setNote]                     = useState("");
  const [savingNote, setSavingNote]         = useState(false);

  // Mark as Lost modal
  const [showLostModal, setShowLostModal]   = useState(false);
  const [lostReason, setLostReason]         = useState("");
  const [lostError, setLostError]           = useState("");

  // Convert to Opportunity — 4-field form
  const [showConvertModal, setShowConvertModal] = useState(false);
  const [convertForm, setConvertForm] = useState({
    opportunityName: "",
    currency: "USD",
    targetValue: "",
    expectedCloseDate: "",
  });
  const [convertErrors, setConvertErrors] = useState<Record<string, string>>({});

  // ── Fetch lead ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getLeadById(id)
      .then(setLead)
      .catch(() => setError("Failed to load lead details."))
      .finally(() => setLoading(false));
  }, [id]);

  // ── Mark as Lost ─────────────────────────────────────────────────────
  const handleMarkAsLost = async () => {
    if (!id || !lostReason.trim()) {
      setLostError("Please provide a reason for marking this lead as lost.");
      return;
    }
    setActionLoading(true);
    setLostError("");
    try {
      const updated = await markLeadAsLost(id, lostReason.trim());
      setLead(updated);
      setShowLostModal(false);
      setLostReason("");
      setActionSuccess("Lead marked as lost successfully.");
      setTimeout(() => setActionSuccess(null), 4000);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setActionError(axiosErr.response?.data?.message ?? "Failed to mark lead as lost.");
    } finally {
      setActionLoading(false);
    }
  };

  // ── Convert to Opportunity — opens form modal, auto-populates ──────────
  const openConvertModal = () => {
    if (!lead) return;
    const orgOrName = lead.organizationName || lead.fullName;
    setConvertForm({
      opportunityName: `${orgOrName} - Q3 Expansion`,
      currency: "USD",
      targetValue: lead.estimatedValue != null ? String(lead.estimatedValue) : "",
      expectedCloseDate: "",
    });
    setConvertErrors({});
    setShowConvertModal(true);
  };

  const handleConvert = async () => {
    if (!id) return;
    const errs: Record<string, string> = {};
    if (!convertForm.opportunityName.trim()) errs.opportunityName = "Required";
    if (!convertForm.currency) errs.currency = "Required";
    if (!convertForm.expectedCloseDate) errs.expectedCloseDate = "Required";
    if (Object.keys(errs).length > 0) { setConvertErrors(errs); return; }

    setActionLoading(true);
    setActionError(null);
    try {
      const result = await convertLeadToOpportunity(id, {
        opportunityName: convertForm.opportunityName.trim(),
        currency: convertForm.currency,
        targetValue: convertForm.targetValue ? Number(convertForm.targetValue) : undefined,
        expectedCloseDate: convertForm.expectedCloseDate || undefined,
      });
      // Refresh lead to show WON stage
      const updatedLead = await import("../../services/leadService").then(m => m.getLeadById(id));
      setLead(updatedLead);
      setShowConvertModal(false);
      setActionSuccess(`Lead converted! Opportunity "${result.data.opportunityName}" created. 🎉`);
      setTimeout(() => setActionSuccess(null), 6000);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setActionError(axiosErr.response?.data?.message ?? "Failed to convert lead.");
    } finally {
      setActionLoading(false);
    }
  };

  // ── Save Note ─────────────────────────────────────────────────────────
  const handleSaveNote = async () => {
    if (!id || !note.trim()) return;
    setSavingNote(true);
    try {
      const updated = await updateLead(id, { notes: note.trim() });
      setLead(updated);
      setNote("");
      setActionSuccess("Note saved successfully.");
      setTimeout(() => setActionSuccess(null), 3000);
    } catch {
      setActionError("Failed to save note.");
    } finally {
      setSavingNote(false);
    }
  };

  // ── Avatar ────────────────────────────────────────────────────────────
  const initials = (name: string) =>
    name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  // ── Render ─────────────────────────────────────────────────────────────
  if (loading) return (
    <DashboardLayout pageTitle="Lead Details">
      <div className="flex items-center justify-center h-64">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-solid border-teal-500 border-r-transparent" />
      </div>
    </DashboardLayout>
  );

  if (error || !lead) return (
    <DashboardLayout pageTitle="Lead Details">
      <div className="text-center py-20">
        <AlertTriangle size={32} className="mx-auto text-rose-400 mb-3" />
        <p className="text-gray-400">{error ?? "Lead not found."}</p>
        <button
          onClick={() => navigate("/leads")}
          className="mt-4 text-teal-400 text-sm hover:underline"
        >
          ← Back to Leads
        </button>
      </div>
    </DashboardLayout>
  );

  const isWon  = lead.leadStage === "WON";
  const isLost = lead.leadStage === "LOST";

  return (
    <DashboardLayout pageTitle="Lead Details">
      <div className="max-w-5xl mx-auto">

        {/* Back */}
        <button
          onClick={() => navigate("/leads")}
          className="flex items-center gap-2 text-gray-500 hover:text-white text-sm mb-6 transition"
        >
          <ArrowLeft size={16} />
          Back to Leads
        </button>

        {/* ── Feedback banners ─────────────────────────────────────── */}
        {actionSuccess && (
          <div className="mb-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-2xl text-sm font-semibold">
            {actionSuccess}
          </div>
        )}
        {actionError && (
          <div className="mb-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-2xl text-sm font-semibold flex items-center justify-between">
            {actionError}
            <button onClick={() => setActionError(null)} className="ml-4 text-rose-300 hover:text-white">✕</button>
          </div>
        )}

        {/* ── Header Card ──────────────────────────────────────────── */}
        <div className="bg-[#15171e] border border-white/5 rounded-2xl p-6 mb-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">

            {/* Avatar + Names */}
            <div className="flex items-center gap-4 flex-1">
              <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center text-white font-bold text-xl shadow-lg shrink-0">
                <Building2 size={24} />
              </div>
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-xl font-bold text-white">{lead.fullName}</h1>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-bold border ${STAGE_STYLES[lead.leadStage]}`}>
                    {STAGE_LABELS[lead.leadStage]}
                  </span>
                </div>
                <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-500 flex-wrap">
                  {lead.organizationName && (
                    <span className="flex items-center gap-1">
                      <Building2 size={12} />
                      {lead.organizationName}
                    </span>
                  )}
                  {lead.ownerName && (
                    <span className="flex items-center gap-1">
                      <span className="text-gray-600">→</span>
                      Rep: {lead.ownerName}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* Edit */}
              <button
                id="lead-edit-btn"
                onClick={() => navigate(`/leads/${id}/edit`)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border border-white/10 text-sm font-semibold text-gray-300 bg-white/5 hover:bg-white/10 transition"
              >
                <Edit2 size={14} />
                Edit
              </button>

              {/* Mark as Lost */}
              {!isLost && !isWon && (
                <button
                  id="lead-mark-lost-btn"
                  onClick={() => setShowLostModal(true)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-500/30 text-sm font-semibold text-rose-400 bg-rose-500/5 hover:bg-rose-500/15 transition"
                >
                  <XCircle size={14} />
                  Mark as Lost
                </button>
              )}

              {/* Convert to Opportunity */}
              {!isWon && !isLost && (
                <button
                  id="lead-convert-btn"
                  onClick={openConvertModal}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-teal-600 hover:bg-teal-500 transition shadow-lg shadow-teal-600/20"
                >
                  <Rocket size={14} />
                  Convert to Opportunity
                </button>
              )}

              {isWon && (
                <span className="px-3 py-1.5 rounded-xl text-xs font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-500/20">
                  ✓ Converted to Opportunity
                </span>
              )}
              {isLost && (
                <span className="px-3 py-1.5 rounded-xl text-xs font-bold text-rose-300 bg-rose-500/10 border border-rose-500/20">
                  ✗ Marked as Lost
                </span>
              )}
            </div>
          </div>

          {/* Lost reason banner */}
          {isLost && lead.lostReason && (
            <div className="mt-4 bg-rose-500/8 border border-rose-500/20 rounded-xl px-4 py-3">
              <p className="text-xs text-gray-500 uppercase font-bold tracking-wide mb-1">Lost Reason</p>
              <p className="text-sm text-rose-300">{lead.lostReason}</p>
            </div>
          )}
        </div>

        {/* ── Main Content Grid ─────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

          {/* ── LEFT: Contact Details + Deal Info ─────────────────── */}
          <div className="space-y-5">

            {/* Contact Details */}
            <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-white">Contact Details</h2>
                <button
                  onClick={() => navigate(`/leads/${id}/edit`)}
                  className="p-1.5 rounded-lg text-gray-500 hover:text-teal-400 hover:bg-teal-500/10 transition"
                >
                  <Edit2 size={14} />
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-teal-500/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Mail size={14} className="text-teal-400" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-0.5">Email</p>
                    <p className="text-sm text-gray-200">{lead.email || "—"}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-teal-500/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Phone size={14} className="text-teal-400" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-0.5">Phone</p>
                    <p className="text-sm text-gray-200">{lead.phoneNumber || "—"}</p>
                  </div>
                </div>

                {lead.organizationName && (
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-xl bg-teal-500/10 flex items-center justify-center shrink-0 mt-0.5">
                      <MapPin size={14} className="text-teal-400" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-0.5">Organisation</p>
                      <p className="text-sm text-gray-200">{lead.organizationName}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Deal Information */}
            <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
              <h2 className="text-sm font-bold text-white mb-4">Deal Information</h2>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-[#1e2028] rounded-xl p-4">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-1">Potential Value</p>
                  <p className="text-2xl font-bold text-teal-400">
                    {lead.estimatedValue != null
                      ? `$${Number(lead.estimatedValue).toLocaleString()}`
                      : "—"}
                  </p>
                </div>
                <div className="bg-[#1e2028] rounded-xl p-4">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-1">Lead Source</p>
                  <p className="text-sm font-semibold text-gray-200">{toLabel(lead.source)}</p>
                </div>
                {lead.score && (
                  <div className="bg-[#1e2028] rounded-xl p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-1">Score</p>
                    <p className="text-sm font-bold text-amber-300">{lead.score}</p>
                  </div>
                )}
                <div className="bg-[#1e2028] rounded-xl p-4">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-1">Owner</p>
                  <p className="text-sm font-semibold text-gray-200">{lead.ownerName ?? "Unassigned"}</p>
                </div>
              </div>
            </div>
          </div>

          {/* ── RIGHT: Notes ─────────────────────────────────────────── */}
          <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5 flex flex-col">
            <h2 className="text-sm font-bold text-white mb-4">Additional Note</h2>

            {/* Existing notes */}
            {lead.notes && (
              <div className="mb-4 bg-[#1e2028] rounded-xl p-4 border border-white/5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Current Notes</p>
                <p className="text-sm text-gray-300 whitespace-pre-wrap leading-relaxed">{lead.notes}</p>
              </div>
            )}

            {/* New note textarea */}
            <textarea
              id="lead-note-textarea"
              rows={6}
              placeholder="Describe the outcome of the interaction..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full flex-1 px-4 py-3 bg-[#1e2028] border border-white/8 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all text-sm text-white placeholder-gray-600 resize-none"
            />

            {/* Note toolbar */}
            <div className="flex items-center justify-between mt-3">
              <div className="flex gap-2">
                <button className="p-2 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-white/5 transition">
                  <Paperclip size={15} />
                </button>
                <button className="p-2 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-white/5 transition">
                  <AtSign size={15} />
                </button>
                <button className="p-2 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-white/5 transition">
                  <Smile size={15} />
                </button>
              </div>
              <button
                id="lead-note-save-btn"
                onClick={handleSaveNote}
                disabled={savingNote || !note.trim()}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-teal-600 hover:bg-teal-500 disabled:opacity-40 disabled:cursor-not-allowed transition shadow-lg shadow-teal-600/20"
              >
                <Save size={14} />
                {savingNote ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>

        {/* ── Meta footer ──────────────────────────────────────────── */}
        <div className="mt-5 px-2 flex gap-6 text-xs text-gray-600">
          <span>Created: {new Date(lead.createdAt).toLocaleString()}</span>
          <span>Updated: {new Date(lead.updatedAt).toLocaleString()}</span>
        </div>
      </div>

      {/* ══ Mark as Lost Modal ════════════════════════════════════════════ */}
      {showLostModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-[#1a1d26] border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center">
                <XCircle size={20} className="text-rose-400" />
              </div>
              <div>
                <h3 className="text-white font-bold text-lg">Mark as Lost</h3>
                <p className="text-gray-500 text-xs">A reason is required to proceed.</p>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wide">
                Lost Reason <span className="text-rose-400">*</span>
              </label>
              <textarea
                id="lost-reason-input"
                rows={3}
                placeholder="e.g. Budget constraints, chose a competitor..."
                value={lostReason}
                onChange={(e) => { setLostReason(e.target.value); setLostError(""); }}
                className="w-full px-4 py-3 bg-[#1e2028] border border-white/8 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all text-sm text-white placeholder-gray-600 resize-none"
              />
              {lostError && (
                <p className="mt-1.5 text-xs text-rose-400">{lostError}</p>
              )}
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => { setShowLostModal(false); setLostReason(""); setLostError(""); }}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-300 bg-white/5 border border-white/10 hover:bg-white/10 transition"
              >
                Cancel
              </button>
              <button
                id="confirm-lost-btn"
                onClick={handleMarkAsLost}
                disabled={actionLoading}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-500 disabled:opacity-50 transition"
              >
                {actionLoading ? "Processing..." : "Confirm Lost"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══ Convert to Opportunity Modal — 4-field form (screenshot 5) ══════ */}
      {showConvertModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">

            {/* Header */}
            <div className="flex items-start justify-between p-6 pb-4 border-b border-gray-100">
              <div>
                <h3 className="text-xl font-bold text-gray-900">Convert to Opportunity</h3>
                <p className="text-sm text-gray-500 mt-0.5">
                  Transitioning '{lead.organizationName || lead.fullName}' lead to active sales pipeline.
                </p>
              </div>
              <button
                onClick={() => setShowConvertModal(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Opportunity Details</p>

              {/* Opportunity Name — auto-populated */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">
                  Opportunity Name
                </label>
                <input
                  id="convert-opp-name"
                  type="text"
                  value={convertForm.opportunityName}
                  onChange={(e) => setConvertForm((f) => ({ ...f, opportunityName: e.target.value }))}
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600 transition text-sm text-gray-800"
                />
                {convertErrors.opportunityName && (
                  <p className="mt-1 text-xs text-red-500">{convertErrors.opportunityName}</p>
                )}
              </div>

              {/* Expected Close Date + Currency */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">
                    Expected Close Date
                  </label>
                  <input
                    id="convert-close-date"
                    type="date"
                    value={convertForm.expectedCloseDate}
                    onChange={(e) => setConvertForm((f) => ({ ...f, expectedCloseDate: e.target.value }))}
                    className={"w-full px-4 py-3 bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600 transition text-sm text-gray-800 cursor-pointer" + (convertErrors.expectedCloseDate ? " border-red-400" : " border-gray-200")}
                  />
                  {convertErrors.expectedCloseDate && (
                    <p className="mt-1 text-xs text-red-500">{convertErrors.expectedCloseDate}</p>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">
                    Currency
                  </label>
                  <div className="relative">
                    <select
                      id="convert-currency"
                      value={convertForm.currency}
                      onChange={(e) => setConvertForm((f) => ({ ...f, currency: e.target.value }))}
                      className="w-full px-4 py-3 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600 transition text-sm text-gray-800 appearance-none cursor-pointer pr-8"
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c.code} value={c.code}>{c.label}</option>
                      ))}
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Target Value — auto-populated from lead.estimatedValue */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">
                  Target Value
                </label>
                <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-teal-500/30 focus-within:border-teal-600 transition">
                  <span className="px-3 py-3 bg-gray-50 text-gray-500 text-sm font-medium border-r border-gray-200">$</span>
                  <input
                    id="convert-target-value"
                    type="number"
                    min="0"
                    step="0.01"
                    value={convertForm.targetValue}
                    onChange={(e) => setConvertForm((f) => ({ ...f, targetValue: e.target.value }))}
                    placeholder="0.00"
                    className="flex-1 px-4 py-3 bg-white focus:outline-none text-sm text-gray-800"
                  />
                </div>
              </div>

              {actionError && (
                <div className="bg-red-50 border border-red-200 text-red-600 text-sm p-3 rounded-lg">
                  {actionError}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-gray-100 flex justify-between gap-3">
              <button
                onClick={() => setShowConvertModal(false)}
                className="px-5 py-2.5 rounded-lg text-sm font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 transition"
              >
                Back
              </button>
              <button
                id="confirm-convert-btn"
                onClick={handleConvert}
                disabled={actionLoading}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-md shadow-teal-600/20"
              >
                <Rocket size={14} />
                {actionLoading ? "Converting..." : "Convert & Create Opportunity"}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default LeadDetails;
