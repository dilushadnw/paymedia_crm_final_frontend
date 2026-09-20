import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  TrendingUp,
  Banknote,
  AlertCircle,
  FileText,
  CheckCircle2,
  ChevronRight,
  RefreshCw,
  Search,
  Clock,
  Plus,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  getRevenueSummary,
  getProjectPaymentSummaries,
  type RevenueTracking,
  type ProjectPaymentSummary,
} from "../../services/paymentMilestoneService";

// ── Helpers ────────────────────────────────────────────────────────────────────

const fmt = (val?: number, currency = "LKR") =>
  new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(val ?? 0);

const pct = (part: number, total: number) =>
  total === 0 ? 0 : Math.min(100, Math.round((part / total) * 100));

// ── Sub-components ─────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string;
  value: string;
  sub?: string;
  icon: React.ReactNode;
  accent: string;       // tailwind bg colour class
  progress?: number;    // 0-100
  progressColor?: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, sub, icon, accent, progress, progressColor }) => (
  <div className="relative overflow-hidden rounded-2xl border border-white/5 bg-[#15171e] p-5 flex flex-col gap-3">
    {/* top-right glow blob */}
    <div className={`pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full ${accent} opacity-20 blur-2xl`} />

    <div className="flex items-center justify-between">
      <span className="text-xs font-semibold uppercase tracking-widest text-gray-400">{label}</span>
      <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${accent} bg-opacity-10 text-white`}>
        {icon}
      </div>
    </div>

    <div>
      <p className="text-2xl font-bold text-white leading-none">{value}</p>
      {sub && <p className="mt-1 text-xs text-gray-500">{sub}</p>}
    </div>

    {progress !== undefined && (
      <div className="space-y-1">
        <div className="h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
          <div
            className={`h-full rounded-full ${progressColor ?? "bg-blue-500"} transition-all duration-700`}
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-[10px] text-gray-600">{progress}% of forecast</p>
      </div>
    )}
  </div>
);

// ── Main Page Component ────────────────────────────────────────────────────────

const PaymentTrackingDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [revenue, setRevenue] = useState<RevenueTracking | null>(null);
  const [projects, setProjects] = useState<ProjectPaymentSummary[]>([]);
  const [filtered, setFiltered] = useState<ProjectPaymentSummary[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [rev, projs] = await Promise.all([
        getRevenueSummary(),
        getProjectPaymentSummaries(),
      ]);
      setRevenue(rev);
      setProjects(projs);
      setFiltered(projs);
    } catch {
      setError("Unable to load payment tracking data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(
          projects.filter(
            (p) =>
              p.projectName.toLowerCase().includes(q) ||
              (p.projectNumber ?? "").toLowerCase().includes(q) ||
              (p.organizationName ?? "").toLowerCase().includes(q) ||
              (p.purchaseOrderNumber ?? "").toLowerCase().includes(q)
          )
    );
  }, [search, projects]);

  // ── Status badge colours ──────────────────────────────────────────────────
  const overdueClass = "bg-rose-500/10 text-rose-400 border border-rose-500/20";
  const okClass = "bg-blue-500/10 text-blue-400 border border-blue-500/20";
  const neutralClass = "bg-gray-500/10 text-gray-400 border border-gray-500/20";

  return (
    <DashboardLayout pageTitle="Payment Tracking">
      <div className="space-y-6">

        {/* ── Page header ── */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white">Payment Tracking Dashboard</h1>
            <p className="mt-0.5 text-sm text-gray-400">
              Actual vs Forecast revenue · All projects
            </p>
          </div>
          <button
            onClick={() => void load()}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-white transition hover:bg-white/10 disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-300 border border-rose-500/20 flex items-center gap-2">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        {/* ── Revenue Tracking Cards ── */}
        {loading ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-36 animate-pulse rounded-2xl bg-white/5" />
            ))}
          </div>
        ) : revenue ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Total Contract Value (Forecast) */}
            <StatCard
              label="Total Forecast"
              value={fmt(revenue.totalContractValue)}
              sub={`${revenue.milestoneCount} milestones across all projects`}
              icon={<TrendingUp size={18} />}
              accent="bg-indigo-500"
            />

            {/* Total Invoiced (Actual) */}
            <StatCard
              label="Total Invoiced"
              value={fmt(revenue.totalInvoiced)}
              sub={`${revenue.invoicedCount} invoices raised`}
              icon={<FileText size={18} />}
              accent="bg-blue-500"
              progress={pct(revenue.totalInvoiced, revenue.totalContractValue)}
              progressColor="bg-blue-500"
            />

            {/* Total Paid */}
            <StatCard
              label="Received"
              value={fmt(revenue.totalPaid)}
              sub={`${revenue.paidCount} milestones fully paid`}
              icon={<CheckCircle2 size={18} />}
              accent="bg-blue-500"
              progress={pct(revenue.totalPaid, revenue.totalContractValue)}
              progressColor="bg-blue-500"
            />

            {/* Overdue */}
            <StatCard
              label="Overdue"
              value={fmt(revenue.totalOverdue)}
              sub={`${revenue.overdueCount} milestones past due date`}
              icon={<AlertCircle size={18} />}
              accent="bg-rose-500"
              progress={pct(revenue.totalOverdue, revenue.totalContractValue)}
              progressColor="bg-rose-500"
            />
          </div>
        ) : null}

        {/* ── Project List ── */}
        <div className="rounded-2xl border border-white/5 bg-[#15171e]">
          {/* Table header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-white">Project Payment Overview</h2>
              <p className="text-xs text-gray-500 mt-0.5">Click a project row to manage payment milestones</p>
            </div>

            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                placeholder="Search projects…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 rounded-xl border border-white/10 bg-[#0f1117] pl-9 pr-4 text-sm text-white placeholder-gray-600 focus:border-blue-500/50 focus:outline-none focus:ring-1 focus:ring-blue-500/30"
              />
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5 text-left">
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500">Project / PO</th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500">Organisation</th>
                  <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Total Value
                  </th>
                  <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Invoiced
                  </th>
                  <th className="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Milestones
                  </th>
                  <th className="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Overdue
                  </th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.03]">
                {loading
                  ? Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i}>
                        {Array.from({ length: 7 }).map((__, j) => (
                          <td key={j} className="px-5 py-4">
                            <div className="h-4 animate-pulse rounded bg-white/5" />
                          </td>
                        ))}
                      </tr>
                    ))
                  : filtered.map((proj) => {
                      const invoicedPct = pct(proj.totalInvoiced, proj.totalValue);
                      const hasOverdue = proj.overdueCount > 0;
                      const hasProject = proj.projectId != null;

                      return (
                        <tr
                          key={proj.purchaseOrderNumber ?? proj.projectId ?? Math.random()}
                          onClick={() => hasProject && navigate(`/payment-tracking/${proj.projectId}`)}
                          className={`transition-colors hover:bg-white/[0.025] ${
                            hasProject ? "cursor-pointer" : "cursor-default"
                          }`}
                        >
                          {/* Project name + PO number */}
                          <td className="px-5 py-4">
                            <div>
                              <p className="font-medium text-white">{proj.projectName}</p>
                              {proj.projectNumber ? (
                                <p className="text-xs text-gray-500">{proj.projectNumber}</p>
                              ) : (
                                <p className="text-xs text-gray-600 italic">No linked project</p>
                              )}
                              {proj.purchaseOrderNumber && (
                                <p className="text-[10px] text-blue-500/80 mt-0.5">
                                  PO: {proj.purchaseOrderNumber}
                                </p>
                              )}
                            </div>
                          </td>

                          {/* Organisation */}
                          <td className="px-5 py-4 text-gray-300">
                            {proj.organizationName ?? "—"}
                          </td>

                          {/* Total Value */}
                          <td className="px-5 py-4 text-right font-medium text-white">
                            {fmt(proj.totalValue, proj.currency)}
                          </td>

                          {/* Invoiced — with mini progress bar */}
                          <td className="px-5 py-4 text-right">
                            <div className="flex flex-col items-end gap-1">
                              <span className="font-medium text-blue-300">
                                {fmt(proj.totalInvoiced, proj.currency)}
                              </span>
                              <div className="h-1 w-20 rounded-full bg-white/5">
                                <div
                                  className="h-full rounded-full bg-blue-500/70"
                                  style={{ width: `${invoicedPct}%` }}
                                />
                              </div>
                            </div>
                          </td>

                          {/* Milestone count */}
                          <td className="px-5 py-4 text-center">
                            {proj.milestoneCount === 0 ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-blue-500/30 bg-blue-500/5 px-2.5 py-0.5 text-[10px] font-medium text-blue-500">
                                <Plus size={9} /> Add
                              </span>
                            ) : (
                              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${neutralClass}`}>
                                <Clock size={10} />
                                {proj.milestoneCount}
                              </span>
                            )}
                          </td>

                          {/* Overdue count */}
                          <td className="px-5 py-4 text-center">
                            {hasOverdue ? (
                              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${overdueClass}`}>
                                <AlertCircle size={10} />
                                {proj.overdueCount}
                              </span>
                            ) : (
                              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${okClass}`}>
                                <CheckCircle2 size={10} />0
                              </span>
                            )}
                          </td>

                          {/* Arrow */}
                          <td className="px-5 py-4 text-right text-gray-600">
                            {hasProject && <ChevronRight size={16} />}
                          </td>
                        </tr>
                      );
                    })}

                {!loading && filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center text-sm text-gray-500">
                      <Banknote size={32} className="mx-auto mb-3 text-gray-700" />
                      No projects found.{" "}
                      {search
                        ? "Try a different search term."
                        : "Create payment milestones for your projects to see them here."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default PaymentTrackingDashboard;
