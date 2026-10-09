import React, { useEffect, useState, useCallback, useMemo } from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import api from "../../api/axiosConfig";
import { Calendar as BigCalendar, dateFnsLocalizer, Views } from "react-big-calendar";
import { format, parse, startOfWeek, getDay } from "date-fns";
import { enUS } from "date-fns/locale/en-US";
import "react-big-calendar/lib/css/react-big-calendar.css";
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
  Calendar as CalendarIcon,
  LayoutList,
  Link2,
  X,
  ChevronDown,
  Clock,
  CheckCircle2,
  XCircle,
  AlarmClock,
  Building2,
  FolderKanban,
} from "lucide-react";
import { getProjects, type ProjectSummaryResponse } from "../../services/projectLifecycleService";

// ─── Localizer & Calendar Types ────────────────────────────────────────────────

const locales = {
  "en-US": enUS,
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

interface CommCalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  channelType: ChannelType;
  entry: CommunicationEntry;
  isFollowUp?: boolean;
}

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
  organizationId?: string;
  jobTitle?: string;
}

// ─── Channel Config ───────────────────────────────────────────────────────────

const CHANNEL_CONFIG: Record<
  ChannelType,
  { label: string; icon: React.ReactNode; color: string; bg: string; border: string }
> = {
  CALL: {
    label: "Call",
    icon: <Phone size={14} />,
    color: "text-blue-600 dark:text-blue-400",
    bg: "bg-blue-500/10",
    border: "border-blue-500/30",
  },
  EMAIL: {
    label: "Email",
    icon: <Mail size={14} />,
    color: "text-sky-600 dark:text-sky-400",
    bg: "bg-sky-500/10",
    border: "border-sky-500/30",
  },
  MEETING: {
    label: "Meeting",
    icon: <Users size={14} />,
    color: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/30",
  },
  NOTE: {
    label: "Note",
    icon: <StickyNote size={14} />,
    color: "text-purple-600 dark:text-purple-400",
    bg: "bg-purple-500/10",
    border: "border-purple-500/30",
  },
  WHATSAPP: {
    label: "WhatsApp",
    icon: <MessageCircle size={14} />,
    color: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/30",
  },
};

const STATUS_CONFIG: Record<CommStatus, { label: string; icon: React.ReactNode; color: string }> = {
  COMPLETED: { label: "Completed", icon: <CheckCircle2 size={12} />, color: "text-blue-400" },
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
  initialStatus?: CommStatus;
  organisations: Organisation[];
  onClose: () => void;
  onSaved: () => void;
}

