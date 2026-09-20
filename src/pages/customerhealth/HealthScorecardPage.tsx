import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import {
  AlertTriangle,
  CheckCircle,
  XCircle,
  TrendingUp,
  Filter,
  Download,
  ChevronLeft,
  ChevronRight,
  Activity,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";
import { customerHealthService } from "../../services/customerHealthService";
import type {
  HealthScorecardOverview,
  AccountHealthScore,
  HealthStatus,
} from "../../types/customerHealth";

// ── Helpers ───────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<HealthStatus, { label: string; color: string; bg: string; ring: string }> = {
  HEALTHY:  { label: "Healthy",  color: "text-blue-400", bg: "bg-blue-400/10", ring: "ring-blue-500/30" },
  AT_RISK:  { label: "At Risk",  color: "text-amber-400",   bg: "bg-amber-400/10",   ring: "ring-amber-500/30"  },
  CRITICAL: { label: "Critical", color: "text-rose-400",    bg: "bg-rose-400/10",    ring: "ring-rose-500/30"   },
};

function getHealthBarColor(score: number): string {
  if (score > 70) return "bg-blue-500";
  if (score >= 50) return "bg-amber-500";
  return "bg-rose-500";
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div className="animate-pulse bg-[#1a1d27] rounded-2xl p-6 border border-white/5">
      <div className="h-4 bg-white/10 rounded w-1/3 mb-4" />
      <div className="h-32 bg-white/5 rounded-xl" />
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

const PAGE_SIZE = 6;

export default function HealthScorecardPage() {
  const navigate = useNavigate();
  const [overview, setOverview] = useState<HealthScorecardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);

  useEffect(() => {
    customerHealthService
      .getHealthScorecardOverview()
      .then(setOverview)
      .catch((err) => {
        console.error("[CustomerHealth] Overview fetch error:", err);
        setError("Unable to connect to Customer Health API. Please verify the backend API server is running on port 8080.");
      })
      .finally(() => setLoading(false));
  }, []);

  const total = overview?.totalCount ?? 0;
  const healthy = overview?.healthyCount ?? 0;
  const atRisk = overview?.atRiskCount ?? 0;
  const critical = overview?.criticalCount ?? 0;

  const donutData = [
    { name: `Healthy (${total > 0 ? Math.round((healthy / total) * 100) : 0}%)`, value: healthy, color: "#10b981" },
    { name: `At-Risk (${total > 0 ? Math.round((atRisk / total) * 100) : 0}%)`,  value: atRisk,  color: "#f59e0b" },
    { name: `Critical (${total > 0 ? Math.round((critical / total) * 100) : 0}%)`, value: critical, color: "#f43f5e" },
  ];

  const urgentAccounts = overview?.urgentAccounts ?? [];
  const pageCount = Math.ceil(urgentAccounts.length / PAGE_SIZE);
  const pageRows = urgentAccounts.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-[#0d0f16] text-slate-900 dark:text-white overflow-hidden">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar />
        <main className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* ── Header ── */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">Customer Health Scorecard</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                Live portfolio intelligence — health scores computed from real support tickets and SLA data across all organizations.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 border border-gray-200 dark:border-white/10 text-sm text-gray-700 dark:text-gray-300 shadow-xs transition-all">
                <Filter size={14} /> Filters
              </button>
              <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 border border-gray-200 dark:border-white/10 text-sm text-gray-700 dark:text-gray-300 shadow-xs transition-all">
                <Download size={14} /> Export PDF
              </button>
            </div>
          </div>

          {error && (
            <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-600 dark:text-rose-300 text-sm">
              {error}
            </div>
          )}

          {/* ── Chart Row ── */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Donut Distribution */}
            {loading ? <SkeletonCard /> : (
              <div className="bg-white dark:bg-[#13151f] border border-gray-200/80 dark:border-white/5 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-300">Client Health Distribution</h2>
                  </div>
                  <Activity size={16} className="text-gray-400 dark:text-gray-500" />
                </div>
                <div className="flex items-center gap-6">
                  <div className="relative" style={{ width: 180, height: 180 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={donutData}
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={80}
                          dataKey="value"
                          strokeWidth={0}
                        >
                          {donutData.map((entry, i) => (
                            <Cell key={i} fill={entry.color} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-2xl font-bold text-gray-900 dark:text-white">{total.toLocaleString()}</span>
                      <span className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-widest">Total Clients</span>
                    </div>
                  </div>
                  <div className="space-y-3 flex-1">
                    {donutData.map(d => (
                      <div key={d.name} className="flex items-center gap-3">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: d.color }} />
                        <span className="text-sm text-gray-700 dark:text-gray-300">{d.name}</span>
                      </div>
                    ))}
                    <div className="pt-3 border-t border-gray-100 dark:border-white/5 grid grid-cols-3 gap-2 text-center">
                      <div>
                        <p className="text-lg font-bold text-blue-600 dark:text-blue-400">{healthy}</p>
                        <p className="text-[10px] text-gray-500 dark:text-gray-400">Healthy</p>
                      </div>
                      <div>
                        <p className="text-lg font-bold text-amber-600 dark:text-amber-400">{atRisk}</p>
                        <p className="text-[10px] text-gray-500 dark:text-gray-400">At Risk</p>
                      </div>
                      <div>
                        <p className="text-lg font-bold text-rose-600 dark:text-rose-400">{critical}</p>
                        <p className="text-[10px] text-gray-500 dark:text-gray-400">Critical</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Trendline */}
            {loading ? <SkeletonCard /> : (
              <div className="bg-white dark:bg-[#13151f] border border-gray-200/80 dark:border-white/5 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-1">
                  <div>
                    <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-300">Average Account Health Trend</h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Rolling 6-month aggregate</p>
                  </div>
                  <div className="text-right">
                    <span className="text-base font-bold text-blue-600 dark:text-blue-400">+4.2%</span>
                    <p className="text-[10px] text-gray-500 dark:text-gray-400">vs. Prev. Period</p>
                  </div>
                </div>
                <div className="h-40 mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={overview?.trendline ?? []} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                      <defs>
                        <linearGradient id="healthGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" className="dark:stroke-[rgba(255,255,255,0.04)]" />
                      <XAxis dataKey="month" tick={{ fill: "#6b7280", fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: "#6b7280", fontSize: 11 }} axisLine={false} tickLine={false} domain={[50, 100]} />
                      <Tooltip
                        contentStyle={{ background: "#ffffff", border: "1px solid rgba(0,0,0,0.1)", borderRadius: 12, boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }}
                        labelStyle={{ color: "#374151" }}
                        itemStyle={{ color: "#2563eb" }}
                      />
                      <Area
                        type="monotone"
                        dataKey="averageScore"
                        stroke="#3b82f6"
                        strokeWidth={2.5}
                        fill="url(#healthGrad)"
                        dot={{ fill: "#3b82f6", r: 3 }}
                        activeDot={{ r: 5 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>

          {/* ── Priority Account Table ── */}
          <div className="bg-white dark:bg-[#13151f] border border-gray-200/80 dark:border-white/5 rounded-2xl overflow-hidden shadow-sm">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-white/5">
              <div>
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-200">Top Accounts Requiring Immediate Attention</h2>
              </div>
              {atRisk + critical > 0 ? (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-medium">
                  <AlertTriangle size={12} />
                  {(atRisk + critical)} High Priority Alerts
                </div>
              ) : (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 text-blue-600 dark:text-blue-400 text-xs font-medium">
                  <CheckCircle size={12} />
                  Portfolio Fully Healthy ({total} Accounts)
                </div>
              )}
            </div>

            {loading ? (
              <div className="p-6 space-y-3">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="animate-pulse h-14 bg-gray-100 dark:bg-white/5 rounded-xl" />
                ))}
              </div>
            ) : pageRows.length === 0 ? (
              <div className="p-12 text-center text-gray-500 dark:text-gray-400">
                <CheckCircle size={36} className="mx-auto text-blue-600 dark:text-blue-400 mb-3" />
                <p className="text-base font-semibold text-gray-900 dark:text-gray-200">No High-Risk Customer Accounts Currently Detected</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {total === 0
                    ? "No customer organizations available in the CRM database."
                    : "All customer accounts are currently performing with healthy scores above 70/100."}
                </p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-[11px] uppercase tracking-widest text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-white/5 bg-gray-50/50 dark:bg-transparent">
                        <th className="text-left px-6 py-3">Client Organization</th>
                        <th className="text-left px-4 py-3">Assigned Manager</th>
                        <th className="text-left px-4 py-3">Current Health</th>
                        <th className="text-left px-4 py-3">Primary Churn Driver</th>
                        <th className="text-left px-4 py-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-white/[0.04]">
                      {pageRows.map((acc: AccountHealthScore) => {
                        const cfg = STATUS_CONFIG[acc.status];
                        return (
                          <tr key={acc.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.025] transition-colors group">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-xs font-bold text-white shrink-0">
                                  {acc.accountName?.charAt(0) ?? "?"}
                                </div>
                                <div>
                                  <p className="font-medium text-gray-900 dark:text-gray-100">{acc.accountName}</p>
                                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">{acc.accountTier}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-full bg-blue-50 dark:bg-blue-500/20 border border-blue-200 dark:border-blue-500/30 flex items-center justify-center text-[10px] font-bold text-blue-600 dark:text-blue-400">
                                  {acc.assignedManager?.split(" ").map(w => w[0]).join("").slice(0, 2) ?? "??"}
                                </div>
                                <span className="text-gray-700 dark:text-gray-300 text-xs">{acc.assignedManager}</span>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex items-center gap-3">
                                <div className="flex-1 min-w-[80px]">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-xs font-semibold text-gray-900 dark:text-gray-200">{acc.score}/100</span>
                                    <span className={`text-[10px] font-bold ${cfg.color}`}>{cfg.label}</span>
                                  </div>
                                  <div className="h-1.5 bg-gray-200 dark:bg-white/10 rounded-full overflow-hidden">
                                    <div
                                      className={`h-full rounded-full transition-all ${getHealthBarColor(acc.score)}`}
                                      style={{ width: `${acc.score}%` }}
                                    />
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-medium ring-1 ${cfg.bg} ${cfg.color} ${cfg.ring}`}>
                                {acc.primaryChurnDriver}
                              </span>
                            </td>
                            <td className="px-4 py-4">
                              <button
                                onClick={() => navigate(`/accounts/${acc.accountId}/health`)}
                                className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 text-white text-xs font-semibold transition-all shadow-lg shadow-blue-500/20 hover:shadow-blue-400/30"
                              >
                                Deep Dive
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between px-6 py-3 border-t border-gray-100 dark:border-white/5 text-xs text-gray-500 dark:text-gray-400">
                  <span>
                    Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, urgentAccounts.length)} of {urgentAccounts.length} flagged accounts
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      disabled={page === 0}
                      onClick={() => setPage(p => p - 1)}
                      className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-gray-100 dark:hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                    >
                      <ChevronLeft size={13} />
                    </button>
                    <button
                      disabled={page >= pageCount - 1}
                      onClick={() => setPage(p => p + 1)}
                      className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-gray-100 dark:hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                    >
                      <ChevronRight size={13} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
