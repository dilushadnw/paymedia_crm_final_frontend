import { useEffect, useState, useCallback } from "react";
import {
  TrendingUp,
  DollarSign,
  RefreshCw,
  AlertCircle,
  Download,
  ShieldCheck,
  FileText,
  Briefcase,
  Calendar,
  Users,
  Headphones,
  PieChart,
  Target,
  Activity,
  BarChart2,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  getDashboardStats,
  getSalesAnalytics,
  getFinanceAnalytics,
  getProjectAnalytics,
  getContractAnalytics,
  getAuditAnalytics,
  getSupportAnalytics,
  getCustomerHealthAnalytics,
  downloadReportExcel,
  type DashboardStatsResponse,
  type SalesAnalyticsResponse,
  type FinanceAnalyticsResponse,
  type ProjectAnalyticsResponse,
  type ContractAnalyticsResponse,
  type AuditAnalyticsResponse,
  type SupportAnalyticsResponse,
  type CustomerHealthAnalyticsResponse,
} from "../../services/dashboardService";

type ReportTab = "executive" | "sales" | "finance" | "projects" | "contract" | "customer-health" | "support" | "audit";
type DateRangePreset = "7d" | "30d" | "90d" | "180d" | "1y" | "all" | "custom";

const fmt = (n?: number | null) => (n == null ? "0" : new Intl.NumberFormat("en-US").format(n));
const fmtCurrency = (n?: number | null) =>
  n == null
    ? "LKR 0"
    : `LKR ${new Intl.NumberFormat("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n)}`;
