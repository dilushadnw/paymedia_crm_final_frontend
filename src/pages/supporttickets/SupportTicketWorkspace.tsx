import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Download,
  Paperclip,
  Send,
  ShieldAlert,
  UserRoundCog,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import Toast from "../../components/Toast";
import {
  addTicketReply,
  assignTicketEngineer,
  getSupportEngineers,
  getSupportTicket,
  resolveTicket,
  updateTicketInternalNotes,
  updateTicketPriority,
  updateTicketStatus,
  uploadTicketAttachment,
  type SupportEngineer,
  type SupportTicket,
  type TicketPriority,
  type TicketStatus,
} from "../../services/supportTicketService";

const priorityStyle: Record<TicketPriority, string> = {
  LOW: "bg-slate-500/10 text-slate-300 border-slate-500/20",
  MEDIUM: "bg-teal-500/10 text-teal-300 border-teal-500/20",
  HIGH: "bg-amber-500/10 text-amber-300 border-amber-500/20",
  CRITICAL: "bg-rose-500/10 text-rose-300 border-rose-500/20",
};

const formatDateTime = (value?: string) => {
  if (!value) return "-";
  return new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const SupportTicketWorkspace: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<SupportTicket | null>(null);
  const [engineers, setEngineers] = useState<SupportEngineer[]>([]);
  const [reply, setReply] = useState("");
  const [internalNote, setInternalNote] = useState(false);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  const fetchTicket = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [ticketData, engineerData] = await Promise.all([getSupportTicket(id), getSupportEngineers()]);
      setTicket(ticketData);
      setNotes(ticketData.internalNotes || "");
      setEngineers(engineerData);
    } catch {
      setToast({ message: "Failed to load ticket workspace.", type: "error" });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchTicket();
  }, [fetchTicket]);

  const mutate = async (action: () => Promise<SupportTicket>, success: string) => {
    setSaving(true);
    try {
      const updated = await action();
      setTicket(updated);
      setNotes(updated.internalNotes || "");
      setToast({ message: success, type: "success" });
    } catch {
      setToast({ message: "Could not update ticket.", type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const sendReply = () => {
    if (!id || !reply.trim()) return;
    mutate(() => addTicketReply(id, reply.trim(), internalNote), internalNote ? "Internal note added." : "Reply sent.");
    setReply("");
  };

  const uploadFile = async (file: File) => {
    if (!id) return;
    try {
      await uploadTicketAttachment(id, file);
      setToast({ message: "Attachment uploaded.", type: "success" });
      fetchTicket();
    } catch {
      setToast({ message: "Attachment upload failed.", type: "error" });
    }
  };

  const closed = ticket?.status === "CLOSED";

  return (
    <DashboardLayout pageTitle="Ticket Resolution Workspace">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      {loading ? (
        <div className="flex h-full items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
        </div>
      ) : !ticket ? (
        <div className="rounded-2xl border border-white/5 bg-[#15171e] p-8 text-center text-gray-400">Ticket not found.</div>
      ) : (
        <div className="mx-auto grid max-w-7xl gap-5 xl:grid-cols-[360px_1fr]">
          <aside className="space-y-4">
            <button
              onClick={() => navigate("/support-tickets")}
              className="inline-flex items-center gap-2 text-sm font-semibold text-gray-400 transition hover:text-white"
            >
              <ArrowLeft size={16} />
              Back to queue
            </button>

            <section className="rounded-2xl border border-white/5 bg-[#15171e] p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-gray-500">Ticket Reference</p>
                  <h1 className="mt-1 text-2xl font-bold text-white">{ticket.ticketReference}</h1>
                </div>
                <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${priorityStyle[ticket.priority]}`}>
                  {ticket.priority}
                </span>
              </div>

              {ticket.slaBreached && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-sm font-semibold text-rose-300">
                  <ShieldAlert size={16} />
                  SLA breached
                </div>
              )}

              <div className="mt-5 rounded-xl border border-white/5 bg-[#0f1117] p-4">
                <div className="flex gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-500/10 text-teal-300">
                    <Building2 size={20} />
                  </div>
                  <div>
                    <p className="font-bold text-white">{ticket.organizationName}</p>
                    <p className="mt-0.5 text-xs text-gray-500">{ticket.organizationEmail || "No email recorded"}</p>
                  </div>
                </div>
              </div>

              <dl className="mt-5 grid gap-3 text-sm">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-widest text-gray-500">Subject</dt>
                  <dd className="mt-1 text-gray-200">{ticket.subject}</dd>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-widest text-gray-500">Opened</dt>
                    <dd className="mt-1 text-gray-300">{formatDateTime(ticket.createdAt)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-widest text-gray-500">Resolution SLA</dt>
                    <dd className="mt-1 text-gray-300">{formatDateTime(ticket.resolutionDueAt)}</dd>
                  </div>
                </div>
              </dl>
            </section>

            <section className="rounded-2xl border border-white/5 bg-[#15171e] p-5">
              <h2 className="text-sm font-bold text-white">Issue Description</h2>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-300">{ticket.description}</p>
            </section>

            <section className="rounded-2xl border border-white/5 bg-[#15171e] p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-white">Attachments</h2>
                {!closed && (
                  <label className="cursor-pointer rounded-lg border border-white/10 p-2 text-gray-300 transition hover:bg-white/5 hover:text-white">
                    <Paperclip size={15} />
                    <input type="file" className="hidden" onChange={(event) => event.target.files?.[0] && uploadFile(event.target.files[0])} />
                  </label>
                )}
              </div>
              <div className="mt-3 space-y-2">
                {ticket.attachments.length === 0 ? (
                  <p className="text-sm text-gray-500">No attachments uploaded.</p>
                ) : (
                  ticket.attachments.map((attachment) => (
                    <a
                      key={attachment.id}
                      href={`${import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080"}/api/support-tickets/attachments/${attachment.id}`}
                      className="flex items-center justify-between rounded-xl border border-white/5 bg-[#0f1117] px-3 py-2 text-sm text-gray-300 transition hover:bg-white/5"
                    >
                      <span className="truncate">{attachment.originalFileName}</span>
                      <Download size={14} />
                    </a>
                  ))
                )}
              </div>
            </section>
          </aside>

          <section className="flex min-h-[720px] flex-col overflow-hidden rounded-2xl border border-white/5 bg-[#15171e]">
            <div className="grid gap-3 border-b border-white/5 p-4 lg:grid-cols-4">
              <label className="block">
                <span className="text-xs font-semibold text-gray-500">Assigned Engineer</span>
                <select
                  value={ticket.assignedEngineerId || ""}
                  onChange={(event) => id && mutate(() => assignTicketEngineer(id, event.target.value), "Engineer assigned.")}
                  className="mt-1 w-full rounded-xl border border-white/5 bg-[#0f1117] px-3 py-2.5 text-sm text-white outline-none focus:border-teal-500"
                >
                  <option value="">Unassigned</option>
                  {engineers.map((engineer) => (
                    <option key={engineer.id} value={engineer.id}>{engineer.fullName}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-gray-500">Priority</span>
                <select
                  value={ticket.priority}
                  onChange={(event) => id && mutate(() => updateTicketPriority(id, event.target.value as TicketPriority), "Priority updated.")}
                  className="mt-1 w-full rounded-xl border border-white/5 bg-[#0f1117] px-3 py-2.5 text-sm text-white outline-none focus:border-teal-500"
                >
                  <option value="CRITICAL">Critical</option>
                  <option value="HIGH">High</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="LOW">Low</option>
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-gray-500">Status</span>
                <select
                  value={ticket.status}
                  onChange={(event) => id && mutate(() => updateTicketStatus(id, event.target.value as TicketStatus), "Status updated.")}
                  className="mt-1 w-full rounded-xl border border-white/5 bg-[#0f1117] px-3 py-2.5 text-sm text-white outline-none focus:border-teal-500"
                >
                  <option value="OPEN">Open</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="WAITING_CLIENT">Waiting Client</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="CLOSED">Closed</option>
                </select>
              </label>
              <button
                disabled={saving || ticket.status === "RESOLVED"}
                onClick={() => id && mutate(() => resolveTicket(id), "Ticket marked as resolved.")}
                className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 lg:mt-6"
              >
                <CheckCircle2 size={16} />
                Mark Resolved
              </button>
            </div>

            <div className="flex-1 overflow-y-auto bg-[#0f1117] p-5">
              <div className="mx-auto max-w-3xl space-y-4">
                <div className="mx-auto w-fit rounded-full border border-white/10 px-3 py-1 text-xs text-gray-400">
                  Ticket opened at {formatDateTime(ticket.createdAt)}
                </div>
                {ticket.messages.length === 0 ? (
                  <div className="rounded-2xl border border-white/5 bg-[#15171e] p-8 text-center text-sm text-gray-500">
                    No conversation yet. Send the first support reply to move the ticket into progress.
                  </div>
                ) : (
                  ticket.messages.map((message) => (
                    <div key={message.id} className={`flex ${message.internalNote ? "justify-center" : "justify-start"}`}>
                      <div className={`max-w-[82%] rounded-2xl border px-4 py-3 ${
                        message.internalNote
                          ? "border-amber-500/20 bg-amber-500/10 text-amber-100"
                          : "border-teal-500/20 bg-teal-500/10 text-gray-100"
                      }`}>
                        <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-gray-400">
                          <UserRoundCog size={14} />
                          <span>{message.senderName || "Support"}</span>
                          <span>{formatDateTime(message.createdAt)}</span>
                          {message.internalNote && <span className="text-amber-300">Internal</span>}
                        </div>
                        <p className="whitespace-pre-wrap text-sm leading-6">{message.message}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="border-t border-white/5 bg-[#15171e] p-4">
              <div className="mb-3 grid gap-3 lg:grid-cols-[1fr_300px]">
                <textarea
                  value={reply}
                  onChange={(event) => setReply(event.target.value)}
                  disabled={closed}
                  rows={4}
                  placeholder={closed ? "Closed tickets cannot receive replies unless reopened." : "Type your message here..."}
                  className="w-full resize-none rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-teal-500 disabled:opacity-50"
                />
                <textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  onBlur={() => id && notes !== (ticket.internalNotes || "") && mutate(() => updateTicketInternalNotes(id, notes), "Internal notes saved.")}
                  rows={4}
                  placeholder="Internal notes..."
                  className="w-full resize-none rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-teal-500"
                />
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <label className="inline-flex items-center gap-2 text-sm text-gray-400">
                  <input
                    type="checkbox"
                    checked={internalNote}
                    onChange={(event) => setInternalNote(event.target.checked)}
                    className="h-4 w-4 accent-teal-600"
                  />
                  Add as internal note
                </label>
                <button
                  onClick={sendReply}
                  disabled={saving || closed || !reply.trim()}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0d9488] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#0f766e] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Send Response
                  <Send size={15} />
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </DashboardLayout>
  );
};

export default SupportTicketWorkspace;
