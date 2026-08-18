import React, { useEffect, useState, useCallback } from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import api from "../../api/axiosConfig";
import {
  Phone,
  Mail,
  Users,
  StickyNote,
  MessageCircle,
  Plus,
  Filter,
  RefreshCw,
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  Link2,
  X,
  ChevronDown,
  Clock,
  CheckCircle2,
  XCircle,
  AlarmClock,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type ChannelType = "CALL" | "EMAIL" | "MEETING" | "NOTE" | "WHATSAPP";
type Direction = "INBOUND" | "OUTBOUND";
type CommStatus = "COMPLETED" | "SCHEDULED" | "CANCELLED";

interface CommunicationEntry {
  id: string;
  channelType: ChannelType;
  direction: Direction;
  status: CommStatus;
  subject: string;
  content?: string;
  organizationId?: string;
  organizationName?: string;
  contactId?: string;
  contactName?: string;
  loggedByUserId?: string;
  loggedByName?: string;
  communicationDate: string;
  nextFollowUpDate?: string;
  createdAt: string;
  linkedEntityType?: string;
  linkedEntityId?: string;
  linkedEntityLabel?: string;
}

interface Organisation {
  id: string;
  organizationName: string;
}

interface OrgPage {
  content: Organisation[];
}

interface Contact {
  id: string;
  fullName: string;
}

// ─── Channel Config ───────────────────────────────────────────────────────────

const CHANNEL_CONFIG: Record<
  ChannelType,
  { label: string; icon: React.ReactNode; color: string; bg: string; border: string }
> = {
  CALL: {
    label: "Call",
    icon: <Phone size={14} />,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/30",
  },
  EMAIL: {
    label: "Email",
    icon: <Mail size={14} />,
    color: "text-sky-400",
    bg: "bg-sky-500/10",
    border: "border-sky-500/30",
  },
  MEETING: {
    label: "Meeting",
    icon: <Users size={14} />,
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/30",
  },
  NOTE: {
    label: "Note",
    icon: <StickyNote size={14} />,
    color: "text-purple-400",
    bg: "bg-purple-500/10",
    border: "border-purple-500/30",
  },
  WHATSAPP: {
    label: "WhatsApp",
    icon: <MessageCircle size={14} />,
    color: "text-green-400",
    bg: "bg-green-500/10",
    border: "border-green-500/30",
  },
};

const STATUS_CONFIG: Record<CommStatus, { label: string; icon: React.ReactNode; color: string }> = {
  COMPLETED: { label: "Completed", icon: <CheckCircle2 size={12} />, color: "text-emerald-400" },
  SCHEDULED: { label: "Scheduled", icon: <AlarmClock size={12} />, color: "text-amber-400" },
  CANCELLED: { label: "Cancelled", icon: <XCircle size={12} />, color: "text-red-400" },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
};

const toDateTimeLocal = (date?: Date) => {
  if (!date) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

// ─── Log Communication Modal ──────────────────────────────────────────────────

interface ModalProps {
  open: boolean;
  initialChannel?: ChannelType;
  organisations: Organisation[];
  onClose: () => void;
  onSaved: () => void;
}

const LogCommunicationModal: React.FC<ModalProps> = ({
  open, initialChannel, organisations, onClose, onSaved,
}) => {
  const [channelType, setChannelType] = useState<ChannelType>(initialChannel ?? "CALL");
  const [direction, setDirection] = useState<Direction>("OUTBOUND");
  const [status, setStatus] = useState<CommStatus>("COMPLETED");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [orgId, setOrgId] = useState("");
  const [orgName, setOrgName] = useState("");
  const [contactId, setContactId] = useState("");
  const [contactName, setContactName] = useState("");
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [commDate, setCommDate] = useState(toDateTimeLocal(new Date()));
  const [followUpDate, setFollowUpDate] = useState("");
  const [linkedEntityType, setLinkedEntityType] = useState("");
  const [linkedEntityId, setLinkedEntityId] = useState("");
  const [linkedEntityLabel, setLinkedEntityLabel] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Reset when channel changes via quick-action buttons
  useEffect(() => {
    if (initialChannel) setChannelType(initialChannel);
  }, [initialChannel]);

  // Load contacts when org changes
  useEffect(() => {
    if (!orgId) { setContacts([]); setContactId(""); setContactName(""); return; }
    void api.get<Contact[]>(`/api/contacts?organizationId=${orgId}`)
      .then(r => setContacts(r.data))
      .catch(() => setContacts([]));
  }, [orgId]);

  if (!open) return null;

  const handleOrgChange = (id: string) => {
    setOrgId(id);
    const found = organisations.find(o => o.id === id);
    setOrgName(found?.organizationName ?? "");
    setContactId("");
    setContactName("");
  };

  const handleContactChange = (id: string) => {
    setContactId(id);
    const found = contacts.find(c => c.id === id);
    setContactName(found?.fullName ?? "");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!subject.trim()) { setError("Subject is required."); return; }
    if (!orgId) { setError("Please select an organisation."); return; }
    setSaving(true);
    try {
      await api.post("/api/communications", {
        channelType, direction, status, subject, content,
        organizationId: orgId, organizationName: orgName,
        contactId: contactId || null, contactName: contactName || null,
        communicationDate: commDate || null,
        nextFollowUpDate: followUpDate || null,
        linkedEntityType: linkedEntityType || null,
        linkedEntityId: linkedEntityId || null,
        linkedEntityLabel: linkedEntityLabel || null,
      });
      onSaved();
      onClose();
    } catch {
      setError("Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const cfg = CHANNEL_CONFIG[channelType];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-2xl bg-[#13161e] border border-white/8 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
          <div className="flex items-center gap-3">
            <span className={`p-2 rounded-xl ${cfg.bg} ${cfg.color} ${cfg.border} border`}>
              {cfg.icon}
            </span>
            <div>
              <h2 className="text-sm font-bold text-white">Log Communication</h2>
              <p className="text-xs text-gray-500">BRD §3.5 — Client Interaction Record</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-white/5 transition"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={(e) => void handleSubmit(e)} className="overflow-y-auto flex-1">
          <div className="p-6 space-y-5">
            {/* Channel Type */}
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-2">Channel Type</label>
              <div className="grid grid-cols-5 gap-2">
                {(Object.keys(CHANNEL_CONFIG) as ChannelType[]).map((ch) => {
                  const c = CHANNEL_CONFIG[ch];
                  return (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setChannelType(ch)}
                      className={`flex flex-col items-center gap-1.5 py-2.5 px-2 rounded-xl border text-xs font-medium transition-all ${
                        channelType === ch
                          ? `${c.bg} ${c.color} ${c.border} border`
                          : "bg-white/3 border-white/5 text-gray-500 hover:border-white/10 hover:text-gray-300"
                      }`}
                    >
                      {c.icon}
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Direction + Status row */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5">Direction</label>
                <div className="flex gap-2">
                  {(["INBOUND", "OUTBOUND"] as Direction[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDirection(d)}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-medium transition-all ${
                        direction === d
                          ? "bg-teal-500/10 border-teal-500/30 text-teal-400"
                          : "bg-white/3 border-white/5 text-gray-500 hover:border-white/10"
                      }`}
                    >
                      {d === "INBOUND" ? <ArrowDownLeft size={12} /> : <ArrowUpRight size={12} />}
                      {d.charAt(0) + d.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5">Status</label>
                <div className="relative">
                  <select
                    value={status}
                    onChange={e => setStatus(e.target.value as CommStatus)}
                    className="w-full appearance-none bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-teal-500/40"
                  >
                    <option value="COMPLETED">Completed</option>
                    <option value="SCHEDULED">Scheduled</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                  <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Subject */}
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">
                Subject / Title <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={subject}
                onChange={e => setSubject(e.target.value)}
                placeholder="e.g. Q3 Renewal Discussion Call"
                className="w-full bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-teal-500/40 placeholder-gray-600"
              />
            </div>

            {/* Organisation + Contact */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5">
                  Organisation <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <select
                    value={orgId}
                    onChange={e => handleOrgChange(e.target.value)}
                    className="w-full appearance-none bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-teal-500/40"
                  >
                    <option value="">Select organisation…</option>
                    {organisations.map(o => (
                      <option key={o.id} value={o.id}>{o.organizationName}</option>
                    ))}
                  </select>
                  <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5">Contact Person</label>
                <div className="relative">
                  <select
                    value={contactId}
                    onChange={e => handleContactChange(e.target.value)}
                    disabled={!orgId}
                    className="w-full appearance-none bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-teal-500/40 disabled:opacity-40"
                  >
                    <option value="">Select contact…</option>
                    {contacts.map(c => (
                      <option key={c.id} value={c.id}>{c.fullName}</option>
                    ))}
                  </select>
                  <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Notes / Content */}
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">
                {channelType === "MEETING" ? "Meeting Minutes (MoM)" : "Notes / Summary"}
              </label>
              <textarea
                value={content}
                onChange={e => setContent(e.target.value)}
                rows={4}
                placeholder={
                  channelType === "MEETING"
                    ? "Attendees, agenda, decisions made, action items…"
                    : "Conversation summary, key points discussed…"
                }
                className="w-full bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-teal-500/40 placeholder-gray-600 resize-none"
              />
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5 flex items-center gap-1.5">
                  <Calendar size={11} /> Communication Date
                </label>
                <input
                  type="datetime-local"
                  value={commDate}
                  onChange={e => setCommDate(e.target.value)}
                  className="w-full bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-teal-500/40"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5 flex items-center gap-1.5">
                  <AlarmClock size={11} /> Next Follow-up Date
                </label>
                <input
                  type="datetime-local"
                  value={followUpDate}
                  onChange={e => setFollowUpDate(e.target.value)}
                  className="w-full bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-teal-500/40"
                />
              </div>
            </div>

            {/* Contextual Link */}
            <div className="border border-white/5 rounded-xl p-4 space-y-3 bg-white/[0.01]">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                <Link2 size={11} /> Contextual Link (optional)
              </p>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <div className="relative">
                    <select
                      value={linkedEntityType}
                      onChange={e => setLinkedEntityType(e.target.value)}
                      className="w-full appearance-none bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-teal-500/40"
                    >
                      <option value="">Entity type…</option>
                      <option value="PROPOSAL">Proposal</option>
                      <option value="PROJECT">Project</option>
                      <option value="SUPPORT_TICKET">Support Ticket</option>
                      <option value="OPPORTUNITY">Opportunity</option>
                    </select>
                    <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                  </div>
                </div>
                <div>
                  <input
                    type="text"
                    value={linkedEntityId}
                    onChange={e => setLinkedEntityId(e.target.value)}
                    placeholder="Entity UUID…"
                    className="w-full bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-teal-500/40 placeholder-gray-600"
                  />
                </div>
                <div>
                  <input
                    type="text"
                    value={linkedEntityLabel}
                    onChange={e => setLinkedEntityLabel(e.target.value)}
                    placeholder="Display label…"
                    className="w-full bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-teal-500/40 placeholder-gray-600"
                  />
                </div>
              </div>
            </div>

            {error && (
              <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
                {error}
              </p>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-white/5 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-gray-400 hover:text-white hover:bg-white/5 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl text-xs font-semibold bg-teal-500 text-white hover:bg-teal-400 disabled:opacity-50 transition flex items-center gap-2"
            >
              {saving ? (
                <>
                  <RefreshCw size={12} className="animate-spin" /> Saving…
                </>
              ) : (
                "Save Communication Log"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Timeline Card ────────────────────────────────────────────────────────────

const TimelineCard: React.FC<{ entry: CommunicationEntry }> = ({ entry }) => {
  const cfg = CHANNEL_CONFIG[entry.channelType];
  const statusCfg = STATUS_CONFIG[entry.status];
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="relative flex gap-4">
      {/* Timeline dot + line */}
      <div className="flex flex-col items-center shrink-0">
        <span className={`w-9 h-9 rounded-xl flex items-center justify-center border ${cfg.bg} ${cfg.color} ${cfg.border} shrink-0`}>
          {cfg.icon}
        </span>
        <div className="flex-1 w-px bg-white/5 mt-2" />
      </div>

      {/* Card */}
      <div className="flex-1 pb-6">
        <div className="bg-[#15171e] border border-white/5 rounded-2xl overflow-hidden hover:border-white/10 transition-all">
          {/* Card header */}
          <div className="flex items-start justify-between gap-3 px-5 py-4">
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                {/* Channel badge */}
                <span className={`inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-lg border ${cfg.bg} ${cfg.color} ${cfg.border}`}>
                  {cfg.icon} {cfg.label}
                </span>
                {/* Direction badge */}
                <span className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-lg ${
                  entry.direction === "INBOUND"
                    ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                    : "bg-orange-500/10 text-orange-400 border border-orange-500/20"
                }`}>
                  {entry.direction === "INBOUND"
                    ? <ArrowDownLeft size={10} />
                    : <ArrowUpRight size={10} />}
                  {entry.direction.charAt(0) + entry.direction.slice(1).toLowerCase()}
                </span>
                {/* Status */}
                <span className={`inline-flex items-center gap-1 text-[10px] font-medium ${statusCfg.color}`}>
                  {statusCfg.icon} {statusCfg.label}
                </span>
              </div>
              <h3 className="text-sm font-semibold text-white leading-tight truncate">
                {entry.subject}
              </h3>
              <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] text-gray-500">
                {entry.organizationName && (
                  <span className="flex items-center gap-1">
                    🏢 {entry.organizationName}
                  </span>
                )}
                {entry.contactName && (
                  <span className="flex items-center gap-1">
                    👤 {entry.contactName}
                  </span>
                )}
                {entry.loggedByName && (
                  <span className="flex items-center gap-1">
                    Logged by {entry.loggedByName}
                  </span>
                )}
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[11px] text-gray-400 flex items-center gap-1 justify-end">
                <Clock size={11} />
                {formatDate(entry.communicationDate ?? entry.createdAt)}
              </p>
              {entry.nextFollowUpDate && (
                <p className="text-[10px] text-amber-400 flex items-center gap-1 justify-end mt-1">
                  <AlarmClock size={10} />
                  Follow-up {formatDate(entry.nextFollowUpDate)}
                </p>
              )}
            </div>
          </div>

          {/* Linked entity */}
          {entry.linkedEntityType && entry.linkedEntityLabel && (
            <div className="px-5 pb-3">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-medium px-2.5 py-1 rounded-lg bg-teal-500/5 border border-teal-500/15 text-teal-400">
                <Link2 size={10} />
                Linked to {entry.linkedEntityType}: {entry.linkedEntityLabel}
              </span>
            </div>
          )}

          {/* Expandable notes */}
          {entry.content && (
            <div className="border-t border-white/5">
              <button
                onClick={() => setExpanded(e => !e)}
                className="w-full flex items-center justify-between px-5 py-2.5 text-[11px] text-gray-500 hover:text-gray-300 hover:bg-white/[0.02] transition"
              >
                <span>{expanded ? "Hide" : "Show"} notes</span>
                <ChevronDown
                  size={13}
                  className={`transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
                />
              </button>
              {expanded && (
                <div className="px-5 pb-4 text-xs text-gray-300 whitespace-pre-wrap leading-relaxed bg-white/[0.01]">
                  {entry.content}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Quick Action Button ──────────────────────────────────────────────────────

const QuickActionBtn: React.FC<{
  channel: ChannelType;
  label: string;
  onClick: () => void;
}> = ({ channel, label, onClick }) => {
  const cfg = CHANNEL_CONFIG[channel];
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all hover:scale-[1.02] active:scale-[0.98] ${cfg.bg} ${cfg.color} ${cfg.border}`}
    >
      {cfg.icon}
      {label}
    </button>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────

const ClientCommunicationsPage: React.FC = () => {
  const { userEmail } = useAuth();

  const [entries, setEntries]           = useState<CommunicationEntry[]>([]);
  const [organisations, setOrgs]         = useState<Organisation[]>([]);
  const [loading, setLoading]           = useState(true);
  const [refreshing, setRefreshing]     = useState(false);
  const [error, setError]               = useState("");

  // Filters
  const [filterChannel, setFilterChannel] = useState("");
  const [filterOrgId, setFilterOrgId]     = useState("");

  // Modal
  const [modalOpen, setModalOpen]           = useState(false);
  const [modalChannel, setModalChannel]     = useState<ChannelType | undefined>();

  const openModal = (channel?: ChannelType) => {
    setModalChannel(channel);
    setModalOpen(true);
  };

  const fetchLogs = useCallback(async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    try {
      const params = new URLSearchParams();
      if (filterChannel) params.set("channelType", filterChannel);
      if (filterOrgId)   params.set("organizationId", filterOrgId);
      const qs = params.toString() ? `?${params.toString()}` : "";
      const res = await api.get<CommunicationEntry[]>(`/api/communications${qs}`);
      setEntries(res.data);
      setError("");
    } catch {
      setError("Failed to load communication logs.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filterChannel, filterOrgId]);

  // Load organisations for dropdown
  useEffect(() => {
    void api.get<OrgPage>("/api/organizations?size=200")
      .then(r => setOrgs(r.data.content ?? []))
      .catch(() => {});
  }, []);

  // Fetch logs on mount and filter change
  useEffect(() => {
    void fetchLogs();
  }, [fetchLogs]);

  // Suppress unused import warning
  void userEmail;

  return (
    <DashboardLayout pageTitle="Client Communications">
      <div className="max-w-5xl mx-auto space-y-6">

        {/* ── Page Header ── */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-white">Client Communication Log</h1>
            <p className="text-xs text-gray-500 mt-1">
              BRD §3.5 — Calls, emails, meetings, notes &amp; WhatsApp interactions
            </p>
          </div>
          <button
            onClick={() => void fetchLogs(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-3 py-2 rounded-xl border border-white/8 text-xs text-gray-400 hover:text-white hover:border-white/20 transition"
          >
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {/* ── Quick Action Toolbar ── */}
        <div className="flex flex-wrap items-center gap-3 p-4 bg-[#13161e] border border-white/5 rounded-2xl">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 mr-1">
            Quick Log:
          </span>
          <QuickActionBtn channel="CALL"     label="Log Call"              onClick={() => openModal("CALL")} />
          <QuickActionBtn channel="EMAIL"    label="Log Email"             onClick={() => openModal("EMAIL")} />
          <QuickActionBtn channel="MEETING"  label="Record MoM"            onClick={() => openModal("MEETING")} />
          <QuickActionBtn channel="WHATSAPP" label="Log WhatsApp"          onClick={() => openModal("WHATSAPP")} />
          <QuickActionBtn channel="NOTE"     label="Add Note"              onClick={() => openModal("NOTE")} />
          <div className="flex-1" />
          <button
            onClick={() => openModal()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-white text-xs font-semibold transition"
          >
            <Plus size={13} /> New Log
          </button>
        </div>

        {/* ── Filters ── */}
        <div className="flex flex-wrap items-center gap-3 px-1">
          <Filter size={13} className="text-gray-500" />
          <div className="relative">
            <select
              value={filterChannel}
              onChange={e => setFilterChannel(e.target.value)}
              className="appearance-none bg-[#13161e] border border-white/8 rounded-xl text-xs text-white pl-3 pr-8 py-2 focus:outline-none focus:border-teal-500/40"
            >
              <option value="">All Channels</option>
              {(Object.keys(CHANNEL_CONFIG) as ChannelType[]).map(ch => (
                <option key={ch} value={ch}>{CHANNEL_CONFIG[ch].label}</option>
              ))}
            </select>
            <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
          </div>
          <div className="relative">
            <select
              value={filterOrgId}
              onChange={e => setFilterOrgId(e.target.value)}
              className="appearance-none bg-[#13161e] border border-white/8 rounded-xl text-xs text-white pl-3 pr-8 py-2 focus:outline-none focus:border-teal-500/40"
            >
              <option value="">All Organisations</option>
              {organisations.map(o => (
                <option key={o.id} value={o.id}>{o.organizationName}</option>
              ))}
            </select>
            <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
          </div>
          {(filterChannel || filterOrgId) && (
            <button
              onClick={() => { setFilterChannel(""); setFilterOrgId(""); }}
              className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-white transition"
            >
              <X size={12} /> Clear
            </button>
          )}
          <span className="ml-auto text-xs text-gray-600">
            {entries.length} record{entries.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* ── Activity Timeline Feed ── */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-center">
            <RefreshCw size={24} className="animate-spin text-teal-500/50" />
            <p className="text-xs text-gray-500">Loading communication logs…</p>
          </div>
        ) : error ? (
          <div className="bg-red-500/10 border border-red-500/20 rounded-2xl px-5 py-4 text-xs text-red-400">
            {error}
          </div>
        ) : entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
            <div className="w-14 h-14 rounded-2xl bg-white/3 border border-white/5 flex items-center justify-center">
              <MessageCircle size={24} className="text-gray-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-400">No communications logged yet</p>
              <p className="text-xs text-gray-600 mt-1">
                Use the quick action buttons above to log your first interaction.
              </p>
            </div>
            <button
              onClick={() => openModal()}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-white text-xs font-semibold transition"
            >
              <Plus size={13} /> Log First Communication
            </button>
          </div>
        ) : (
          <div className="pt-2">
            {entries.map((entry) => (
              <TimelineCard key={entry.id} entry={entry} />
            ))}
          </div>
        )}
      </div>

      {/* ── Modal ── */}
      <LogCommunicationModal
        open={modalOpen}
        initialChannel={modalChannel}
        organisations={organisations}
        onClose={() => setModalOpen(false)}
        onSaved={() => void fetchLogs()}
      />
    </DashboardLayout>
  );
};

export default ClientCommunicationsPage;