const LogCommunicationModal: React.FC<ModalProps> = ({
  open, initialChannel, initialStatus, organisations, onClose, onSaved,
}) => {
  const [channelType, setChannelType] = useState<ChannelType>(initialChannel ?? "CALL");
  const [direction, setDirection] = useState<Direction>("OUTBOUND");
  const [status, setStatus] = useState<CommStatus>(initialStatus ?? "COMPLETED");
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

  // Projects & Link target state for scheduling / linking
  const [projects, setProjects] = useState<ProjectSummaryResponse[]>([]);
  const [linkTarget, setLinkTarget] = useState<"PROJECT" | "ORGANIZATION">("PROJECT");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");

  // Load projects list
  useEffect(() => {
    void getProjects(0, 300, undefined, undefined, undefined, undefined, true)
      .then((page) => setProjects(page.content ?? []))
      .catch(() => setProjects([]));
  }, []);

  // Reset when modal opens or initial props change
  useEffect(() => {
    if (open) {
      setError("");
      setSubject("");
      setContent("");
      setContactId("");
      setContactName("");
      setSelectedProjectId("");
      setLinkedEntityType("");
      setLinkedEntityId("");
      setLinkedEntityLabel("");

      if (initialChannel) setChannelType(initialChannel);
      const s = initialStatus ?? "COMPLETED";
      setStatus(s);
      if (s === "SCHEDULED") {
        setCommDate("");
        setFollowUpDate("");
        setLinkTarget("PROJECT");
        setDirection("OUTBOUND");
      } else {
        setCommDate(toDateTimeLocal(new Date()));
        setFollowUpDate("");
        setLinkTarget("ORGANIZATION");
      }
    }
  }, [open, initialChannel, initialStatus]);

  // Load contacts when org changes - strictly for that organisation
  useEffect(() => {
    if (!orgId) { setContacts([]); setContactId(""); setContactName(""); return; }
    void api.get<Contact[]>(`/api/organizations/${orgId}/contacts`)
      .then(r => {
        const list = Array.isArray(r.data) ? r.data : [];
        setContacts(list.filter(c => !c.organizationId || c.organizationId === orgId));
      })
      .catch(() => {
        void api.get<Contact[]>(`/api/contacts?organizationId=${orgId}`)
          .then(r2 => {
            const list2 = Array.isArray(r2.data) ? r2.data : [];
            setContacts(list2.filter(c => !c.organizationId || c.organizationId === orgId));
          })
          .catch(() => setContacts([]));
      });
  }, [orgId]);

  if (!open) return null;

  const isScheduled = status === "SCHEDULED";

  // Handle direct project select
  const handleProjectSelect = (projId: string) => {
    setSelectedProjectId(projId);
    const found = projects.find(p => p.id === projId);
    if (found) {
      setLinkedEntityType("PROJECT");
      setLinkedEntityId(found.id);
      setLinkedEntityLabel(`${found.projectNumber} - ${found.projectName}`);
      setOrgId(found.organizationId ?? "");
      setOrgName(found.organizationName ?? "");
    } else {
      setLinkedEntityType("");
      setLinkedEntityId("");
      setLinkedEntityLabel("");
      setOrgId("");
      setOrgName("");
    }
    setContactId("");
    setContactName("");
  };

  // Handle organization change
  const handleOrgChange = (id: string) => {
    setOrgId(id);
    const found = organisations.find(o => o.id === id);
    setOrgName(found?.organizationName ?? "");
    setContactId("");
    setContactName("");
    // If selected project does not match this org, reset it
    if (selectedProjectId) {
      const proj = projects.find(p => p.id === selectedProjectId);
      if (proj?.organizationId !== id) {
        setSelectedProjectId("");
        setLinkedEntityType("");
        setLinkedEntityId("");
        setLinkedEntityLabel("");
      }
    }
  };

  // Handle optional project change under organization mode
  const handleOrgProjectChange = (projId: string) => {
    setSelectedProjectId(projId);
    const found = projects.find(p => p.id === projId);
    if (found) {
      setLinkedEntityType("PROJECT");
      setLinkedEntityId(found.id);
      setLinkedEntityLabel(`${found.projectNumber} - ${found.projectName}`);
    } else {
      setLinkedEntityType("");
      setLinkedEntityId("");
      setLinkedEntityLabel("");
    }
  };

  const handleContactChange = (id: string) => {
    setContactId(id);
    const found = contacts.find(c => c.id === id);
    setContactName(found?.fullName ?? "");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Auto-generate subject for scheduling if omitted
    const finalSubject = subject.trim() || (
      isScheduled
        ? `${channelType === "NOTE" ? "Reminder" : "Meeting"}${linkedEntityLabel ? ` — ${linkedEntityLabel}` : orgName ? ` with ${orgName}` : ""}`
        : ""
    );

    if (!finalSubject) {
      setError("Subject / Title is required.");
      return;
    }

    if (!orgId) {
      setError(
        isScheduled && linkTarget === "PROJECT"
          ? "Please select a project."
          : "Please select an organisation."
      );
      return;
    }

    if (isScheduled && !commDate) {
      setError("Please select the scheduled date & time.");
      return;
    }

    setSaving(true);
    try {
      await api.post("/api/communications", {
        channelType: isScheduled ? (initialChannel ?? "MEETING") : channelType,
        direction: isScheduled ? "OUTBOUND" : direction,
        status: isScheduled ? "SCHEDULED" : status,
        subject: finalSubject,
        content: content.trim() || (isScheduled ? "Scheduled meeting" : ""),
        organizationId: orgId,
        organizationName: orgName,
        contactId: contactId || null,
        contactName: contactName || null,
        communicationDate: commDate || null,
        nextFollowUpDate: isScheduled ? null : (followUpDate || null),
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
            <span className={`p-2 rounded-xl ${isScheduled ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" : `${cfg.bg} ${cfg.color} ${cfg.border} border`}`}>
              {isScheduled ? <CalendarIcon size={16} /> : cfg.icon}
            </span>
            <div>
              <h2 className="text-sm font-bold text-white">
                {isScheduled
                  ? (channelType === "NOTE" ? "Set Scheduled Reminder" : "Schedule Meeting / Event")
                  : "Log Communication"}
              </h2>
              <p className="text-xs text-gray-500">
                {isScheduled
                  ? "Schedule interaction linked to a project or organisation"
                  : "Client interaction record"}
              </p>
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
          {isScheduled ? (
            /* ─────────────────────────────────────────────────────────────
               STREAMLINED SCHEDULE INTERFACE:
               - Link project or specific organization
               - Contact person (if available)
               - Scheduled date & time (single date field)
               - Meeting title (optional) & Meeting note / agenda
               ───────────────────────────────────────────────────────────── */
            <div className="p-6 space-y-4">
              {/* Associate With: Project vs Organisation Toggle */}
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-2">
                  Associate With <span className="text-red-400">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-[#0f1117] border border-white/8 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setLinkTarget("PROJECT")}
                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition ${
                      linkTarget === "PROJECT"
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-gray-400 hover:text-white"
                    }`}
                  >
                    <FolderKanban size={13} /> Link Project
                  </button>
                  <button
                    type="button"
                    onClick={() => setLinkTarget("ORGANIZATION")}
                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition ${
                      linkTarget === "ORGANIZATION"
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-gray-400 hover:text-white"
                    }`}
                  >
                    <Building2 size={13} /> Specific Organisation
                  </button>
                </div>
              </div>

              {/* Project or Organisation selector */}
              {linkTarget === "PROJECT" ? (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1.5">
                      Select Project <span className="text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <select
                        value={selectedProjectId}
                        onChange={(e) => handleProjectSelect(e.target.value)}
                        className="w-full appearance-none bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 pr-8 focus:outline-none focus:border-blue-500/40"
                      >
                        <option value="">Choose a project…</option>
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>
                            [{p.projectNumber}] {p.projectName} {p.organizationName ? `— ${p.organizationName}` : ""}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                    </div>
                  </div>

                  {orgName && (
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-300">
                      <Building2 size={13} className="shrink-0 text-blue-400" />
                      <span>Linked Organisation: <strong className="text-white">{orgName}</strong></span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1.5">
                      Select Organisation <span className="text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <select
                        value={orgId}
                        onChange={(e) => handleOrgChange(e.target.value)}
                        className="w-full appearance-none bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 pr-8 focus:outline-none focus:border-blue-500/40"
                      >
                        <option value="">Choose an organisation…</option>
                        {organisations.map((o) => (
                          <option key={o.id} value={o.id}>{o.organizationName}</option>
                        ))}
                      </select>
                      <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                    </div>
                  </div>

                  {orgId && (
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1.5">
                        Link to Project <span className="text-gray-500">(Optional)</span>
                      </label>
                      <div className="relative">
                        <select
                          value={selectedProjectId}
                          onChange={(e) => handleOrgProjectChange(e.target.value)}
                          className="w-full appearance-none bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 pr-8 focus:outline-none focus:border-blue-500/40"
                        >
                          <option value="">No specific project (Organisation level meeting)</option>
                          {projects
                            .filter((p) => p.organizationId === orgId)
                            .map((p) => (
                              <option key={p.id} value={p.id}>
                                [{p.projectNumber}] {p.projectName}
                              </option>
                            ))}
                        </select>
                        <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Contact Person */}
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5">
                  Contact Person <span className="text-gray-500">(Optional)</span>
                </label>
                <div className="relative">
                  <select
                    value={contactId}
                    onChange={(e) => handleContactChange(e.target.value)}
                    disabled={!orgId}
                    className="w-full appearance-none bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 pr-8 focus:outline-none focus:border-blue-500/40 disabled:opacity-40"
                  >
                    <option value="">
                      {!orgId
                        ? "Select project or organisation first…"
                        : contacts.length === 0
                        ? "No contacts found for this organisation"
                        : "Select contact person (optional)…"}
                    </option>
                    {contacts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName}{c.jobTitle ? ` (${c.jobTitle})` : ""}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                </div>
              </div>

              {/* Scheduled Date & Time - One single date field */}
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5 flex items-center gap-1.5">
                  <CalendarIcon size={12} className="text-amber-400" />
                  Scheduled Date & Time <span className="text-red-400">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={commDate}
                  onChange={(e) => setCommDate(e.target.value)}
                  className="w-full bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-amber-500/40"
                />
              </div>

              {/* Meeting Subject / Title (Optional) */}
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5">
                  Meeting Title / Topic <span className="text-gray-500">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={`e.g. Project Sync (Defaults to Meeting with ${orgName || "Client"})`}
                  className="w-full bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-blue-500/40 placeholder-gray-600"
                />
              </div>

              {/* Meeting Note / Agenda */}
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5">
                  Meeting Note / Agenda
                </label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={4}
                  placeholder="Meeting agenda, key topics to cover, preparation notes..."
                  className="w-full bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-blue-500/40 placeholder-gray-600 resize-none"
                />
              </div>

              {error && (
                <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}
            </div>
          ) : (
            /* ─────────────────────────────────────────────────────────────
               STANDARD LOG INTERFACE (Calls, Emails, MoM, WhatsApp, Notes):
               ───────────────────────────────────────────────────────────── */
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
                            ? "bg-blue-500/10 border-blue-500/30 text-blue-400"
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
                      className="w-full appearance-none bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-blue-500/40"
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
                  className="w-full bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-blue-500/40 placeholder-gray-600"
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
                      className="w-full appearance-none bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-blue-500/40"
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
                      className="w-full appearance-none bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-blue-500/40 disabled:opacity-40"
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
                  {channelType === "MEETING"
                    ? "Meeting Minutes (MoM)"
                    : "Notes / Summary"}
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
                  className="w-full bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-blue-500/40 placeholder-gray-600 resize-none"
                />
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5 flex items-center gap-1.5">
                    <CalendarIcon size={11} />
                    Communication Date
                  </label>
                  <input
                    type="datetime-local"
                    value={commDate}
                    onChange={e => setCommDate(e.target.value)}
                    className="w-full bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-blue-500/40"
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
                    className="w-full bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-blue-500/40"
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
                        onChange={e => {
                          setLinkedEntityType(e.target.value);
                          setLinkedEntityId("");
                          setLinkedEntityLabel("");
                        }}
                        className="w-full appearance-none bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-blue-500/40"
                      >
                        <option value="">Entity type…</option>
                        <option value="PROJECT">Project</option>
                        <option value="PROPOSAL">Proposal</option>
                        <option value="SUPPORT_TICKET">Support Ticket</option>
                        <option value="OPPORTUNITY">Opportunity</option>
                      </select>
                      <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                    </div>
                  </div>
                  {linkedEntityType === "PROJECT" ? (
                    <div className="col-span-2 relative">
                      <select
                        value={linkedEntityId}
                        onChange={e => {
                          const pid = e.target.value;
                          setLinkedEntityId(pid);
                          const p = projects.find(proj => proj.id === pid);
                          setLinkedEntityLabel(p ? `${p.projectNumber} - ${p.projectName}` : "");
                        }}
                        className="w-full appearance-none bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-blue-500/40"
                      >
                        <option value="">Select project…</option>
                        {projects.map(p => (
                          <option key={p.id} value={p.id}>
                            [{p.projectNumber}] {p.projectName}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                    </div>
                  ) : (
                    <>
                      <div>
                        <input
                          type="text"
                          value={linkedEntityId}
                          onChange={e => setLinkedEntityId(e.target.value)}
                          placeholder="Entity UUID…"
                          className="w-full bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-blue-500/40 placeholder-gray-600"
                        />
                      </div>
                      <div>
                        <input
                          type="text"
                          value={linkedEntityLabel}
                          onChange={e => setLinkedEntityLabel(e.target.value)}
                          placeholder="Display label…"
                          className="w-full bg-[#0f1117] border border-white/8 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-blue-500/40 placeholder-gray-600"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>

              {error && (
                <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}
            </div>
          )}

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
              className={`px-5 py-2 rounded-xl text-xs font-semibold text-white transition flex items-center gap-2 ${
                isScheduled ? "bg-amber-600 hover:bg-amber-500" : "bg-blue-600 hover:bg-blue-500"
              } disabled:opacity-50`}
            >
              {saving ? (
                <>
                  <RefreshCw size={12} className="animate-spin" /> Saving…
                </>
              ) : isScheduled ? (
                channelType === "NOTE" ? "Set Reminder" : "Schedule Meeting"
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
              <span className="inline-flex items-center gap-1.5 text-[10px] font-medium px-2.5 py-1 rounded-lg bg-blue-500/5 border border-blue-500/15 text-blue-400">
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

  // View state: List or Calendar
  const [viewMode, setViewMode]         = useState<"list" | "calendar">("list");
  const [selectedEvent, setSelectedEvent] = useState<CommunicationEntry | null>(null);
  const [calendarDate, setCalendarDate]   = useState<Date>(new Date());
  const [calendarView, setCalendarView]   = useState<any>("month");

  // Filters
  const [filterChannel, setFilterChannel] = useState("");
  const [filterOrgId, setFilterOrgId]     = useState("");
  const [filterStatus, setFilterStatus]   = useState("");
  const [upcomingOnly, setUpcomingOnly]   = useState(false);

  // Modal
  const [modalOpen, setModalOpen]           = useState(false);
  const [modalChannel, setModalChannel]     = useState<ChannelType | undefined>();
  const [modalStatus, setModalStatus]       = useState<CommStatus | undefined>();

  const openModal = (channel?: ChannelType, status?: CommStatus) => {
    setModalChannel(channel);
    setModalStatus(status);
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

  // Filter entries in memory for list and calendar views
  const filteredEntries = useMemo(() => {
    const now = new Date();
    return entries.filter((e) => {
      if (filterChannel && e.channelType !== filterChannel) return false;
      if (filterOrgId && e.organizationId !== filterOrgId) return false;
      if (filterStatus && e.status !== filterStatus) return false;
      if (upcomingOnly) {
        const commD = e.communicationDate ? new Date(e.communicationDate) : null;
        const followD = e.nextFollowUpDate ? new Date(e.nextFollowUpDate) : null;
        const isUpcomingComm = e.status === "SCHEDULED" || (commD && commD >= now);
        const isUpcomingFollow = followD && followD >= now;
        if (!isUpcomingComm && !isUpcomingFollow) return false;
      }
      return true;
    });
  }, [entries, filterChannel, filterOrgId, filterStatus, upcomingOnly]);

  // Convert entries for react-big-calendar
  const calendarEvents: CommCalendarEvent[] = useMemo(() => {
    const list: CommCalendarEvent[] = [];
    filteredEntries.forEach((e) => {
      if (e.communicationDate) {
        const startDate = new Date(e.communicationDate);
        const endDate = new Date(startDate.getTime() + 30 * 60 * 1000);
        const channelLabel = CHANNEL_CONFIG[e.channelType]?.label ?? e.channelType;
        const orgStr = e.organizationName ? ` (${e.organizationName})` : "";
        list.push({
          id: `comm-${e.id}`,
          title: `${channelLabel}: ${e.subject}${orgStr}`,
          start: startDate,
          end: endDate,
          channelType: e.channelType,
          entry: e,
          isFollowUp: false,
        });
      }
      if (e.nextFollowUpDate) {
        const fuStart = new Date(e.nextFollowUpDate);
        const fuEnd = new Date(fuStart.getTime() + 30 * 60 * 1000);
        list.push({
          id: `fu-${e.id}`,
          title: `🔔 Follow-up: ${e.subject}${e.organizationName ? ` (${e.organizationName})` : ""}`,
          start: fuStart,
          end: fuEnd,
          channelType: e.channelType,
          entry: e,
          isFollowUp: true,
        });
      }
    });
    return list;
  }, [filteredEntries]);

  const eventStyleGetter = (evt: CommCalendarEvent) => {
    let bg = "#3b82f6";
    let border = "#60a5fa";

    if (evt.isFollowUp) {
      bg = "#e11d48";
      border = "#fda4af";
    } else {
      switch (evt.channelType) {
        case "CALL":
          bg = "#2563eb";
          border = "#60a5fa";
          break;
        case "EMAIL":
          bg = "#0284c7";
          border = "#38bdf8";
          break;
        case "MEETING":
          bg = "#d97706";
          border = "#fbbf24";
          break;
        case "NOTE":
          bg = "#9333ea";
          border = "#c084fc";
          break;
        case "WHATSAPP":
          bg = "#16a34a";
          border = "#4ade80";
          break;
      }
    }

    return {
      style: {
        backgroundColor: bg,
        borderColor: border,
        borderRadius: "8px",
        color: "#ffffff",
        border: `1px solid ${border}`,
        fontSize: "12px",
        fontWeight: 500,
        padding: "2px 6px",
      },
    };
  };

  // Suppress unused import warning
  void userEmail;

  return (
    <DashboardLayout pageTitle="Client Communications">
      <div className="max-w-5xl mx-auto space-y-6">

        {/* ── Page Header ── */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-white">Client Communication Log</h1>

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
            Quick Actions:
          </span>
          <QuickActionBtn channel="MEETING"  label="Schedule Meeting"      onClick={() => openModal("MEETING", "SCHEDULED")} />
          <QuickActionBtn channel="NOTE"     label="Set Reminder"          onClick={() => openModal("NOTE", "SCHEDULED")} />
          <div className="w-px h-6 bg-white/10 mx-1 hidden sm:block" />
          <QuickActionBtn channel="CALL"     label="Log Call"              onClick={() => openModal("CALL")} />
          <QuickActionBtn channel="EMAIL"    label="Log Email"             onClick={() => openModal("EMAIL")} />
          <QuickActionBtn channel="MEETING"  label="Record MoM"            onClick={() => openModal("MEETING")} />
          <QuickActionBtn channel="WHATSAPP" label="Log WhatsApp"          onClick={() => openModal("WHATSAPP")} />
          <QuickActionBtn channel="NOTE"     label="Add Note"              onClick={() => openModal("NOTE")} />
          <div className="flex-1" />
          <button
            onClick={() => openModal()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-white text-xs font-semibold transition"
          >
            <Plus size={13} /> New Log
          </button>
        </div>

        {/* ── Filters & View Switcher ── */}
        <div className="flex flex-wrap items-center gap-3 px-1">
          {/* View Mode Toggle: List / Calendar */}
          <div className="flex items-center bg-[#13161e] border border-white/8 rounded-xl p-1 mr-2">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                viewMode === "list"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <LayoutList size={13} /> List
            </button>
            <button
              type="button"
              onClick={() => setViewMode("calendar")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                viewMode === "calendar"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <CalendarIcon size={13} /> Calendar
            </button>
          </div>

          <Filter size={13} className="text-gray-500" />
          <div className="relative">
            <select
              value={filterChannel}
              onChange={e => setFilterChannel(e.target.value)}
              className="appearance-none bg-[#13161e] border border-white/8 rounded-xl text-xs text-white pl-3 pr-8 py-2 focus:outline-none focus:border-blue-500/40"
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
              className="appearance-none bg-[#13161e] border border-white/8 rounded-xl text-xs text-white pl-3 pr-8 py-2 focus:outline-none focus:border-blue-500/40"
            >
              <option value="">All Organisations</option>
              {organisations.map(o => (
                <option key={o.id} value={o.id}>{o.organizationName}</option>
              ))}
            </select>
            <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
          </div>

          {/* Status Filter */}
          <div className="relative">
            <select
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              className="appearance-none bg-[#13161e] border border-white/8 rounded-xl text-xs text-white pl-3 pr-8 py-2 focus:outline-none focus:border-blue-500/40"
            >
              <option value="">All Statuses</option>
              <option value="COMPLETED">Completed</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
            <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
          </div>

          {/* Upcoming Sessions Filter Toggle */}
          <button
            type="button"
            onClick={() => setUpcomingOnly(prev => !prev)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
              upcomingOnly
                ? "bg-amber-600 text-white border-amber-600 shadow-xs"
                : "bg-[#13161e] border-white/8 text-gray-400 hover:text-white"
            }`}
          >
            <AlarmClock size={13} className={upcomingOnly ? "text-white" : "text-gray-500"} />
            Upcoming Sessions
          </button>

          {(filterChannel || filterOrgId || filterStatus || upcomingOnly) && (
            <button
              onClick={() => { setFilterChannel(""); setFilterOrgId(""); setFilterStatus(""); setUpcomingOnly(false); }}
              className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-white transition"
            >
              <X size={12} /> Clear
            </button>
          )}
          <span className="ml-auto text-xs text-gray-600">
            {filteredEntries.length} record{filteredEntries.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* ── Content View (List vs Calendar) ── */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-center">
            <RefreshCw size={24} className="animate-spin text-blue-500/50" />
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
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-white text-xs font-semibold transition"
            >
              <Plus size={13} /> Log First Communication
            </button>
          </div>
        ) : viewMode === "calendar" ? (
          <div className="comm-calendar-wrapper bg-[#13161e] border border-white/5 rounded-2xl p-5 min-h-[650px]">
            {/* Quick Date Jump Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-white/5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-gray-400 flex items-center gap-1.5 mr-1">
                  <CalendarIcon size={14} className="text-blue-400" /> Jump to:
                </span>

                {/* Month Dropdown */}
                <div className="relative">
                  <select
                    value={calendarDate.getMonth()}
                    onChange={(e) => {
                      const d = new Date(calendarDate);
                      d.setMonth(parseInt(e.target.value));
                      setCalendarDate(d);
                    }}
                    className="appearance-none bg-[#0f1117] border border-white/10 rounded-xl text-xs text-white pl-3 pr-7 py-1.5 focus:outline-none focus:border-blue-500/40"
                  >
                    {[
                      "January", "February", "March", "April", "May", "June",
                      "July", "August", "September", "October", "November", "December"
                    ].map((m, idx) => (
                      <option key={m} value={idx}>{m}</option>
                    ))}
                  </select>
                  <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                </div>

                {/* Year Dropdown */}
                <div className="relative">
                  <select
                    value={calendarDate.getFullYear()}
                    onChange={(e) => {
                      const d = new Date(calendarDate);
                      d.setFullYear(parseInt(e.target.value));
                      setCalendarDate(d);
                    }}
                    className="appearance-none bg-[#0f1117] border border-white/10 rounded-xl text-xs text-white pl-3 pr-7 py-1.5 focus:outline-none focus:border-blue-500/40"
                  >
                    {Array.from({ length: 15 }, (_, i) => 2020 + i).map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                  <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                </div>

                {/* Direct Date Picker */}
                <input
                  type="date"
                  value={format(calendarDate, "yyyy-MM-dd")}
                  onChange={(e) => {
                    if (e.target.value) {
                      const [yr, mo, dt] = e.target.value.split("-").map(Number);
                      const d = new Date(calendarDate);
                      d.setFullYear(yr, mo - 1, dt);
                      setCalendarDate(d);
                    }
                  }}
                  className="bg-[#0f1117] border border-white/10 rounded-xl text-xs text-white px-3 py-1.5 focus:outline-none focus:border-blue-500/40"
                />
              </div>

              <button
                type="button"
                onClick={() => setCalendarDate(new Date())}
                className="text-xs text-blue-400 hover:text-blue-300 font-semibold px-3 py-1.5 rounded-xl bg-blue-500/10 border border-blue-500/20 transition"
              >
                Go to Today
              </button>
            </div>

            <style>{`
              .rbc-calendar { color: #e5e7eb; font-family: inherit; }
              .rbc-header { border-bottom: 1px solid rgba(255, 255, 255, 0.1) !important; padding: 10px 4px !important; font-weight: 600; font-size: 0.8rem; color: #9ca3af; text-transform: uppercase; }
              .rbc-month-view, .rbc-time-view, .rbc-agenda-view { border: 1px solid rgba(255, 255, 255, 0.08) !important; border-radius: 1rem; background-color: #13161e; overflow: hidden; }
              .rbc-day-bg + .rbc-day-bg, .rbc-month-row + .rbc-month-row { border-left: 1px solid rgba(255, 255, 255, 0.05) !important; border-top: 1px solid rgba(255, 255, 255, 0.05) !important; }
              .rbc-off-range-bg { background-color: rgba(0, 0, 0, 0.3) !important; }
              .rbc-date-cell { padding: 4px 8px !important; font-size: 0.8rem; color: #9ca3af; }
              .rbc-date-cell.rbc-now { color: #60a5fa !important; font-weight: bold; }
              .rbc-toolbar { margin-bottom: 16px !important; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
              .rbc-toolbar button { color: #d1d5db !important; border: 1px solid rgba(255, 255, 255, 0.12) !important; background-color: #1a1d26 !important; border-radius: 0.5rem !important; padding: 6px 14px !important; font-size: 0.75rem !important; font-weight: 600 !important; }
              .rbc-toolbar button:hover { background-color: rgba(255, 255, 255, 0.1) !important; color: #ffffff !important; }
              .rbc-toolbar button.rbc-active { background-color: #2563eb !important; color: #ffffff !important; border-color: #3b82f6 !important; }
              .rbc-toolbar-label { font-size: 1rem !important; font-weight: 700 !important; color: #ffffff !important; }
              .rbc-event { cursor: pointer; }
              .rbc-today { background-color: rgba(59, 130, 246, 0.08) !important; }
              .rbc-agenda-view table.rbc-agenda-table { border: none !important; }
              .rbc-agenda-view table.rbc-agenda-table tbody > tr > td { padding: 10px !important; border-top: 1px solid rgba(255, 255, 255, 0.08) !important; color: #e5e7eb; }
              .rbc-agenda-view table.rbc-agenda-table thead > tr > th { padding: 10px !important; border-bottom: 1px solid rgba(255, 255, 255, 0.1) !important; color: #9ca3af; text-transform: uppercase; font-size: 0.75rem; }

              /* Light Theme Adaptive Overrides */
              html.light .comm-calendar-wrapper { background-color: #ffffff !important; border-color: #e2e8f0 !important; }
              html.light .rbc-calendar { color: #1e293b !important; }
              html.light .rbc-month-view, html.light .rbc-time-view, html.light .rbc-agenda-view { background-color: #ffffff !important; border-color: #e2e8f0 !important; }
              html.light .rbc-header { border-bottom-color: #cbd5e1 !important; color: #475569 !important; }
              html.light .rbc-day-bg + .rbc-day-bg, html.light .rbc-month-row + .rbc-month-row { border-left-color: #e2e8f0 !important; border-top-color: #e2e8f0 !important; }
              html.light .rbc-off-range-bg { background-color: #f8fafc !important; }
              html.light .rbc-date-cell { color: #64748b !important; }
              html.light .rbc-date-cell.rbc-now { color: #2563eb !important; }
              html.light .rbc-toolbar-label { color: #0f172a !important; }
              html.light .rbc-toolbar button { color: #334155 !important; background-color: #f1f5f9 !important; border-color: #cbd5e1 !important; }
              html.light .rbc-toolbar button:hover { background-color: #e2e8f0 !important; color: #0f172a !important; }
              html.light .rbc-toolbar button.rbc-active { background-color: #2563eb !important; color: #ffffff !important; border-color: #2563eb !important; }
              html.light .rbc-today { background-color: #eff6ff !important; }
              html.light .rbc-agenda-view table.rbc-agenda-table tbody > tr > td { border-top-color: #e2e8f0 !important; color: #1e293b !important; }
              html.light .rbc-agenda-view table.rbc-agenda-table thead > tr > th { border-bottom-color: #cbd5e1 !important; color: #475569 !important; }
            `}</style>
            <BigCalendar
              localizer={localizer}
              events={calendarEvents}
              startAccessor="start"
              endAccessor="end"
              style={{ height: 620 }}
              eventPropGetter={eventStyleGetter}
              onSelectEvent={(evt) => setSelectedEvent(evt.entry)}
              views={["month", "week", "day", "agenda"]}
              date={calendarDate}
              onNavigate={(newDate) => setCalendarDate(newDate)}
              view={calendarView}
              onView={(newView) => setCalendarView(newView)}
            />
          </div>
        ) : (
          <div className="pt-2">
            {filteredEntries.map((entry) => (
              <TimelineCard key={entry.id} entry={entry} />
            ))}
          </div>
        )}
      </div>

      {/* ── Log Modal ── */}
      <LogCommunicationModal
        open={modalOpen}
        initialChannel={modalChannel}
        initialStatus={modalStatus}
        organisations={organisations}
        onClose={() => setModalOpen(false)}
        onSaved={() => void fetchLogs()}
      />

      {/* ── Event Detail Modal (Calendar Click) ── */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-[#13161e] border border-white/10 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl relative">
            <button
              onClick={() => setSelectedEvent(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/5 transition"
            >
              <X size={16} />
            </button>

            <div className="flex items-center gap-3">
              <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1.5 ${CHANNEL_CONFIG[selectedEvent.channelType].bg} ${CHANNEL_CONFIG[selectedEvent.channelType].color} ${CHANNEL_CONFIG[selectedEvent.channelType].border}`}>
                {CHANNEL_CONFIG[selectedEvent.channelType].icon}
                {CHANNEL_CONFIG[selectedEvent.channelType].label}
              </span>
              <span className="text-xs text-gray-400 font-mono">
                {selectedEvent.direction}
              </span>
              <span className={`text-xs font-semibold flex items-center gap-1 ${STATUS_CONFIG[selectedEvent.status].color}`}>
                {STATUS_CONFIG[selectedEvent.status].icon}
                {STATUS_CONFIG[selectedEvent.status].label}
              </span>
            </div>

            <div>
              <h3 className="text-base font-bold text-white">{selectedEvent.subject}</h3>
              {selectedEvent.organizationName && (
                <p className="text-xs text-blue-400 mt-1">
                  {selectedEvent.organizationName} {selectedEvent.contactName ? `• ${selectedEvent.contactName}` : ""}
                </p>
              )}
            </div>

            <div className="bg-white/3 border border-white/5 rounded-xl p-3 text-xs text-gray-300 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">
              {selectedEvent.content || "No details or notes recorded."}
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs text-gray-400 pt-1 border-t border-white/5">
              <div>
                <span className="text-gray-500 block text-[10px] uppercase font-semibold">Comm Date</span>
                {formatDate(selectedEvent.communicationDate)}
              </div>
              {selectedEvent.nextFollowUpDate && (
                <div>
                  <span className="text-amber-400 block text-[10px] uppercase font-semibold">Next Follow-up</span>
                  {formatDate(selectedEvent.nextFollowUpDate)}
                </div>
              )}
              {selectedEvent.loggedByName && (
                <div>
                  <span className="text-gray-500 block text-[10px] uppercase font-semibold">Logged By</span>
                  {selectedEvent.loggedByName}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default ClientCommunicationsPage;