const fmtK = (n?: number | null) => {
  if (n == null) return "LKR 0";
  if (n >= 1_000_000) return `LKR ${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `LKR ${(n / 1_000).toFixed(0)}K`;
  return `LKR ${n}`;
};
const humanize = (s: string) =>
  s.split("_").map((p) => p.charAt(0) + p.slice(1).toLowerCase()).join(" ");

const getDateRange = (preset: DateRangePreset): { startDate?: string; endDate?: string } => {
  if (preset === "all") return {};
  const end = new Date();
  const start = new Date();
  if (preset === "7d") start.setDate(end.getDate() - 7);
  else if (preset === "30d") start.setDate(end.getDate() - 30);
  else if (preset === "90d") start.setDate(end.getDate() - 90);
  else if (preset === "180d") start.setDate(end.getDate() - 180);
  else if (preset === "1y") start.setFullYear(end.getFullYear() - 1);
  const formatDate = (d: Date) => d.toISOString().split("T")[0];
  return { startDate: formatDate(start), endDate: formatDate(end) };
};

// ─── Reusable Chart Components ───────────────────────────────────────────────

/** Animated horizontal bar chart */
const HBarChart = ({
  rows,
  valueLabel,
  colorClass = "bg-blue-500",
  max,
}: {
  rows: { label: string; value: number; sub?: string; color?: string }[];
  valueLabel?: (v: number) => string;
  colorClass?: string;
  max?: number;
}) => {
  const peak = max ?? Math.max(...rows.map((r) => r.value), 1);
  const colors = [
    "from-blue-500 to-blue-400",
    "from-indigo-500 to-indigo-400",
    "from-violet-500 to-violet-400",
    "from-sky-500 to-sky-400",
    "from-teal-500 to-teal-400",
    "from-emerald-500 to-emerald-400",
    "from-amber-500 to-amber-400",
    "from-rose-500 to-rose-400",
  ];
  return (
    <div className="space-y-3">
      {rows.map((row, i) => {
        const pct = peak > 0 ? Math.max((row.value / peak) * 100, row.value > 0 ? 2 : 0) : 0;
        const grad = row.color ? row.color : colors[i % colors.length];
        return (
          <div key={row.label} className="group">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm font-medium text-gray-300 group-hover:text-white transition-colors">
                {row.label}
              </span>
              <div className="flex items-center gap-3">
                {row.sub && <span className="text-xs text-gray-500">{row.sub}</span>}
                <span className="text-sm font-bold text-white tabular-nums">
                  {valueLabel ? valueLabel(row.value) : fmt(row.value)}
                </span>
              </div>
            </div>
            <div className="h-2.5 bg-white/[0.05] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${grad} transition-all duration-700 ease-out`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Donut / pie chart (pure SVG) */
const DonutChart = ({
  segments,
  size = 140,
  thickness = 22,
  centerLabel,
  centerSub,
}: {
  segments: { label: string; value: number; color: string }[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerSub?: string;
}) => {
  const total = segments.reduce((a, s) => a + s.value, 0);
  const r = (size - thickness) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth={thickness} />
          {total === 0 && (
            <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={thickness} />
          )}
          {segments.map((seg, i) => {
            const dash = total > 0 ? (seg.value / total) * circumference : 0;
            const gap = circumference - dash;
            const el = (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke={seg.color}
                strokeWidth={thickness}
                strokeDasharray={`${dash} ${gap}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
                style={{ transform: "rotate(-90deg)", transformOrigin: "50% 50%" }}
              />
            );
            offset += dash;
            return el;
          })}
        </svg>
        {centerLabel && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-lg font-bold text-white">{centerLabel}</span>
            {centerSub && <span className="text-[10px] text-gray-500 text-center leading-tight px-2">{centerSub}</span>}
          </div>
        )}
      </div>
      <div className="flex flex-col gap-2 flex-1">
        {segments.map((seg) => {
          const pct = total > 0 ? ((seg.value / total) * 100).toFixed(1) : "0.0";
          return (
            <div key={seg.label} className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
                <span className="text-xs text-gray-400">{seg.label}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white">{fmt(seg.value)}</span>
                <span className="text-[10px] text-gray-600">({pct}%)</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** KPI stat card */
const StatCard = ({
  label,
  value,
  sub,
  accent = "default",
  icon,
  trend,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: "default" | "blue" | "amber" | "rose" | "emerald" | "violet";
  icon?: React.ReactNode;
  trend?: "up" | "down" | "neutral";
}) => {
  const styles = {
    default: {
      card: "bg-[#15171e] border-white/5",
      label: "text-gray-500",
      value: "text-white",
    },
    blue: {
      card: "bg-blue-500/8 border-blue-500/20",
      label: "text-blue-400",
      value: "text-blue-100",
    },
    amber: {
      card: "bg-amber-500/8 border-amber-500/20",
      label: "text-amber-400",
      value: "text-amber-100",
    },
    rose: {
      card: "bg-rose-500/8 border-rose-500/20",
      label: "text-rose-400",
      value: "text-rose-100",
    },
    emerald: {
      card: "bg-emerald-500/8 border-emerald-500/20",
      label: "text-emerald-400",
      value: "text-emerald-100",
    },
    violet: {
      card: "bg-violet-500/8 border-violet-500/20",
      label: "text-violet-400",
      value: "text-violet-100",
    },
  };
  const s = styles[accent];
  const TrendIcon = trend === "up" ? ArrowUpRight : trend === "down" ? ArrowDownRight : Minus;
  const trendColor = trend === "up" ? "text-emerald-400" : trend === "down" ? "text-rose-400" : "text-gray-500";

  return (
    <div className={`border rounded-2xl p-5 ${s.card} relative overflow-hidden group hover:border-white/10 transition-all duration-200`}>
      <div className="flex items-start justify-between mb-3">
        <p className={`text-[11px] font-bold uppercase tracking-widest ${s.label}`}>{label}</p>
        <div className="flex items-center gap-1">
          {trend && <TrendIcon size={13} className={trendColor} />}
          {icon && <span className={`${s.label} opacity-60`}>{icon}</span>}
        </div>
      </div>
      <p className={`text-2xl font-bold leading-tight ${s.value}`}>{value}</p>
      {sub && <p className={`text-xs mt-1.5 ${s.label} opacity-70`}>{sub}</p>}
    </div>
  );
};

/** Chart card wrapper */
const ChartCard = ({
  title,
  subtitle,
  children,
  action,
  fullWidth,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  fullWidth?: boolean;
}) => (
  <div className={`bg-[#15171e] border border-white/5 rounded-2xl p-6 space-y-5 ${fullWidth ? "col-span-full" : ""}`}>
    <div className="flex items-start justify-between gap-4">
      <div>
        <h3 className="text-sm font-bold text-white">{title}</h3>
        {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
    {children}
  </div>
);

// ─── Main Component ──────────────────────────────────────────────────────────

const ReportsPage = () => {
  const [activeTab, setActiveTab] = useState<ReportTab>("executive");
  const [datePreset, setDatePreset] = useState<DateRangePreset>("all");
  const [customStartDate, setCustomStartDate] = useState<string>("");
  const [customEndDate, setCustomEndDate] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshed, setRefreshed] = useState<Date>(new Date());

  const [execData, setExecData] = useState<DashboardStatsResponse | null>(null);
  const [salesData, setSalesData] = useState<SalesAnalyticsResponse | null>(null);
  const [financeData, setFinanceData] = useState<FinanceAnalyticsResponse | null>(null);
  const [projectData, setProjectData] = useState<ProjectAnalyticsResponse | null>(null);
  const [contractData, setContractData] = useState<ContractAnalyticsResponse | null>(null);
  const [auditData, setAuditData] = useState<AuditAnalyticsResponse | null>(null);
  const [supportData, setSupportData] = useState<SupportAnalyticsResponse | null>(null);
  const [healthData, setHealthData] = useState<CustomerHealthAnalyticsResponse | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { startDate, endDate } =
      datePreset === "custom"
        ? { startDate: customStartDate || undefined, endDate: customEndDate || undefined }
        : getDateRange(datePreset);
    try {
      if (activeTab === "executive") { setExecData(await getDashboardStats(startDate, endDate)); }
      else if (activeTab === "sales") { setSalesData(await getSalesAnalytics(startDate, endDate)); }
      else if (activeTab === "finance") { setFinanceData(await getFinanceAnalytics(startDate, endDate)); }
      else if (activeTab === "projects") { setProjectData(await getProjectAnalytics(startDate, endDate)); }
      else if (activeTab === "contract") { setContractData(await getContractAnalytics(startDate, endDate)); }
      else if (activeTab === "customer-health") { setHealthData(await getCustomerHealthAnalytics(startDate, endDate)); }
      else if (activeTab === "support") { setSupportData(await getSupportAnalytics(startDate, endDate)); }
      else if (activeTab === "audit") { setAuditData(await getAuditAnalytics(startDate, endDate)); }
      setRefreshed(new Date());
    } catch (err: any) {
      if (err?.response?.status === 403) setError("Access Denied: You do not have permission to view this dashboard.");
      else setError("Failed to load analytics data. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [activeTab, datePreset, customStartDate, customEndDate]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleExcelExport = async () => {
    setExporting(true);
    try {
      await downloadReportExcel(activeTab);
    } catch (err: any) {
      if (err?.response?.status === 403) alert("DLP Security Notice: Bulk export threshold exceeded or role permission required.");
      else alert("Failed to export Excel report.");
    } finally {
      setExporting(false);
    }
  };

  const TABS: { id: ReportTab; label: string; icon: React.ReactNode }[] = [
    { id: "executive",       label: "CEO Executive",       icon: <PieChart size={13} /> },
    { id: "sales",           label: "Sales Pipeline",      icon: <TrendingUp size={13} /> },
    { id: "finance",         label: "Revenue & Finance",   icon: <DollarSign size={13} /> },
    { id: "projects",        label: "Project Portfolio",   icon: <Briefcase size={13} /> },
    { id: "contract",        label: "Contract Intelligence", icon: <FileText size={13} /> },
    { id: "customer-health", label: "Customer Health",     icon: <Users size={13} /> },
    { id: "support",         label: "Support Operations",  icon: <Headphones size={13} /> },
    { id: "audit",           label: "Audit & Security",    icon: <ShieldCheck size={13} /> },
  ];

  return (
    <DashboardLayout pageTitle="Reports & Analytics">
      <div className="space-y-6">

        {/* ── Header ── */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Reports & Analytics</h1>
            <p className="text-gray-500 text-sm mt-1">Server-aggregated real-time enterprise metrics & export engine</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-gray-600 text-xs hidden sm:block">Refreshed: {refreshed.toLocaleTimeString()}</span>
            <button
              onClick={handleExcelExport}
              disabled={exporting || loading}
              className="flex items-center gap-2 bg-white/5 hover:bg-white/10 disabled:opacity-40 text-gray-300 text-xs font-semibold px-4 py-2.5 rounded-xl border border-white/10 transition"
            >
              <Download size={13} />
              {exporting ? "Exporting…" : "Export Excel"}
            </button>
            <button
              onClick={loadData}
              disabled={loading}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition active:scale-[0.98]"
            >
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>
        </div>

        {/* ── Filters & Tabs ── */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-[#15171e] p-3 border border-white/5 rounded-2xl">
          <div className="flex flex-wrap items-center gap-1.5">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                  activeTab === tab.id
                    ? "bg-blue-500 text-white shadow-md shadow-blue-500/20"
                    : "text-gray-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 shrink-0">
            <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl">
              <Calendar size={13} className="text-gray-400 ml-2 mr-1" />
              {(["all", "7d", "30d", "90d", "180d", "1y", "custom"] as DateRangePreset[]).map((p) => (
                <button
                  key={p}
                  onClick={() => setDatePreset(p)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                    datePreset === p ? "bg-blue-500/20 text-blue-300 border border-blue-500/30" : "text-gray-400 hover:text-white"
                  }`}
                >
                  {p === "all" ? "All Time" : p.toUpperCase()}
                </button>
              ))}
            </div>
            {datePreset === "custom" && (
              <div className="flex items-center gap-2 bg-white/5 p-1.5 rounded-xl text-xs">
                <span className="text-gray-400 ml-1">From:</span>
                <input type="date" value={customStartDate} onChange={(e) => setCustomStartDate(e.target.value)}
                  className="bg-[#1e2028] text-white px-2 py-1 rounded border border-white/10 outline-none focus:border-blue-500" />
                <span className="text-gray-400">To:</span>
                <input type="date" value={customEndDate} onChange={(e) => setCustomEndDate(e.target.value)}
                  className="bg-[#1e2028] text-white px-2 py-1 rounded border border-white/10 outline-none focus:border-blue-500" />
              </div>
            )}
          </div>
        </div>

        {/* ── Error ── */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-4 flex items-center gap-3 text-red-400 text-sm">
            <AlertCircle size={18} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* ── Loading Skeleton ── */}
        {loading && (
          <div className="space-y-4 animate-pulse">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="bg-[#15171e] border border-white/5 rounded-2xl h-28" />
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-[#15171e] border border-white/5 rounded-2xl h-72" />
              <div className="bg-[#15171e] border border-white/5 rounded-2xl h-72" />
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            TAB 1 — CEO EXECUTIVE DASHBOARD
        ══════════════════════════════════════════════════════════════ */}
        {!loading && activeTab === "executive" && execData && (
          <div className="space-y-5">

            {/* KPI Cards */}
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
              <StatCard label="Pipeline Value"       value={fmtK(execData.opportunityPipelineValue)} sub={`${execData.activeOpportunities} Active Opportunities`} accent="blue"    icon={<Target size={14} />} />
              <StatCard label="Expiring Contracts"   value={fmt(execData.expiringContracts30Days)}    sub="Requiring renewal within 30 days"                       accent="amber"   icon={<FileText size={14} />} trend="down" />
              <StatCard label="Overdue Payments"     value={fmtK(execData.overdueInvoicesAmount)}     sub={`${fmt(execData.overdueInvoicesCount)} overdue invoices`} accent="rose"    icon={<DollarSign size={14} />} trend="down" />
              <StatCard label="At-Risk Accounts"     value={fmt(execData.atRiskOrganizationsCount)}   sub="High-severity ticket orgs"                              accent="default" icon={<Activity size={14} />} />
            </div>

            {/* Second row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatCard label="Active Projects"      value={fmt(execData.activeProjectsCount)}        sub="Currently in delivery"   accent="default" icon={<Briefcase size={14} />} />
              <StatCard label="Critical Risks"       value={fmt(execData.criticalRisksCount)}          sub="Unmitigated project risks" accent="rose"   icon={<AlertCircle size={14} />} trend="down" />
              <StatCard label="Lead Conversion Rate" value={`${execData.leadConversionRate.toFixed(1)}%`} sub="Lead-to-deal conversion"  accent="blue"   icon={<TrendingUp size={14} />} trend="up" />
            </div>

            {/* Charts row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

              {/* Portfolio overview */}
              <ChartCard title="Business Portfolio Overview" subtitle="Current snapshot across all verticals">
                <DonutChart
                  size={160}
                  thickness={26}
                  centerLabel={fmt(execData.activeOpportunities)}
                  centerSub="Active Opps"
                  segments={[
                    { label: "Active Opportunities", value: execData.activeOpportunities ?? 0,        color: "#3b82f6" },
                    { label: "Active Projects",       value: execData.activeProjectsCount ?? 0,        color: "#8b5cf6" },
                    { label: "At-Risk Accounts",      value: execData.atRiskOrganizationsCount ?? 0,   color: "#f43f5e" },
                    { label: "Expiring Contracts",    value: execData.expiringContracts30Days ?? 0,     color: "#f59e0b" },
                  ]}
                />
              </ChartCard>

              {/* Revenue health */}
              <ChartCard title="Revenue Health Indicators" subtitle="Key financial metrics at a glance">
                <HBarChart
                  rows={[
                    { label: "Pipeline Value",      value: execData.opportunityPipelineValue ?? 0,  sub: fmtK(execData.opportunityPipelineValue), color: "from-blue-500 to-blue-400" },
                    { label: "Overdue Receivables", value: execData.overdueInvoicesAmount ?? 0,      sub: fmtK(execData.overdueInvoicesAmount),     color: "from-rose-500 to-rose-400" },
                  ]}
                  valueLabel={fmtK}
                />
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="bg-white/[0.03] rounded-xl p-3">
                    <p className="text-[10px] text-gray-500 uppercase tracking-widest">Overdue Invoices</p>
                    <p className="text-xl font-bold text-rose-300 mt-1">{fmt(execData.overdueInvoicesCount)}</p>
                  </div>
                  <div className="bg-white/[0.03] rounded-xl p-3">
                    <p className="text-[10px] text-gray-500 uppercase tracking-widest">Expiring (60d)</p>
                    <p className="text-xl font-bold text-amber-300 mt-1">{fmt(execData.expiringContracts30Days)}</p>
                  </div>
                </div>
              </ChartCard>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            TAB 2 — SALES PIPELINE
        ══════════════════════════════════════════════════════════════ */}
        {!loading && activeTab === "sales" && salesData && (
          <div className="space-y-5">

            {/* KPI Cards */}
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
              <StatCard label="Total Leads"       value={fmt(salesData.totalLeads)}                           sub={`${salesData.wonLeads} Converted Won`}                       accent="default" icon={<Users size={14} />} />
              <StatCard label="Conversion Rate"   value={`${salesData.leadConversionRate.toFixed(1)}%`}       sub="Lead to Deal Ratio"                                           accent="blue"    icon={<TrendingUp size={14} />} trend="up" />
              <StatCard label="Deal Win Rate"     value={`${(salesData.winRatePercent ?? 0).toFixed(1)}%`}    sub={`${salesData.wonOpportunitiesCount ?? 0} Won / ${salesData.lostOpportunitiesCount ?? 0} Lost`} accent="emerald" icon={<Target size={14} />} trend="up" />
              <StatCard label="Pipeline Value"    value={fmtK(salesData.pipelineValue)}                       sub="Active Deal Forecast"                                         accent="blue"    icon={<BarChart2 size={14} />} />
            </div>

            {/* Charts row — full width */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

              {/* Leads Funnel */}
              <ChartCard title="Leads Funnel by Stage" subtitle="Volume and value distribution across pipeline stages">
                <HBarChart
                  rows={Object.entries(salesData.leadsByStage || {}).map(([stage, count]) => ({
                    label: humanize(stage),
                    value: count,
                    sub: `${salesData.totalLeads > 0 ? Math.round((count / salesData.totalLeads) * 100) : 0}% · ${fmtK(salesData.leadValueByStage?.[stage] || 0)}`,
                  }))}
                  valueLabel={(v) => fmt(v)}
                  max={Math.max(...Object.values(salesData.leadsByStage || { x: 1 }))}
                />
                <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] text-gray-500 uppercase tracking-wider">Total Lead Value</p>
                    <p className="text-lg font-bold text-white mt-0.5">{fmtCurrency(salesData.leadValue)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-gray-500 uppercase tracking-wider">Active Leads</p>
                    <p className="text-lg font-bold text-blue-300 mt-0.5">{fmt(salesData.totalLeads)}</p>
                  </div>
                </div>
              </ChartCard>

              {/* Opportunity Stage Distribution */}
              <ChartCard title="Opportunity Stage Distribution" subtitle="Deals across the sales funnel by count and value">
                <HBarChart
                  rows={Object.entries(salesData.opportunitiesByStage || {}).map(([stage, count]) => ({
                    label: humanize(stage),
                    value: count,
                    sub: `${salesData.totalOpportunities > 0 ? Math.round((count / salesData.totalOpportunities) * 100) : 0}% · ${fmtK(salesData.opportunityValueByStage?.[stage] || 0)}`,
                    color:
                      stage.includes("WON") || stage.includes("CLOSED_WON")
                        ? "from-emerald-500 to-emerald-400"
                        : stage.includes("LOST") || stage.includes("CLOSED_LOST")
                        ? "from-rose-500 to-rose-400"
                        : undefined,
                  }))}
                  valueLabel={(v) => fmt(v)}
                  max={Math.max(...Object.values(salesData.opportunitiesByStage || { x: 1 }))}
                />
                <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] text-gray-500 uppercase tracking-wider">Total Opportunity Value</p>
                    <p className="text-lg font-bold text-blue-300 mt-0.5">{fmtCurrency(salesData.pipelineValue)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-gray-500 uppercase tracking-wider">Total Opportunities</p>
                    <p className="text-lg font-bold text-white mt-0.5">{fmt(salesData.totalOpportunities)}</p>
                  </div>
                </div>
              </ChartCard>
            </div>

            {/* Win/Loss donut + forecast */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

              <ChartCard title="Win / Loss Breakdown" subtitle="Opportunity outcomes">
                <DonutChart
                  size={150}
                  thickness={24}
                  centerLabel={`${(salesData.winRatePercent ?? 0).toFixed(0)}%`}
                  centerSub="Win Rate"
                  segments={[
                    { label: "Won",  value: salesData.wonOpportunitiesCount  ?? 0, color: "#10b981" },
                    { label: "Lost", value: salesData.lostOpportunitiesCount ?? 0, color: "#f43f5e" },
                    { label: "Open", value: Math.max(0, salesData.totalOpportunities - (salesData.wonOpportunitiesCount ?? 0) - (salesData.lostOpportunitiesCount ?? 0)), color: "#3b82f6" },
                  ]}
                />
              </ChartCard>

              <ChartCard title="Combined Pipeline Forecast" subtitle="Lead + Opportunity total value" fullWidth={false}>
                <div className="space-y-4">
                  <div className="flex flex-col gap-3">
                    {[
                      { label: "Lead Value",        value: salesData.leadValue,             color: "from-sky-500 to-sky-400" },
                      { label: "Opportunity Value", value: salesData.pipelineValue,         color: "from-blue-500 to-blue-400" },
                      { label: "Combined Total",    value: salesData.combinedPipelineValue, color: "from-indigo-500 to-violet-500" },
                    ].map((item) => {
                      const max = salesData.combinedPipelineValue || 1;
                      const pct = Math.round(((item.value ?? 0) / max) * 100);
                      return (
                        <div key={item.label}>
                          <div className="flex justify-between text-xs mb-1.5">
                            <span className="text-gray-400">{item.label}</span>
                            <span className="text-white font-bold">{fmtCurrency(item.value)}</span>
                          </div>
                          <div className="h-3 bg-white/[0.05] rounded-full overflow-hidden">
                            <div className={`h-full rounded-full bg-gradient-to-r ${item.color}`} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="bg-blue-500/8 border border-blue-500/15 rounded-xl p-3 text-center mt-2">
                    <p className="text-[10px] text-blue-400 uppercase tracking-wider">Total Forecast</p>
                    <p className="text-xl font-bold text-blue-200 mt-1">{fmtCurrency(salesData.combinedPipelineValue)}</p>
                  </div>
                </div>
              </ChartCard>

              <ChartCard title="Lead Conversion Stats" subtitle="Performance metrics">
                <div className="space-y-3">
                  {[
                    { label: "Total Leads",         value: fmt(salesData.totalLeads),                                   color: "text-white" },
                    { label: "Won Leads",            value: fmt(salesData.wonLeads),                                     color: "text-emerald-300" },
                    { label: "Conversion Rate",      value: `${salesData.leadConversionRate.toFixed(1)}%`,               color: "text-blue-300" },
                    { label: "Win Rate",             value: `${(salesData.winRatePercent ?? 0).toFixed(1)}%`,            color: "text-emerald-300" },
                    { label: "Opportunities Won",    value: fmt(salesData.wonOpportunitiesCount ?? 0),                   color: "text-blue-200" },
                    { label: "Opportunities Lost",   value: fmt(salesData.lostOpportunitiesCount ?? 0),                  color: "text-rose-300" },
                  ].map((row) => (
                    <div key={row.label} className="flex justify-between items-center py-1.5 border-b border-white/[0.04] last:border-0">
                      <span className="text-xs text-gray-500">{row.label}</span>
                      <span className={`text-sm font-bold ${row.color}`}>{row.value}</span>
                    </div>
                  ))}
                </div>
              </ChartCard>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            TAB 3 — REVENUE & FINANCE
        ══════════════════════════════════════════════════════════════ */}
        {!loading && activeTab === "finance" && financeData && (
          <div className="space-y-5">

            {/* KPI Cards */}
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
              <StatCard label="Invoiced Amount"       value={fmtK(financeData.totalInvoicedAmount)}   sub={`${financeData.issuedInvoices} Issued Invoices`}                           accent="default" icon={<FileText size={14} />} />
              <StatCard label="Paid / Collected"      value={fmtK(financeData.totalPaidAmount)}        sub={`${(financeData.invoicedVsCollectedRatio ?? 0).toFixed(1)}% Collection Rate`} accent="blue"    icon={<DollarSign size={14} />} trend="up" />
              <StatCard label="Outstanding"           value={fmtK(financeData.totalOutstandingAmount)} sub={`${financeData.overdueInvoices} Overdue Invoices`}                          accent="amber"   icon={<AlertCircle size={14} />} trend="down" />
              <StatCard label="Collection Rate"       value={`${(financeData.invoicedVsCollectedRatio ?? 0).toFixed(1)}%`} sub="Invoiced vs Collected"                               accent="emerald" icon={<TrendingUp size={14} />} trend="up" />
            </div>

            {/* Revenue waterfall bar */}
            <ChartCard title="Revenue Waterfall" subtitle="Invoiced → Collected → Outstanding breakdown">
              <div className="space-y-4">
                {[
                  { label: "Total Invoiced",       value: financeData.totalInvoicedAmount,   color: "from-blue-600 to-blue-500",     pct: 100 },
                  { label: "Collected (Paid)",      value: financeData.totalPaidAmount,        color: "from-emerald-600 to-emerald-500", pct: financeData.totalInvoicedAmount ? Math.round((financeData.totalPaidAmount / financeData.totalInvoicedAmount) * 100) : 0 },
                  { label: "Outstanding Receivable",value: financeData.totalOutstandingAmount, color: "from-amber-600 to-amber-500",    pct: financeData.totalInvoicedAmount ? Math.round((financeData.totalOutstandingAmount / financeData.totalInvoicedAmount) * 100) : 0 },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-4">
                    <span className="text-xs text-gray-400 w-40 shrink-0">{item.label}</span>
                    <div className="flex-1 h-5 bg-white/[0.04] rounded-lg overflow-hidden">
                      <div className={`h-full rounded-lg bg-gradient-to-r ${item.color} transition-all duration-700`} style={{ width: `${item.pct}%` }} />
                    </div>
                    <span className="text-sm font-bold text-white tabular-nums w-28 text-right">{fmtCurrency(item.value)}</span>
                    <span className="text-xs text-gray-600 w-10 text-right">{item.pct}%</span>
                  </div>
                ))}
              </div>
            </ChartCard>

            {/* Charts row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

              {/* Invoice Ageing */}
              <ChartCard title="Invoice Ageing Analysis" subtitle="Overdue buckets based on payment due date">
                <HBarChart
                  rows={[
                    { label: "0 – 30 Days Overdue",  value: financeData.ageing30DaysAmount    ?? 0, sub: fmtK(financeData.ageing30DaysAmount),     color: "from-amber-400 to-amber-300" },
                    { label: "31 – 60 Days Overdue", value: financeData.ageing60DaysAmount    ?? 0, sub: fmtK(financeData.ageing60DaysAmount),     color: "from-orange-500 to-orange-400" },
                    { label: "61+ Days Overdue",     value: financeData.ageing90DaysPlusAmount ?? 0, sub: fmtK(financeData.ageing90DaysPlusAmount), color: "from-rose-600 to-rose-500" },
                  ]}
                  valueLabel={fmtK}
                />
                <div className="mt-4 pt-4 border-t border-white/5">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-amber-500/8 rounded-xl p-3 text-center">
                      <p className="text-[10px] text-amber-400 uppercase tracking-wider">0-30 Days</p>
                      <p className="text-base font-bold text-amber-300 mt-1">{fmtK(financeData.ageing30DaysAmount)}</p>
                    </div>
                    <div className="bg-orange-500/8 rounded-xl p-3 text-center">
                      <p className="text-[10px] text-orange-400 uppercase tracking-wider">31-60 Days</p>
                      <p className="text-base font-bold text-orange-300 mt-1">{fmtK(financeData.ageing60DaysAmount)}</p>
                    </div>
                    <div className="bg-rose-500/8 rounded-xl p-3 text-center">
                      <p className="text-[10px] text-rose-400 uppercase tracking-wider">61+ Days</p>
                      <p className="text-base font-bold text-rose-300 mt-1">{fmtK(financeData.ageing90DaysPlusAmount)}</p>
                    </div>
                  </div>
                </div>
              </ChartCard>

              {/* Collection health donut */}
              <ChartCard title="Payment Collection Health" subtitle="Collected vs outstanding">
                <DonutChart
                  size={160}
                  thickness={26}
                  centerLabel={`${(financeData.invoicedVsCollectedRatio ?? 0).toFixed(0)}%`}
                  centerSub="Collected"
                  segments={[
                    { label: "Collected (Paid)",       value: financeData.totalPaidAmount        ?? 0, color: "#10b981" },
                    { label: "Outstanding",             value: financeData.totalOutstandingAmount ?? 0, color: "#f59e0b" },
                  ]}
                />
                <div className="mt-4 pt-4 border-t border-white/5">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-white/[0.03] rounded-xl p-3">
                      <p className="text-[10px] text-gray-500 uppercase tracking-wider">Total Invoiced</p>
                      <p className="text-base font-bold text-white mt-1">{fmtCurrency(financeData.totalInvoicedAmount)}</p>
                    </div>
                    <div className="bg-white/[0.03] rounded-xl p-3">
                      <p className="text-[10px] text-gray-500 uppercase tracking-wider">Overdue Count</p>
                      <p className="text-base font-bold text-rose-300 mt-1">{fmt(financeData.overdueInvoices)}</p>
                    </div>
                  </div>
                </div>
              </ChartCard>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            TAB 4 — PROJECT PORTFOLIO
        ══════════════════════════════════════════════════════════════ */}
        {!loading && activeTab === "projects" && projectData && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
              <StatCard label="Total Projects"       value={fmt(projectData.totalProjects)}                                           sub={`${projectData.activeProjects} Active`}                                                       accent="default" />
              <StatCard label="Resource Utilization" value={`${(projectData.utilizationRatePercent ?? 0).toFixed(1)}%`}               sub={`${projectData.allocatedResources ?? 0} Allocated / ${projectData.benchResources ?? 0} Bench`} accent="blue"    />
              <StatCard label="Change Requests"      value={fmt(projectData.totalChangeRequests)}                                      sub={`${projectData.pendingChangeRequests} Pending Approval`}                                     accent="amber"   />
              <StatCard label="Project Risks"        value={fmt(projectData.totalRisks)}                                              sub={`${projectData.criticalRisks} Critical · ${projectData.highRisks} High`}                     accent="rose"    />
            </div>
            <ChartCard title="Project Status Breakdown" subtitle="Distribution across all lifecycle stages">
              <HBarChart
                rows={[
                  { label: "Planning",    value: projectData.planningProjects   ?? 0, color: "from-gray-500 to-gray-400" },
                  { label: "In Progress", value: projectData.inProgressProjects ?? 0, color: "from-blue-500 to-blue-400" },
                  { label: "On Hold",     value: projectData.onHoldProjects     ?? 0, color: "from-amber-500 to-amber-400" },
                  { label: "Completed",   value: projectData.completedProjects  ?? 0, color: "from-emerald-500 to-emerald-400" },
                  { label: "Cancelled",   value: projectData.cancelledProjects  ?? 0, color: "from-rose-500 to-rose-400" },
                ]}
              />
            </ChartCard>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            TAB 5 — CONTRACT INTELLIGENCE
        ══════════════════════════════════════════════════════════════ */}
        {!loading && activeTab === "contract" && contractData && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
              <StatCard label="Total Agreements"   value={fmt(contractData.totalAgreements)} sub={`${contractData.activeAgreements} Active MSAs & SOWs`} accent="default" />
              <StatCard label="Expiring in 30 Days" value={fmt(contractData.expiringIn30Days)} sub="Requires Renewal Action"                              accent="amber"   trend="down" />
              <StatCard label="Expiring in 60 Days" value={fmt(contractData.expiringIn60Days)} sub="Review recommended"                                   accent="default" />
              <StatCard label="Expiring in 90 Days" value={fmt(contractData.expiringIn90Days)} sub="Monitor & plan renewals"                               accent="default" />
            </div>
            <ChartCard title="Contract Expiry Timeline" subtitle="Agreements expiring by horizon">
              <HBarChart
                rows={[
                  { label: "Expiring in 30 Days", value: contractData.expiringIn30Days, color: "from-rose-500 to-rose-400" },
                  { label: "Expiring in 60 Days", value: contractData.expiringIn60Days, color: "from-amber-500 to-amber-400" },
                  { label: "Expiring in 90 Days", value: contractData.expiringIn90Days, color: "from-sky-500 to-sky-400" },
                ]}
                max={Math.max(contractData.expiringIn90Days, 1)}
              />
            </ChartCard>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            TAB 6 — CUSTOMER HEALTH
        ══════════════════════════════════════════════════════════════ */}
        {!loading && activeTab === "customer-health" && healthData && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatCard label="Total Organizations"     value={fmt(healthData.totalOrganizations)}           sub={`${healthData.activeOrganizations} Active Orgs`}                              accent="default" />
              <StatCard label="At-Risk Organizations"   value={fmt(healthData.atRiskOrganizations)}           sub="Active High-Priority Ticket Orgs"                                             accent="rose"    trend="down" />
              <StatCard label="Orgs with Open Tickets"  value={fmt(healthData.organizationsWithOpenTickets)}  sub={`${healthData.averageTicketsPerOrganization.toFixed(1)} Tickets / Org Avg`}   accent="amber"   />
            </div>
            <ChartCard title="Customer Health Distribution" subtitle="Organization risk breakdown">
              <DonutChart
                size={160}
                thickness={26}
                centerLabel={fmt(healthData.totalOrganizations)}
                centerSub="Total Orgs"
                segments={[
                  { label: "Healthy (No Open Tickets)",  value: Math.max(0, healthData.activeOrganizations - healthData.organizationsWithOpenTickets), color: "#10b981" },
                  { label: "Has Open Tickets",            value: healthData.organizationsWithOpenTickets,                                               color: "#f59e0b" },
                  { label: "At Risk (High Priority)",     value: healthData.atRiskOrganizations,                                                        color: "#f43f5e" },
                ]}
              />
            </ChartCard>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            TAB 7 — SUPPORT OPERATIONS
        ══════════════════════════════════════════════════════════════ */}
        {!loading && activeTab === "support" && supportData && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
              <StatCard label="Total Tickets"        value={fmt(supportData.totalTickets)}                                 sub={`${supportData.openTickets} Open / ${supportData.inProgressTickets} In Progress`} accent="default" />
              <StatCard label="SLA Compliance"       value={`${(supportData.slaComplianceRatePercent ?? 0).toFixed(1)}%`} sub={`${supportData.slaBreachedTickets} Breached Tickets`}                              accent="blue"    trend="up" />
              <StatCard label="Avg Resolution Time"  value={`${(supportData.avgResolutionTimeHours ?? 0).toFixed(1)} hrs`} sub="From Ticket Creation"                                                              accent="default" />
              <StatCard label="Resolved & Closed"    value={fmt(supportData.resolvedTickets + supportData.closedTickets)} sub="Total closed out"                                                                   accent="emerald" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <ChartCard title="Ticket Status Breakdown" subtitle="Current status distribution">
                <DonutChart
                  size={150} thickness={24}
                  centerLabel={fmt(supportData.totalTickets)}
                  centerSub="Total"
                  segments={[
                    { label: "Open",        value: supportData.openTickets,                                  color: "#3b82f6" },
                    { label: "In Progress", value: supportData.inProgressTickets,                            color: "#8b5cf6" },
                    { label: "Resolved",    value: supportData.resolvedTickets,                              color: "#10b981" },
                    { label: "Closed",      value: supportData.closedTickets,                                color: "#6b7280" },
                  ]}
                />
              </ChartCard>
              <ChartCard title="SLA Performance" subtitle="Compliance vs breach analysis">
                <HBarChart
                  rows={[
                    { label: "SLA Compliant", value: supportData.totalTickets - supportData.slaBreachedTickets, color: "from-emerald-500 to-emerald-400" },
                    { label: "SLA Breached",  value: supportData.slaBreachedTickets,                            color: "from-rose-500 to-rose-400" },
                  ]}
                  max={supportData.totalTickets || 1}
                />
                <div className="mt-4 bg-blue-500/8 border border-blue-500/15 rounded-xl p-4 text-center">
                  <p className="text-[10px] text-blue-400 uppercase tracking-wider">Compliance Rate</p>
                  <p className="text-2xl font-bold text-blue-200 mt-1">{(supportData.slaComplianceRatePercent ?? 0).toFixed(1)}%</p>
                </div>
              </ChartCard>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            TAB 8 — AUDIT & SECURITY
        ══════════════════════════════════════════════════════════════ */}
        {!loading && activeTab === "audit" && auditData && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
              <StatCard label="Total Audit Logs"    value={fmt(auditData.totalAuditLogs)}      accent="default" icon={<ShieldCheck size={14} />} />
              <StatCard label="User Actions"         value={fmt(auditData.userActivityLogs)}     accent="blue"    />
              <StatCard label="Document Downloads"   value={fmt(auditData.documentDownloadLogs)} accent="default" />
              <StatCard label="Report Exports"       value={fmt(auditData.exportLogs)}           accent="amber"   />
            </div>
            <ChartCard title="Audit Activity Breakdown" subtitle="Distribution of logged system activities">
              <HBarChart
                rows={[
                  { label: "User Actions",        value: auditData.userActivityLogs,    color: "from-blue-500 to-blue-400" },
                  { label: "Document Downloads",  value: auditData.documentDownloadLogs, color: "from-violet-500 to-violet-400" },
                  { label: "Report Exports",      value: auditData.exportLogs,           color: "from-amber-500 to-amber-400" },
                ]}
                max={auditData.totalAuditLogs || 1}
              />
            </ChartCard>
          </div>
        )}

      </div>
    </DashboardLayout>
  );
};

export default ReportsPage;
