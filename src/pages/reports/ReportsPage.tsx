import { useEffect, useState, useMemo, useCallback } from "react";
import {
  BarChart3,
  TrendingUp,
  Target,
  Building2,
  Users,
  Briefcase,
  DollarSign,
  Percent,
  ArrowUpRight,
  RefreshCw,
  AlertCircle,
  Calendar,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { getDashboardStats, type DashboardStatsResponse } from "../../services/dashboardService";
import { getLeads, type LeadResponse } from "../../services/leadService";
import { getOpportunities, type OpportunityResponse } from "../../services/opportunityService";

// ─── Types ────────────────────────────────────────────────────────────────────

type PeriodKey = "7d" | "30d" | "90d" | "180d" | "1y" | "all" | "custom";

interface Period {
  key: PeriodKey;
  label: string;
  days: number | null;   // null = all time / custom
}

const PERIODS: Period[] = [
  { key: "7d",   label: "Last 7 Days",   days: 7   },
  { key: "30d",  label: "Last 30 Days",  days: 30  },
  { key: "90d",  label: "Last 3 Months", days: 90  },
  { key: "180d", label: "Last 6 Months", days: 180 },
  { key: "1y",   label: "This Year",     days: 365 },
  { key: "all",  label: "All Time",      days: null },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

const fmt = (n: number) => new Intl.NumberFormat("en-US").format(n);
const fmtCurrency = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", maximumFractionDigits: 0,
  }).format(n);
const humanize = (s: string) =>
  s.split("_").map((p) => p.charAt(0) + p.slice(1).toLowerCase()).join(" ");

const cutoffDate = (days: number | null): Date | null => {
  if (days === null) return null;
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(0, 0, 0, 0);
  return d;
};

const inPeriod = (
  isoDate: string,
  cutoff: Date | null,
  customStart?: Date | null,
  customEnd?: Date | null
) => {
  const d = new Date(isoDate);
  if (customStart && customEnd) {
    return d >= customStart && d <= customEnd;
  }
  if (!cutoff) return true;
  return d >= cutoff;
};

// ─── Lead / Opp computed stats ────────────────────────────────────────────────

interface ComputedLeadStats {
  total: number;
  won: number;
  lost: number;
  hot: number;
  warm: number;
  cold: number;
  newLeads: number;
  byStage: Record<string, number>;
}

interface ComputedOppStats {
  total: number;
  active: number;
  pipelineValue: number;
  closedWon: number;
  closedLost: number;
  byStage: Record<string, number>;
}

function computeLeadStats(leads: LeadResponse[]): ComputedLeadStats {
  const byStage: Record<string, number> = {};
  let won = 0, lost = 0, hot = 0, warm = 0, cold = 0, newLeads = 0;
  for (const l of leads) {
    byStage[l.leadStage] = (byStage[l.leadStage] ?? 0) + 1;
    if (l.leadStage === "WON")  won++;
    if (l.leadStage === "LOST") lost++;
    if (l.leadStage === "NEW")  newLeads++;
    if (l.score === "HOT")  hot++;
    if (l.score === "WARM") warm++;
    if (l.score === "COLD") cold++;
  }
  return { total: leads.length, won, lost, hot, warm, cold, newLeads, byStage };
}

function computeOppStats(opps: OpportunityResponse[]): ComputedOppStats {
  const CLOSED = ["CLOSED_WON", "CLOSED_LOST"];
  const byStage: Record<string, number> = {};
  let active = 0, pipelineValue = 0, closedWon = 0, closedLost = 0;
  for (const o of opps) {
    byStage[o.stage] = (byStage[o.stage] ?? 0) + 1;
    if (!CLOSED.includes(o.stage)) {
      active++;
      pipelineValue += Number(o.targetValue ?? 0);
    }
    if (o.stage === "CLOSED_WON")  closedWon++;
    if (o.stage === "CLOSED_LOST") closedLost++;
  }
  return { total: opps.length, active, pipelineValue, closedWon, closedLost, byStage };
}

// ─── Sub-components ───────────────────────────────────────────────────────────

