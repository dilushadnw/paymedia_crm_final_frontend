import { useEffect, useState, useMemo, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import {
  Building2,
  Users,
  TrendingUp,
  Briefcase,
  Target,
  ArrowUpRight,
  Activity,
  Zap,
  CheckCircle2,
  BarChart3,
  AlertCircle,
  Clock,
  Sparkles,
} from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import { getDashboardStats, type DashboardStatsResponse } from "../services/dashboardService";
import { getOpportunities } from "../services/opportunityService";
import { usePermissions } from "../hooks/usePermissions";
import { useTheme } from "../context/ThemeContext";
import { DASHBOARD_CARD_PERMISSIONS, PERMISSIONS } from "../config/routePermissions";

// ─── Helpers ────────────────────────────────────────────────────────────────────
const formatCurrency = (value: number) =>
  `LKR ${new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: value >= 1000 ? 0 : 2,
  }).format(value)}`;

// ─── Stat Card Config ───────────────────────────────────────────────────────────
interface StatCardProps {
  label: string;
  value: string | number;
  subtitle: string;
  icon: ReactNode;
  accentBar: string;      // Top accent bar color class
  iconBg: string;         // Icon container background & border
  iconColor: string;      // Icon color class
  to?: string;
}

const StatCard = ({ label, value, subtitle, icon, accentBar, iconBg, iconColor, to }: StatCardProps) => {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => to && navigate(to)}
      disabled={!to}
      className={`group relative text-left rounded-2xl p-5 flex flex-col justify-between gap-5 transition-all duration-200
        bg-[#15171e] hover:bg-[#1a1d26] border border-white/5 hover:border-white/15 overflow-hidden
        hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/40 ${to ? "cursor-pointer" : "cursor-default"}
      `}
    >
      {/* Top accent strip */}
      <div className={`absolute top-0 left-0 right-0 h-1 ${accentBar} opacity-80 group-hover:opacity-100 transition-opacity`} />

      {/* Header: Icon + Arrow */}
      <div className="flex items-center justify-between">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconBg}`}>
          <span className={iconColor}>{icon}</span>
        </div>
        {to && (
          <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <ArrowUpRight size={14} className="text-gray-300" />
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="space-y-1">
        <p className="text-3xl font-extrabold text-white tracking-tight leading-none">{value}</p>
        <p className="text-xs font-bold uppercase tracking-wider text-gray-400 pt-1">{label}</p>
        <p className="text-[11px] text-gray-500 leading-relaxed font-normal">{subtitle}</p>
      </div>
    </button>
  );
};

// ─── KPI Hero Card ──────────────────────────────────────────────────────────────
const KpiHeroCard = ({
  label,
  value,
  subtitle,
  icon,
  accentBar,
  iconBg,
  iconColor,
}: {
  label: string;
  value: string | number;
  subtitle?: string;
  icon: ReactNode;
  accentBar: string;
  iconBg: string;
  iconColor: string;
}) => (
  <div className="relative rounded-2xl bg-[#15171e] border border-white/5 p-6 flex flex-col justify-between gap-5 overflow-hidden group hover:border-white/10 transition">
    {/* Top accent strip */}
    <div className={`absolute top-0 left-0 right-0 h-1 ${accentBar}`} />

    <div className="flex items-center justify-between">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${iconBg}`}>
        <span className={iconColor}>{icon}</span>
      </div>
      <span className="flex items-center gap-1 text-[11px] text-blue-400 font-semibold bg-blue-500/10 px-2.5 py-1 rounded-full border border-blue-500/20">
        <Sparkles size={12} /> Active
      </span>
    </div>

    <div>
      <p className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-1.5">{label}</p>
      <p className="text-white text-3xl font-extrabold tracking-tight leading-none">{value}</p>
      {subtitle && <p className="text-gray-500 text-xs mt-2">{subtitle}</p>}
    </div>
  </div>
);

// ─── Divider Label ──────────────────────────────────────────────────────────────
const SectionLabel = ({ label }: { label: string }) => (
  <div className="flex items-center gap-3">
    <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest shrink-0">{label}</p>
    <div className="flex-1 h-px bg-white/5" />
  </div>
);

