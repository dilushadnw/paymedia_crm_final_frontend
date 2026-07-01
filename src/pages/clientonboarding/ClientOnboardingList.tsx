import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClipboardList, Plus, Search, SlidersHorizontal } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import PermissionGate from "../../components/PermissionGate";
import { MODULE_CREATE } from "../../config/routePermissions";
import { getClientOnboardings, type ClientOnboardingSummaryResponse, type OnboardingStatus } from "../../services/clientOnboardingService";

const STATUS_CONFIG: Record<OnboardingStatus, { label: string; className: string }> = {
  PENDING: { label: "Pending", className: "bg-slate-500/10 text-slate-300 border-slate-500/20" },
  IN_PROGRESS: { label: "In Progress", className: "bg-blue-500/10 text-blue-300 border-blue-500/20" },
  WAITING_FOR_CLIENT: { label: "Waiting for Client", className: "bg-amber-500/10 text-amber-300 border-amber-500/20" },
  READY_FOR_PROJECT: { label: "Ready for Project", className: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20" },
  COMPLETED: { label: "Completed", className: "bg-violet-500/10 text-violet-300 border-violet-500/20" },
  CANCELLED: { label: "Cancelled", className: "bg-rose-500/10 text-rose-300 border-rose-500/20" },
};


const formatDate = (value?: string) => {
  if (!value) return "-";
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
};

const ClientOnboardingList: React.FC = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<ClientOnboardingSummaryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const PAGE_SIZE = 10;

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getClientOnboardings(page, PAGE_SIZE, search || undefined, statusFilter || undefined);
      setItems(data.content);
      setTotalPages(data.totalPages);
      setTotalElements(data.totalElements);
    } catch {
      setError("Failed to load client onboarding records.");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  useEffect(() => {
    setPage(0);
  }, [search, statusFilter]);

  return (
    <DashboardLayout pageTitle="Client Onboarding Management">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Client Onboarding</h1>
            <p className="text-sm text-gray-400 mt-1">Track the handoff from sales to delivery and implementation.</p>
          </div>
          <PermissionGate anyOf={MODULE_CREATE.clientOnboarding}>
          <button onClick={() => navigate("/client-onboardings/new")} className="inline-flex items-center gap-2 rounded-xl bg-[#0d9488] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0f766e] transition">
            <Plus size={16} /> New Onboarding
          </button>
          </PermissionGate>
        </div>

        <div className="flex flex-col lg:flex-row gap-3 rounded-2xl border border-white/5 bg-[#15171e] p-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search onboarding number or notes" className="w-full rounded-xl bg-[#0f1117] border border-white/5 py-3 pl-11 pr-4 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#0d9488]" />
          </div>
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={15} className="text-gray-500 shrink-0" />
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-xl bg-[#0f1117] border border-white/5 px-4 py-3 text-sm text-white focus:outline-none focus:border-[#0d9488]">
              <option value="">All Statuses</option>
              {(Object.keys(STATUS_CONFIG) as OnboardingStatus[]).map((s) => <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>)}
            </select>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-white/5 bg-[#15171e]">
          <div className="grid grid-cols-[1.6fr_1.2fr_1fr_0.9fr_0.9fr_0.7fr] gap-4 border-b border-white/5 px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-gray-500">
            <span>Onboarding</span>
            <span>Customer</span>
            <span>Manager</span>
            <span>Start</span>
            <span>Expected</span>
            <span>Status</span>
          </div>

          {loading ? (
            <div className="flex justify-center py-20"><div className="h-8 w-8 animate-spin rounded-full border-2 border-[#0d9488] border-t-transparent" /></div>
          ) : error ? (
            <div className="py-16 text-center text-sm text-rose-400">{error}</div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center py-20 text-center">
              <ClipboardList size={44} className="text-gray-600 mb-3" />
              <p className="font-semibold text-white">No onboarding records found</p>
              <p className="text-sm text-gray-500 mt-1">Create a new onboarding to begin the delivery handoff.</p>
            </div>
          ) : (
            items.map((item) => {
              const statusCfg = STATUS_CONFIG[item.status] ?? STATUS_CONFIG.PENDING;
              return (
                <button key={item.id} onClick={() => navigate(`/client-onboardings/${item.id}`)} className="grid w-full grid-cols-[1.6fr_1.2fr_1fr_0.9fr_0.9fr_0.7fr] gap-4 border-b border-white/5 px-6 py-5 text-left hover:bg-white/[0.03] transition last:border-b-0">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold text-white">{item.onboardingNumber}</span>
                    <span className="block truncate text-xs text-gray-400">{item.purchaseOrderNumber || "—"}</span>
                  </span>
                  <span className="self-center truncate text-sm font-semibold text-[#2dd4bf]">{item.organizationName || "—"}</span>
                  <span className="self-center text-sm text-gray-300">{item.assignedManagerName || "Unassigned"}</span>
                  <span className="self-center text-xs text-gray-400">{formatDate(item.startDate)}</span>
                  <span className="self-center text-xs text-gray-400">{formatDate(item.expectedCompletionDate)}</span>
                  <span className="self-center">
                    <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${statusCfg.className}`}>{statusCfg.label}</span>
                  </span>
                </button>
              );
            })
          )}

          <div className="flex items-center justify-between px-6 py-4 text-xs text-gray-500">
            <span>{items.length > 0 ? `Showing ${page * PAGE_SIZE + 1}–${Math.min((page + 1) * PAGE_SIZE, totalElements)} of ${totalElements}` : "No records"}</span>
            <div className="flex items-center gap-2">
              <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} className="rounded-lg border border-white/10 px-3 py-1.5 text-gray-400 transition hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:opacity-40">Previous</button>
              <span className="px-2 text-gray-400">{page + 1} / {Math.max(1, totalPages)}</span>
              <button onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1} className="rounded-lg border border-white/10 px-3 py-1.5 text-gray-400 transition hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:opacity-40">Next</button>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ClientOnboardingList;