interface KpiCardProps {
  label: string;
  value: string;
  sub?: string;
  icon: React.ReactNode;
  accent?: boolean;
}
const KpiCard = ({ label, value, sub, icon, accent }: KpiCardProps) => (
  <div className={`rounded-2xl p-5 border flex flex-col gap-3 ${
    accent ? "bg-teal-500/10 border-teal-500/20" : "bg-[#15171e] border-white/5"
  }`}>
    <div className="flex items-center justify-between">
      <p className={`text-xs font-semibold uppercase tracking-widest ${accent ? "text-teal-400" : "text-gray-500"}`}>
        {label}
      </p>
      <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${
        accent ? "bg-teal-500/20 text-teal-300" : "bg-white/5 text-gray-400"
      }`}>
        {icon}
      </span>
    </div>
    <p className={`text-3xl font-bold ${accent ? "text-teal-100" : "text-white"}`}>{value}</p>
    {sub && <p className={`text-xs ${accent ? "text-teal-300/70" : "text-gray-500"}`}>{sub}</p>}
  </div>
);

interface FunnelBarProps { label: string; count: number; total: number; rank: number; }
const FunnelBar = ({ label, count, total, rank }: FunnelBarProps) => {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  const bar = rank === 0 ? "bg-teal-500" : rank === 1 ? "bg-teal-400" : rank === 2 ? "bg-teal-300/70" : "bg-white/25";
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-gray-300 text-sm">{label}</span>
        <div className="flex items-center gap-4">
          <span className="text-gray-500 text-xs">{fmt(count)} records</span>
          <span className="text-white text-sm font-semibold w-12 text-right">{pct}%</span>
        </div>
      </div>
      <div className="h-2 bg-white/5 rounded-full overflow-hidden">
        <div className={`h-full ${bar} rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

interface ScoreBarProps { label: string; count: number; total: number; }
const ScoreBar = ({ label, count, total }: ScoreBarProps) => {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="flex items-center gap-4">
      <span className="text-gray-400 text-sm w-12 shrink-0">{label}</span>
      <div className="flex-1 h-3 bg-white/5 rounded-full overflow-hidden">
        <div className="h-full bg-teal-500 rounded-full transition-all duration-700" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-white text-sm font-semibold w-12 text-right">{fmt(count)}</span>
    </div>
  );
};

// ─── Skeleton ────────────────────────────────────────────────────────────────

const Skeleton = () => (
  <div className="space-y-6 animate-pulse">
    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="bg-[#15171e] border border-white/5 rounded-2xl h-28" />
      ))}
    </div>
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <div className="bg-[#15171e] border border-white/5 rounded-2xl h-64" />
      <div className="bg-[#15171e] border border-white/5 rounded-2xl h-64" />
    </div>
  </div>
);

// ─── Stage Orders ─────────────────────────────────────────────────────────────

const LEAD_STAGE_ORDER  = ["NEW","QUALIFIED","IN_DISCUSSION","PROPOSAL_SENT","WON","LOST","DORMANT"];
const OPP_STAGE_ORDER   = ["QUALIFICATION","PROPOSAL_IN_PROGRESS","PROPOSAL_SENT","NEGOTIATION","CLOSED_WON","CLOSED_LOST"];

// ─── Main Page ────────────────────────────────────────────────────────────────

