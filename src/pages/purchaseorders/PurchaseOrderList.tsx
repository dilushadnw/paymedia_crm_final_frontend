import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ClipboardList,
  Plus,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import PermissionGate from "../../components/PermissionGate";
import { MODULE_CREATE } from "../../config/routePermissions";
import {
  getPurchaseOrders,
  type PurchaseOrderStatus,
  type PurchaseOrderSummaryResponse,
} from "../../services/purchaseOrderService";

const STATUS_CONFIG: Record<PurchaseOrderStatus, { label: string; className: string }> = {
  DRAFT:        { label: "Draft",         className: "bg-slate-500/10 text-slate-300 border-slate-500/20" },
  RECEIVED:     { label: "Received",      className: "bg-blue-500/10 text-blue-300 border-blue-500/20" },
  UNDER_REVIEW: { label: "Under Review",  className: "bg-amber-500/10 text-amber-300 border-amber-500/20" },
  APPROVED:     { label: "Approved",      className: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20" },
  REJECTED:     { label: "Rejected",      className: "bg-rose-500/10 text-rose-300 border-rose-500/20" },
  EXPIRED:      { label: "Expired",       className: "bg-orange-500/10 text-orange-300 border-orange-500/20" },
  CONVERTED:    { label: "Converted",     className: "bg-violet-500/10 text-violet-300 border-violet-500/20" },
};

const formatDate = (value?: string) => {
  if (!value) return "-";
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    year: "numeric", month: "short", day: "numeric",
  });
};

const formatCurrency = (amount?: number, currency?: string) => {
  if (amount == null) return "-";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency ?? "USD",
    maximumFractionDigits: 0,
  }).format(amount);
};

const PurchaseOrderList: React.FC = () => {
  const navigate = useNavigate();
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderSummaryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const PAGE_SIZE = 10;

  const fetchPurchaseOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getPurchaseOrders(
        page,
        PAGE_SIZE,
        search || undefined,
        statusFilter || undefined
      );
      setPurchaseOrders(data.content);
      setTotalPages(data.totalPages);
      setTotalElements(data.totalElements);
    } catch {
      setError("Failed to load purchase orders.");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    fetchPurchaseOrders();
  }, [fetchPurchaseOrders]);

  // Reset to page 0 on filter change
  useEffect(() => {
    setPage(0);
  }, [search, statusFilter]);

  return (
    <DashboardLayout pageTitle="Purchase Order Management">
      <div className="space-y-6">

        {/* ── Header ─────────────────────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Purchase Orders</h1>
            <p className="text-sm text-gray-400 mt-1">
              Track and manage customer purchase orders across the sales pipeline.
            </p>
          </div>
          <PermissionGate anyOf={MODULE_CREATE.purchaseOrders}>
          <button
            id="btn-create-po"
            onClick={() => navigate("/purchase-orders/new")}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0d9488] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0f766e] transition"
          >
            <Plus size={16} />
            New Purchase Order
          </button>
          </PermissionGate>
        </div>

        {/* ── Filters ────────────────────────────────────────────────────────── */}
        <div className="flex flex-col lg:flex-row gap-3 rounded-2xl border border-white/5 bg-[#15171e] p-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              id="input-po-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by PO number, title, or customer..."
              className="w-full rounded-xl bg-[#0f1117] border border-white/5 py-3 pl-11 pr-4 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#0d9488]"
            />
          </div>
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={15} className="text-gray-500 shrink-0" />
            <select
              id="select-po-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl bg-[#0f1117] border border-white/5 px-4 py-3 text-sm text-white focus:outline-none focus:border-[#0d9488]"
            >
              <option value="">All Statuses</option>
              {(Object.keys(STATUS_CONFIG) as PurchaseOrderStatus[]).map((s) => (
                <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* ── Table ──────────────────────────────────────────────────────────── */}
        <div className="overflow-hidden rounded-2xl border border-white/5 bg-[#15171e]">
          {/* Column headers */}
          <div className="grid grid-cols-[1.8fr_1.3fr_1fr_0.8fr_0.8fr_0.8fr] gap-4 border-b border-white/5 px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-gray-500">
            <span>PO Number & Title</span>
            <span>Customer</span>
            <span>Amount</span>
            <span>Issue Date</span>
            <span>Expiry Date</span>
            <span>Status</span>
          </div>

          {loading ? (
            <div className="flex justify-center py-20">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#0d9488] border-t-transparent" />
            </div>
          ) : error ? (
            <div className="py-16 text-center text-sm text-rose-400">{error}</div>
          ) : purchaseOrders.length === 0 ? (
            <div className="flex flex-col items-center py-20 text-center">
              <ClipboardList size={44} className="text-gray-600 mb-3" />
              <p className="font-semibold text-white">No purchase orders found</p>
              <p className="text-sm text-gray-500 mt-1">
                Create a purchase order or receive one from a customer.
              </p>
            </div>
          ) : (
            purchaseOrders.map((po) => {
              const statusCfg = STATUS_CONFIG[po.status] ?? STATUS_CONFIG.DRAFT;
              return (
                <button
                  key={po.id}
                  onClick={() => navigate(`/purchase-orders/${po.id}`)}
                  className="grid w-full grid-cols-[1.8fr_1.3fr_1fr_0.8fr_0.8fr_0.8fr] gap-4 border-b border-white/5 px-6 py-5 text-left hover:bg-white/[0.03] transition last:border-b-0"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0d9488]/10 text-[#0d9488]">
                      <ClipboardList size={17} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold text-white">{po.purchaseOrderNumber}</span>
                      <span className="block truncate text-xs text-gray-400">{po.title}</span>
                    </span>
                  </span>
                  <span className="self-center truncate text-sm font-semibold text-[#2dd4bf]">
                    {po.organizationName || "-"}
                  </span>
                  <span className="self-center text-sm font-medium text-white">
                    {formatCurrency(po.amount, po.currency)}
                  </span>
                  <span className="self-center text-xs text-gray-400">{formatDate(po.issueDate)}</span>
                  <span className="self-center text-xs text-gray-400">{formatDate(po.expiryDate)}</span>
                  <span className="self-center">
                    <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${statusCfg.className}`}>
                      {statusCfg.label}
                    </span>
                  </span>
                </button>
              );
            })
          )}

          {/* Footer with pagination */}
          <div className="flex items-center justify-between px-6 py-4 text-xs text-gray-500">
            <span>
              {purchaseOrders.length > 0
                ? `Showing ${page * PAGE_SIZE + 1}–${Math.min((page + 1) * PAGE_SIZE, totalElements)} of ${totalElements}`
                : "No records"}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="rounded-lg border border-white/10 px-3 py-1.5 text-gray-400 transition hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <span className="px-2 text-gray-400">
                {page + 1} / {Math.max(1, totalPages)}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="rounded-lg border border-white/10 px-3 py-1.5 text-gray-400 transition hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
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

export default PurchaseOrderList;