// ─── Dashboard Component ────────────────────────────────────────────────────────
const Dashboard = () => {
  const { hasAnyPermission } = usePermissions();
  const { isDark } = useTheme();
  const canViewAnalytics = hasAnyPermission([PERMISSIONS.VIEW_ANALYTICS]);
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [dealsByOrg, setDealsByOrg] = useState<{ name: string; value: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!canViewAnalytics) { setLoading(false); return; }
    const loadStats = async () => {
      setLoading(true);
      setError(null);
      try {
        const [statsData, oppsData] = await Promise.all([
          getDashboardStats(),
          getOpportunities(0, 500)
        ]);
        setStats(statsData);

        // Group all opportunities by organization (all stages) to show top 5 by total deal value
        const allDeals = oppsData.content.filter((o) => o.organizationName);
        const grouped = allDeals.reduce((acc, curr) => {
          const org = curr.organizationName!;
          acc[org] = (acc[org] || 0) + (curr.targetValue || 0);
          return acc;
        }, {} as Record<string, number>);

        const sortedDeals = Object.entries(grouped)
          .map(([name, value]) => ({ name, value }))
          .sort((a, b) => b.value - a.value)
          .slice(0, 5); // top 5 organizations
        
        setDealsByOrg(sortedDeals);

      } catch {
        setError("Failed to load dashboard statistics.");
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, [canViewAnalytics]);

  const statCards: StatCardProps[] = stats
    ? [
      {
        label: "Organizations",
        value: stats.totalOrganizations,
        subtitle: "Active client accounts in the system",
        icon: <Building2 size={20} />,
        accentBar: "bg-sky-500",
        iconBg: "bg-sky-500/10 border border-sky-500/20",
        iconColor: "text-sky-400",
        to: "/organizations",
      },
      {
        label: "Contacts",
        value: stats.totalContacts,
        subtitle: "Stakeholders and points of contact",
        icon: <Users size={20} />,
        accentBar: "bg-blue-500",
        iconBg: "bg-blue-500/10 border border-blue-500/20",
        iconColor: "text-blue-400",
        to: "/contacts",
      },
      {
        label: "Leads",
        value: stats.totalLeads,
        subtitle: "Entries across all pipeline stages",
        icon: <TrendingUp size={20} />,
        accentBar: "bg-indigo-500",
        iconBg: "bg-indigo-500/10 border border-indigo-500/20",
        iconColor: "text-indigo-400",
        to: "/leads",
      },
      {
        label: "Opportunities",
        value: stats.totalOpportunities,
        subtitle: "Deals in the opportunity pipeline",
        icon: <Briefcase size={20} />,
        accentBar: "bg-amber-500",
        iconBg: "bg-amber-500/10 border border-amber-500/20",
        iconColor: "text-amber-400",
        to: "/opportunities",
      },
      {
        label: "Active Deals",
        value: stats.activeOpportunities,
        subtitle: "Open opportunities currently in play",
        icon: <Target size={20} />,
        accentBar: "bg-blue-500",
        iconBg: "bg-blue-500/10 border border-blue-500/20",
        iconColor: "text-blue-400",
        to: "/opportunities",
      },
    ].filter((card) => hasAnyPermission(DASHBOARD_CARD_PERMISSIONS[card.label] ?? []))
    : [];

  return (
    <DashboardLayout pageTitle="Dashboard">
      <div className="space-y-8 max-w-7xl mx-auto">

        {/* ── No-access state ── */}
        {!canViewAnalytics ? (
          <div className="bg-[#15171e] border border-white/5 rounded-2xl p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mx-auto mb-5">
              <Activity size={28} className="text-blue-400" />
            </div>
            <h2 className="text-white text-xl font-bold mb-2">Welcome to PayMedia CRM</h2>
            <p className="text-gray-500 text-sm max-w-xs mx-auto leading-relaxed">
              Use the sidebar to navigate to the modules you have access to.
            </p>
          </div>

        ) : loading ? (
          <div className="flex items-center justify-center h-72">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-solid border-blue-500 border-r-transparent" />
          </div>

        ) : error ? (
          <div className="flex items-center gap-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-2xl text-sm">
            <AlertCircle size={16} />
            {error}
          </div>

        ) : stats ? (
          <>
            {/* ── Section: Module Overview ── */}
            {statCards.length > 0 && (
              <div className="space-y-4">
                <SectionLabel label="Module Overview" />
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
                  {statCards.map((card) => (
                    <StatCard key={card.label} {...card} />
                  ))}
                </div>
              </div>
            )}



            {/* ── Section: Key Metrics ── */}
            <div className="space-y-4">
              <SectionLabel label="Key Metrics" />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <KpiHeroCard
                  label="Lead Conversion Rate"
                  value={`${stats.leadConversionRate.toFixed(1)}%`}
                  subtitle="Percentage of qualified leads converted"
                  icon={<CheckCircle2 size={22} />}
                  accentBar="bg-blue-500"
                  iconBg="bg-blue-500/10 border border-blue-500/20"
                  iconColor="text-blue-400"
                />
                <KpiHeroCard
                  label="Pipeline Value"
                  value={formatCurrency(Number(stats.opportunityPipelineValue ?? 0))}
                  subtitle="Total weighted value of open opportunities"
                  icon={<Zap size={22} />}
                  accentBar="bg-amber-500"
                  iconBg="bg-amber-500/10 border border-amber-500/20"
                  iconColor="text-amber-400"
                />
                <KpiHeroCard
                  label="Active Opportunities"
                  value={stats.activeOpportunities}
                  subtitle="Deals currently progressing in funnel"
                  icon={<BarChart3 size={22} />}
                  accentBar="bg-indigo-500"
                  iconBg="bg-indigo-500/10 border border-indigo-500/20"
                  iconColor="text-indigo-400"
                />
              </div>
            </div>

            {/* ── Section: Active Deals by Organization ── */}
            {dealsByOrg.length > 0 && (
              <div className="space-y-4">
                <SectionLabel label="Top Organizations by Deal Value" />
                <div className={`relative rounded-2xl overflow-hidden shadow-xl border ${
                  isDark ? "bg-[#15171e] border-white/5" : "bg-white border-gray-200"
                }`}>
                  {/* Header */}
                  <div className={`flex items-center justify-between px-6 pt-6 pb-4 border-b ${
                    isDark ? "border-white/5" : "border-gray-100"
                  }`}>
                    <div>
                      <p className={`font-bold text-base ${isDark ? "text-white" : "text-gray-900"}`}>Pipeline by Organization</p>
                      <p className={`text-xs mt-0.5 ${isDark ? "text-gray-500" : "text-gray-400"}`}>Total deal value across top 5 accounts</p>
                    </div>
                    <span className="flex items-center gap-1.5 text-[11px] text-emerald-500 font-semibold bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Live
                    </span>
                  </div>
                  {/* Chart */}
                  <div className="px-6 pb-6 pt-4 h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={dealsByOrg}
                        layout="vertical"
                        margin={{ top: 4, right: 40, left: 10, bottom: 4 }}
                      >
                        <defs>
                          <linearGradient id="dealBarGradient" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#10b981" stopOpacity={0.9} />
                            <stop offset="100%" stopColor="#34d399" stopOpacity={0.7} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke={isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.06)"}
                          horizontal={false}
                        />
                        <XAxis
                          type="number"
                          stroke={isDark ? "#4b5563" : "#d1d5db"}
                          fontSize={11}
                          tickLine={false}
                          axisLine={false}
                          tickFormatter={(v) => `LKR ${(v / 1000).toFixed(0)}k`}
                          tick={{ fill: isDark ? "#6b7280" : "#9ca3af" }}
                        />
                        <YAxis
                          dataKey="name"
                          type="category"
                          stroke={isDark ? "#4b5563" : "#d1d5db"}
                          fontSize={12}
                          tickLine={false}
                          axisLine={false}
                          width={130}
                          tick={{ fill: isDark ? "#d1d5db" : "#374151", fontWeight: 600 }}
                        />
                        <Tooltip
                          formatter={(value: number) => [formatCurrency(value), "Pipeline Value"]}
                          contentStyle={{
                            backgroundColor: isDark ? "#1a1d26" : "#ffffff",
                            borderColor: "rgba(16,185,129,0.2)",
                            borderRadius: "14px",
                            color: isDark ? "#fff" : "#111",
                            boxShadow: "0 8px 32px rgba(0,0,0,0.15)",
                            fontSize: "13px",
                          }}
                          itemStyle={{ color: "#10b981", fontWeight: "bold" }}
                          labelStyle={{ color: isDark ? "#9ca3af" : "#6b7280", marginBottom: "4px" }}
                          cursor={{ fill: "rgba(16,185,129,0.04)" }}
                        />
                        <Bar dataKey="value" fill="url(#dealBarGradient)" radius={[0, 8, 8, 0]} barSize={28} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : null}
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;