const ReportsPage = () => {
  const [period, setPeriod]         = useState<PeriodKey>("all");
  const [customStart, setCustomStart] = useState("");   // "YYYY-MM-DD"
  const [customEnd, setCustomEnd]     = useState("");   // "YYYY-MM-DD"
  const [appliedStart, setAppliedStart] = useState<Date | null>(null);
  const [appliedEnd, setAppliedEnd]     = useState<Date | null>(null);
  const [allLeads, setAllLeads]   = useState<LeadResponse[]>([]);
  const [allOpps, setAllOpps]     = useState<OpportunityResponse[]>([]);
  const [globalStats, setGlobal]  = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState<string | null>(null);
  const [refreshed, setRefreshed] = useState<Date>(new Date());

  const handleApplyCustom = () => {
    if (!customStart || !customEnd) return;
    const start = new Date(customStart);
    start.setHours(0, 0, 0, 0);
    const end = new Date(customEnd);
    end.setHours(23, 59, 59, 999);
    setAppliedStart(start);
    setAppliedEnd(end);
    setPeriod("custom");
  };

  const handlePresetClick = (key: PeriodKey) => {
    setPeriod(key);
    setAppliedStart(null);
    setAppliedEnd(null);
    setCustomStart("");
    setCustomEnd("");
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dashData, leadsData, oppsData] = await Promise.all([
        getDashboardStats(),
        getLeads(0, 10000),
        getOpportunities(0, 10000),
      ]);
      setGlobal(dashData);
      setAllLeads(leadsData.content);
      setAllOpps(oppsData.content);
      setRefreshed(new Date());
    } catch {
      setError("Failed to load analytics data. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Filtered slices (client-side) ─────────────────────────────────────────
  const isCustom  = period === "custom";
  const isAllTime = period === "all" && !isCustom;
  const selectedPeriod = PERIODS.find((p) => p.key === (isCustom ? "all" : period))!;
  const cutoff = useMemo(
    () => isCustom ? null : cutoffDate(selectedPeriod.days),
    [isCustom, selectedPeriod]
  );

  const filteredLeads = useMemo(
    () => allLeads.filter((l) => inPeriod(l.createdAt, cutoff, appliedStart, appliedEnd)),
    [allLeads, cutoff, appliedStart, appliedEnd]
  );
  const filteredOpps = useMemo(
    () => allOpps.filter((o) => inPeriod(o.createdAt, cutoff, appliedStart, appliedEnd)),
    [allOpps, cutoff, appliedStart, appliedEnd]
  );

  const leadStats = useMemo(() => computeLeadStats(filteredLeads), [filteredLeads]);
  const oppStats  = useMemo(() => computeOppStats(filteredOpps),   [filteredOpps]);

  const leadConversionRate =
    leadStats.total > 0 ? ((leadStats.won / leadStats.total) * 100).toFixed(1) : "0.0";
  const avgDealSize =
    oppStats.total > 0 ? fmtCurrency(oppStats.pipelineValue / oppStats.total) : "—";

  return (
    <DashboardLayout pageTitle="Reports & Analytics">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* ── Header ── */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Reports & Analytics</h1>
            <p className="text-gray-500 text-sm mt-1">
              Live metrics across your entire CRM pipeline
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-gray-600 text-xs hidden sm:block">
              Refreshed: {refreshed.toLocaleTimeString()}
            </span>
            <button
              onClick={load}
              disabled={loading}
              className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition active:scale-[0.98]"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>
        </div>

        {/* ── Time Period Filter ── */}
        <div className="bg-[#15171e] border border-white/5 rounded-2xl p-4 space-y-3">

          {/* ── Preset pills ── */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 text-gray-500 mr-1">
              <Calendar size={15} />
              <span className="text-xs font-semibold uppercase tracking-widest">Time Period</span>
            </div>
            {PERIODS.map((p) => (
              <button
                key={p.key}
                onClick={() => handlePresetClick(p.key)}
                className={`
                  px-4 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150
                  ${period === p.key && !isCustom
                    ? "bg-teal-500 text-white shadow-md shadow-teal-500/20"
                    : "bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white border border-white/5"
                  }
                `}
              >
                {p.label}
              </button>
            ))}
            {/* Custom Range toggle pill */}
            <button
              onClick={() => setPeriod("custom")}
              className={`
                px-4 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150
                ${isCustom
                  ? "bg-teal-500 text-white shadow-md shadow-teal-500/20"
                  : "bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white border border-white/5"
                }
              `}
            >
              Custom Range
            </button>

            {/* Record count badge */}
            {(!isAllTime || isCustom) && (
              <span className="ml-auto text-xs text-teal-400 font-semibold whitespace-nowrap">
                {fmt(filteredLeads.length)} leads · {fmt(filteredOpps.length)} opps
              </span>
            )}
          </div>

          {/* ── Custom date inputs (visible only when Custom Range selected) ── */}
          {isCustom && (
            <div className="flex flex-wrap items-end gap-3 pt-1 border-t border-white/5">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-semibold uppercase tracking-widest text-gray-500">
                  Start Date
                </label>
                <input
                  type="date"
                  value={customStart}
                  max={customEnd || undefined}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="
                    bg-[#1e2028] border border-white/10 rounded-xl px-3 py-2
                    text-sm text-white placeholder-gray-600
                    focus:outline-none focus:border-teal-500/60 focus:ring-2 focus:ring-teal-500/15
                    transition-all cursor-pointer
                    [color-scheme:dark]
                  "
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-semibold uppercase tracking-widest text-gray-500">
                  End Date
                </label>
                <input
                  type="date"
                  value={customEnd}
                  min={customStart || undefined}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="
                    bg-[#1e2028] border border-white/10 rounded-xl px-3 py-2
                    text-sm text-white placeholder-gray-600
                    focus:outline-none focus:border-teal-500/60 focus:ring-2 focus:ring-teal-500/15
                    transition-all cursor-pointer
                    [color-scheme:dark]
                  "
                />
              </div>
              <button
                onClick={handleApplyCustom}
                disabled={!customStart || !customEnd}
                className="
                  px-5 py-2 rounded-xl text-sm font-semibold
                  bg-teal-600 hover:bg-teal-500 text-white
                  disabled:opacity-40 disabled:cursor-not-allowed
                  transition-all active:scale-[0.98]
                "
              >
                Apply Range
              </button>
              {appliedStart && appliedEnd && (
                <span className="text-xs text-teal-300 self-center">
                  {appliedStart.toLocaleDateString()} → {appliedEnd.toLocaleDateString()}
                </span>
              )}
            </div>
          )}
        </div>

        {/* ── Error ── */}
        {error && (
          <div className="flex items-center gap-3 bg-white/5 border border-white/10 text-gray-300 p-4 rounded-2xl text-sm">
            <AlertCircle size={16} className="text-teal-400 shrink-0" />
            {error}
          </div>
        )}

        {/* ── Loading ── */}
        {loading && !allLeads.length && <Skeleton />}

        {!loading && (
          <>
            {/* ── KPI Row ── */}
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
              <KpiCard
                label="Organizations"
                value={fmt(globalStats?.totalOrganizations ?? 0)}
                sub="Active accounts"
                icon={<Building2 size={18} />}
              />
              <KpiCard
                label="Contacts"
                value={fmt(globalStats?.totalContacts ?? 0)}
                sub="Stakeholders"
                icon={<Users size={18} />}
              />
              <KpiCard
                label="Leads"
                value={fmt(leadStats.total)}
                sub={`${leadStats.newLeads} new in period`}
                icon={<TrendingUp size={18} />}
              />
              <KpiCard
                label="Opportunities"
                value={fmt(oppStats.total)}
                sub={`${oppStats.active} active`}
                icon={<Briefcase size={18} />}
              />
              <KpiCard
                label="Pipeline Value"
                value={fmtCurrency(oppStats.pipelineValue)}
                sub="Active deals USD"
                icon={<DollarSign size={18} />}
                accent
              />
            </div>

            {/* ── Metric Row ── */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <KpiCard
                label="Conversion Rate"
                value={`${leadConversionRate}%`}
                sub="Leads → Won"
                icon={<Percent size={18} />}
                accent
              />
              <KpiCard
                label="Active Deals"
                value={fmt(oppStats.active)}
                sub="Open opportunities"
                icon={<Target size={18} />}
              />
              <KpiCard
                label="Won Leads"
                value={fmt(leadStats.won)}
                sub={`${leadStats.lost} lost in period`}
                icon={<ArrowUpRight size={18} />}
              />
            </div>

            {/* ── Funnels Row ── */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">

              {/* Lead Stage Funnel */}
              <section className="bg-[#15171e] border border-white/5 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-white font-semibold">Lead Stage Funnel</h2>
                    <p className="text-gray-500 text-xs mt-1">
                      {fmt(leadStats.total)} leads · {selectedPeriod.label}
                    </p>
                  </div>
                  <span className="text-xs text-gray-500 bg-white/5 px-2.5 py-1 rounded-lg flex items-center gap-1.5">
                    <TrendingUp size={12} /> Live
                  </span>
                </div>
                <div className="space-y-4">
                  {LEAD_STAGE_ORDER.map((stage, i) => (
                    <FunnelBar
                      key={stage}
                      label={humanize(stage)}
                      count={leadStats.byStage[stage] ?? 0}
                      total={leadStats.total}
                      rank={i}
                    />
                  ))}
                </div>
              </section>

              {/* Opportunity Pipeline Funnel */}
              <section className="bg-[#15171e] border border-white/5 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-white font-semibold">Opportunity Pipeline</h2>
                    <p className="text-gray-500 text-xs mt-1">
                      {fmt(oppStats.total)} opportunities · {selectedPeriod.label}
                    </p>
                  </div>
                  <span className="text-xs text-gray-500 bg-white/5 px-2.5 py-1 rounded-lg flex items-center gap-1.5">
                    <BarChart3 size={12} /> Live
                  </span>
                </div>
                <div className="space-y-4">
                  {OPP_STAGE_ORDER.map((stage, i) => (
                    <FunnelBar
                      key={stage}
                      label={humanize(stage)}
                      count={oppStats.byStage[stage] ?? 0}
                      total={oppStats.total}
                      rank={i}
                    />
                  ))}
                </div>
              </section>
            </div>

            {/* ── Score + Summary Row ── */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">

              {/* Lead Score Distribution */}
              <section className="bg-[#15171e] border border-white/5 rounded-2xl p-6">
                <h2 className="text-white font-semibold mb-1">Lead Score Distribution</h2>
                <p className="text-gray-500 text-xs mb-6">By temperature · {selectedPeriod.label}</p>
                <div className="space-y-5">
                  <ScoreBar label="HOT"  count={leadStats.hot}  total={leadStats.total} />
                  <ScoreBar label="WARM" count={leadStats.warm} total={leadStats.total} />
                  <ScoreBar label="COLD" count={leadStats.cold} total={leadStats.total} />
                </div>
                <div className="mt-6 pt-4 border-t border-white/5 flex justify-between text-xs text-gray-500">
                  <span>Total scored leads</span>
                  <span className="text-white font-semibold">{fmt(leadStats.total)}</span>
                </div>
              </section>

              {/* Executive Summary */}
              <section className="xl:col-span-2 bg-[#15171e] border border-white/5 rounded-2xl p-6">
                <h2 className="text-white font-semibold mb-1">Executive Summary</h2>
                <p className="text-gray-500 text-xs mb-6">Key KPIs · {selectedPeriod.label}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-white/[0.03] rounded-xl p-4 border border-white/5">
                    <p className="text-gray-500 text-xs font-semibold uppercase tracking-widest mb-2">Lead Win Rate</p>
                    <p className="text-white text-2xl font-bold">{leadConversionRate}%</p>
                    <p className="text-gray-600 text-xs mt-1">{leadStats.won} won / {leadStats.total} total</p>
                  </div>
                  <div className="bg-white/[0.03] rounded-xl p-4 border border-white/5">
                    <p className="text-gray-500 text-xs font-semibold uppercase tracking-widest mb-2">Avg Deal Size</p>
                    <p className="text-white text-2xl font-bold">{avgDealSize}</p>
                    <p className="text-gray-600 text-xs mt-1">pipeline value ÷ opportunities</p>
                  </div>
                  <div className="bg-teal-500/10 rounded-xl p-4 border border-teal-500/20">
                    <p className="text-teal-400 text-xs font-semibold uppercase tracking-widest mb-2">Closed Won</p>
                    <p className="text-teal-100 text-2xl font-bold">{fmt(oppStats.closedWon)}</p>
                    <p className="text-teal-400/60 text-xs mt-1">opportunities closed successfully</p>
                  </div>
                  <div className="bg-white/[0.03] rounded-xl p-4 border border-white/5">
                    <p className="text-gray-500 text-xs font-semibold uppercase tracking-widest mb-2">Closed Lost</p>
                    <p className="text-white text-2xl font-bold">{fmt(oppStats.closedLost)}</p>
                    <p className="text-gray-600 text-xs mt-1">opportunities not converted</p>
                  </div>
                </div>
              </section>
            </div>

            {/* ── Footer ── */}
            <div className="text-center text-xs text-gray-600 pb-2">
              Data is fetched live from the PayMedia CRM backend.
              {isCustom && appliedStart && appliedEnd
                ? ` Showing records from ${appliedStart.toLocaleDateString()} to ${appliedEnd.toLocaleDateString()}.`
                : !isAllTime
                  ? ` Showing records created within the last ${selectedPeriod.days} days.`
                  : " Showing all records."
              }
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ReportsPage;
