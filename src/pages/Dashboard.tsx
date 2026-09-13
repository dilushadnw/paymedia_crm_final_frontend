import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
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
import { usePermissions } from "../hooks/usePermissions";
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
      <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-semibold bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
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
  const canViewAnalytics = hasAnyPermission([PERMISSIONS.VIEW_ANALYTICS]);
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!canViewAnalytics) { setLoading(false); return; }
    const loadStats = async () => {
      setLoading(true);
      setError(null);
      try {
        setStats(await getDashboardStats());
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
        accentBar: "bg-teal-500",
        iconBg: "bg-teal-500/10 border border-teal-500/20",
        iconColor: "text-teal-400",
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
        accentBar: "bg-emerald-500",
        iconBg: "bg-emerald-500/10 border border-emerald-500/20",
        iconColor: "text-emerald-400",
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
            <div className="w-16 h-16 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center mx-auto mb-5">
              <Activity size={28} className="text-teal-400" />
            </div>
            <h2 className="text-white text-xl font-bold mb-2">Welcome to PayMedia CRM</h2>
            <p className="text-gray-500 text-sm max-w-xs mx-auto leading-relaxed">
              Use the sidebar to navigate to the modules you have access to.
            </p>
          </div>

        ) : loading ? (
          <div className="flex items-center justify-center h-72">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-solid border-teal-500 border-r-transparent" />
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
                  accentBar="bg-emerald-500"
                  iconBg="bg-emerald-500/10 border border-emerald-500/20"
                  iconColor="text-emerald-400"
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
          </>
        ) : null}
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;


