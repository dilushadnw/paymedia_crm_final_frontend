import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Download,
  Eye,
  Plus,
  Search,
  SlidersHorizontal,
  Ticket,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import Toast from "../../components/Toast";
import {
  assignTicketEngineer,
  getSupportEngineers,
  getSupportTickets,
  getSupportTicketStats,
  updateTicketStatus,
  type SupportEngineer,
  type SupportTicketStats,
  type SupportTicketSummary,
  type TicketPriority,
  type TicketStatus,
} from "../../services/supportTicketService";

const PAGE_SIZE = 8;

const priorityStyle: Record<TicketPriority, string> = {
  LOW: "bg-slate-500/10 text-slate-300 border-slate-500/20",
  MEDIUM: "bg-teal-500/10 text-teal-300 border-teal-500/20",
  HIGH: "bg-amber-500/10 text-amber-300 border-amber-500/20",
  CRITICAL: "bg-rose-500/10 text-rose-300 border-rose-500/20",
};

const statusStyle: Record<TicketStatus, string> = {
  OPEN: "bg-blue-500/10 text-blue-300 border-blue-500/20",
  IN_PROGRESS: "bg-amber-500/10 text-amber-300 border-amber-500/20",
  WAITING_CLIENT: "bg-violet-500/10 text-violet-300 border-violet-500/20",
  RESOLVED: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
  CLOSED: "bg-slate-500/10 text-slate-300 border-slate-500/20",
};

const statusLabel = (status: TicketStatus) => status.replace("_", " ");

const SupportTicketDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState<SupportTicketSummary[]>([]);
  const [engineers, setEngineers] = useState<SupportEngineer[]>([]);
  const [stats, setStats] = useState<SupportTicketStats>({
    openTickets: 0,
    inProgress: 0,
    resolved: 0,
    closed: 0,
    waitingClient: 0,
    slaBreached: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsData, ticketsData, engineerData] = await Promise.all([
        getSupportTicketStats(),
        getSupportTickets(page, PAGE_SIZE, search || undefined, status || undefined, priority || undefined),
        getSupportEngineers(),
      ]);
      setStats(statsData);
      setTickets(ticketsData.content);
      setTotalPages(ticketsData.totalPages);
      setTotalElements(ticketsData.totalElements);
      setEngineers(engineerData);
    } catch {
      setToast({ message: "Failed to load support tickets.", type: "error" });
    } finally {
      setLoading(false);
    }
  }, [page, priority, search, status]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    setPage(0);
  }, [search, status, priority]);

  const exportCsv = () => {
    const rows = [
      ["Ticket ID", "Organization", "Subject", "Priority", "Engineer", "Status", "SLA Breached"],
      ...tickets.map((ticket) => [
        ticket.ticketReference,
        ticket.organizationName,
        ticket.subject,
        ticket.priority,
        ticket.assignedEngineerName || "Unassigned",
        statusLabel(ticket.status),
        ticket.slaBreached ? "Yes" : "No",
      ]),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "support-ticket-queue.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const quickAssign = async (ticketId: string, engineerId: string) => {
    if (!engineerId) return;
    try {
      await assignTicketEngineer(ticketId, engineerId);
      setToast({ message: "Ticket assigned.", type: "success" });
      fetchData();
    } catch {
      setToast({ message: "Could not assign ticket.", type: "error" });
    }
  };

  const quickStatus = async (ticketId: string, nextStatus: TicketStatus) => {
    try {
      await updateTicketStatus(ticketId, nextStatus);
      setToast({ message: "Ticket status updated.", type: "success" });
      fetchData();
    } catch {
      setToast({ message: "Could not update status.", type: "error" });
    }
  };

  const summaryCards = useMemo(() => [
    { label: "Open Tickets", value: stats.openTickets, icon: Ticket, accent: "text-blue-300" },
    { label: "In Progress", value: stats.inProgress, icon: Clock3, accent: "text-amber-300" },
    { label: "Resolved", value: stats.resolved, icon: CheckCircle2, accent: "text-emerald-300" },
    { label: "SLA Breached", value: stats.slaBreached, icon: AlertTriangle, accent: "text-rose-300" },
  ], [stats]);

  return (
    <DashboardLayout pageTitle="Post-Go-Live & Tickets">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Post-Go-Live & Tickets</h1>
            <p className="mt-1 text-sm text-gray-400">Monitor support load, SLA risk, and live customer issues.</p>
          </div>
          <button
            onClick={() => navigate("/support-tickets/new")}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0d9488] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f766e]"
          >
            <Plus size={16} />
            Raise New Support Ticket
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.label} className="rounded-2xl border border-white/5 bg-[#15171e] p-5">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-gray-500">{card.label}</p>
                  <Icon size={19} className={card.accent} />
                </div>
                <p className={`mt-3 text-3xl font-bold ${card.accent}`}>{card.value}</p>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl border border-white/5 bg-[#15171e]">
          <div className="flex flex-col gap-3 border-b border-white/5 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">Live Ticket Queue</h2>
              <p className="text-xs text-gray-500">Critical and high priority tickets are highlighted for faster triage.</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search tickets..."
                  className="w-full rounded-xl border border-white/5 bg-[#0f1117] py-2.5 pl-9 pr-3 text-sm text-white outline-none transition focus:border-teal-500 sm:w-64"
                />
              </div>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="rounded-xl border border-white/5 bg-[#0f1117] px-3 py-2.5 text-sm text-white outline-none focus:border-teal-500"
              >
                <option value="">All Priorities</option>
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="rounded-xl border border-white/5 bg-[#0f1117] px-3 py-2.5 text-sm text-white outline-none focus:border-teal-500"
              >
                <option value="">All Statuses</option>
                <option value="OPEN">Open</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="WAITING_CLIENT">Waiting Client</option>
                <option value="RESOLVED">Resolved</option>
                <option value="CLOSED">Closed</option>
              </select>
              <button
                onClick={() => {
                  setSearch("");
                  setPriority("");
                  setStatus("");
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-sm font-semibold text-gray-300 transition hover:bg-white/5"
              >
                <SlidersHorizontal size={15} />
                Clear
              </button>
              <button
                onClick={exportCsv}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-sm font-semibold text-gray-300 transition hover:bg-white/5"
              >
                <Download size={15} />
                Export
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left">
              <thead>
                <tr className="border-b border-white/5 bg-white/[0.02] text-[10px] font-bold uppercase tracking-widest text-gray-500">
                  <th className="px-5 py-4">Ticket ID</th>
                  <th className="px-5 py-4">Organisation / Client</th>
                  <th className="px-5 py-4">Subject</th>
                  <th className="px-5 py-4">Severity</th>
                  <th className="px-5 py-4">Assigned Engineer</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Quick Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center">
                      <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
                      <p className="mt-3 text-sm text-gray-500">Loading tickets...</p>
                    </td>
                  </tr>
                ) : tickets.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center text-sm text-gray-500">No support tickets found.</td>
                  </tr>
                ) : (
                  tickets.map((ticket) => (
                    <tr
                      key={ticket.id}
                      className={`${ticket.priority === "CRITICAL" || ticket.priority === "HIGH" ? "bg-rose-500/[0.025]" : ""} hover:bg-white/[0.03]`}
                    >
                      <td className="px-5 py-4">
                        <button onClick={() => navigate(`/support-tickets/${ticket.id}`)} className="font-bold text-white hover:text-teal-300">
                          {ticket.ticketReference}
                        </button>
                        {ticket.slaBreached && <p className="mt-1 text-[11px] font-semibold text-rose-300">SLA breached</p>}
                      </td>
                      <td className="px-5 py-4 text-sm font-semibold text-teal-300">{ticket.organizationName}</td>
                      <td className="max-w-xs truncate px-5 py-4 text-sm text-gray-300">{ticket.subject}</td>
                      <td className="px-5 py-4">
                        <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${priorityStyle[ticket.priority]}`}>
                          {ticket.priority}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <select
                          value={ticket.assignedEngineerId || ""}
                          onChange={(e) => quickAssign(ticket.id, e.target.value)}
                          className="max-w-44 rounded-lg border border-white/5 bg-[#0f1117] px-3 py-2 text-xs text-white outline-none focus:border-teal-500"
                        >
                          <option value="">Unassigned</option>
                          {engineers.map((engineer) => (
                            <option key={engineer.id} value={engineer.id}>{engineer.fullName}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${statusStyle[ticket.status]}`}>
                          {statusLabel(ticket.status)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => navigate(`/support-tickets/${ticket.id}`)}
                            title="View details"
                            className="rounded-lg border border-white/10 p-2 text-gray-300 transition hover:bg-white/5 hover:text-white"
                          >
                            <Eye size={15} />
                          </button>
                          {ticket.status === "OPEN" && (
                            <button
                              onClick={() => quickStatus(ticket.id, "IN_PROGRESS")}
                              className="rounded-lg border border-amber-500/20 px-3 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/10"
                            >
                              Start
                            </button>
                          )}
                          {ticket.status !== "RESOLVED" && ticket.status !== "CLOSED" && (
                            <button
                              onClick={() => quickStatus(ticket.id, "RESOLVED")}
                              className="rounded-lg border border-emerald-500/20 px-3 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/10"
                            >
                              Resolve
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-white/5 px-5 py-4 text-xs text-gray-500 sm:flex-row sm:items-center sm:justify-between">
            <span>
              {tickets.length > 0
                ? `Showing ${page * PAGE_SIZE + 1}-${Math.min((page + 1) * PAGE_SIZE, totalElements)} of ${totalElements} tickets`
                : "No records"}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((current) => Math.max(0, current - 1))}
                disabled={page === 0}
                className="rounded-lg border border-white/10 px-3 py-1.5 text-gray-300 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <span className="px-2 text-gray-300">{page + 1} / {Math.max(1, totalPages)}</span>
              <button
                onClick={() => setPage((current) => Math.min(totalPages - 1, current + 1))}
                disabled={page >= totalPages - 1}
                className="rounded-lg border border-white/10 px-3 py-1.5 text-gray-300 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default SupportTicketDashboard;
