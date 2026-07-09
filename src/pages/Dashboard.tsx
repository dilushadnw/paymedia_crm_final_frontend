import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  BadgeDollarSign,
  BarChart3,
  Briefcase,
  Building2,
  Target,
  Users,
  TrendingUp,
} from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import { getDashboardStats, type DashboardStatsResponse } from "../services/dashboardService";
import { usePermissions } from "../hooks/usePermissions";
import { DASHBOARD_CARD_PERMISSIONS, PERMISSIONS } from "../config/routePermissions";

interface StatCardProps {
  label: string;
  value: string;
  change: string;
  positive: boolean;
  icon: ReactNode;
  accent: string;
  to?: string;
}

interface StageRowProps {
  label: string;
  count: number;
  share: number;
  accent: string;
}

const LEAD_STAGE_ORDER = [
  "NEW",
  "QUALIFIED",
  "IN_DISCUSSION",
  "PROPOSAL_SENT",
  "WON",
  "LOST",
  "DORMANT",
];

const OPPORTUNITY_STAGE_ORDER = [
  "QUALIFICATION",
  "PROPOSAL_IN_PROGRESS",
  "PROPOSAL_SENT",
  "NEGOTIATION",
  "CLOSED_WON",
  "CLOSED_LOST",
];

const accentMap: Record<string, string> = {
  teal: "bg-teal-500/15 text-teal-400",
  blue: "bg-blue-500/15 text-blue-400",
  violet: "bg-violet-500/15 text-violet-400",
  amber: "bg-amber-500/15 text-amber-400",
  rose: "bg-rose-500/15 text-rose-400",
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value >= 1000 ? 0 : 2,
  }).format(value);

const humanizeStage = (value: string) =>
  value
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");

const StatCard = ({ label, value, change, positive, icon, accent, to }: StatCardProps) => {
  const navigate = useNavigate();

  return (
    <button
      type="button"
      onClick={() => to && navigate(to)}
      disabled={!to}
      className={`text-left bg-[#15171e] border border-white/5 rounded-2xl p-5 flex flex-col gap-4 hover:border-white/10 transition-all duration-200 ${to ? "cursor-pointer active:scale-[0.99]" : "cursor-default"
        }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-gray-500 text-sm font-medium">{label}</span>
        <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${accentMap[accent]}`}>
          {icon}
        </span>
      </div>
      <div>
        <p className="text-white text-3xl font-bold tracking-tight">{value}</p>
        <div className="flex items-center gap-1 mt-1">
          {positive ? (
            <ArrowUpRight size={14} className="text-teal-400" />
          ) : (
            <ArrowDownRight size={14} className="text-rose-400" />
          )}
          <span className={`text-xs font-semibold ${positive ? "text-teal-400" : "text-rose-400"}`}>
            {change}
          </span>
          <span className="text-gray-600 text-xs ml-1">live dashboard</span>
        </div>
      </div>
    </button>
  );
};

const StageRow = ({ label, count, share, accent }: StageRowProps) => (
  <div>
    <div className="flex items-center justify-between mb-1.5">
      <span className="text-gray-300 text-sm">{label}</span>
      <div className="flex items-center gap-4">
        <span className="text-gray-500 text-xs">{count} records</span>
        <span className="text-white text-sm font-semibold w-16 text-right">{share}%</span>
      </div>
    </div>
    <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
      <div
        className={`h-full ${accent} rounded-full transition-all duration-500`}
        style={{ width: `${share}%` }}
      />
    </div>
  </div>
);

const Dashboard = () => {
  const { hasAnyPermission } = usePermissions();
  const canViewAnalytics = hasAnyPermission([PERMISSIONS.VIEW_ANALYTICS]);
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!canViewAnalytics) {
      setLoading(false);
      return;
    }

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

  const leadStageRows = stats
    ? LEAD_STAGE_ORDER.map((stage) => {
      const count = stats.leadsByStage?.[stage] ?? 0;
      const share = stats.totalLeads > 0 ? Math.round((count / stats.totalLeads) * 100) : 0;
      return {
        label: humanizeStage(stage),
        count,
        share,
        accent:
          stage === "WON"
            ? "bg-emerald-500"
            : stage === "LOST"
              ? "bg-rose-500"
              : stage === "DORMANT"
                ? "bg-amber-500"
                : "bg-teal-500",
      };
    })
    : [];

  const opportunityStageRows = stats
    ? OPPORTUNITY_STAGE_ORDER.map((stage) => {
      const count = stats.opportunitiesByStage?.[stage] ?? 0;
      const share = stats.totalOpportunities > 0 ? Math.round((count / stats.totalOpportunities) * 100) : 0;
      return {
        label: humanizeStage(stage),
        count,
        share,
        accent:
          stage === "CLOSED_WON"
            ? "bg-emerald-500"
            : stage === "CLOSED_LOST"
              ? "bg-rose-500"
              : stage === "NEGOTIATION"
                ? "bg-amber-500"
                : "bg-violet-500",
      };
    })
    : [];

  const cards: StatCardProps[] = stats
    ? [
      {
        label: "Organizations",
        value: String(stats.totalOrganizations),
        change: "Accounts in play",
        positive: true,
        icon: <Building2 size={20} />,
        accent: "blue",
        to: "/organizations",
      },
      {
        label: "Contacts",
        value: String(stats.totalContacts),
        change: "Stakeholders tracked",
        positive: true,
        icon: <Users size={20} />,
        accent: "teal",
        to: "/contacts",
      },
      {
        label: "Leads",
        value: String(stats.totalLeads),
        change: "Pipeline entries",
        positive: true,
        icon: <TrendingUp size={20} />,
        accent: "violet",
        to: "/leads",
      },
      {
        label: "Opportunities",
        value: String(stats.totalOpportunities),
        change: "Active deals",
        positive: true,
        icon: <Briefcase size={20} />,
        accent: "amber",
        to: "/opportunities",
      },
      {
        label: "Active Deals",
        value: String(stats.activeOpportunities),
        change: "Open opportunities",
        positive: true,
        icon: <Target size={20} />,
        accent: "rose",
        to: "/opportunities",
      },
    ].filter((card) => hasAnyPermission(DASHBOARD_CARD_PERMISSIONS[card.label] ?? []))
    : [];

  const showLeadFunnel = hasAnyPermission(DASHBOARD_CARD_PERMISSIONS.Leads);
  const showOpportunityPipeline = hasAnyPermission(DASHBOARD_CARD_PERMISSIONS.Opportunities);

  return (
    <DashboardLayout pageTitle="Dashboard">
      <div className="space-y-6">
        {!canViewAnalytics ? (
          <div className="bg-[#15171e] border border-white/5 rounded-2xl p-8 text-center">
            <h2 className="text-white text-xl font-semibold mb-2">Welcome</h2>
            <p className="text-gray-400 text-sm">
              Use the sidebar to navigate to the modules you have access to.
            </p>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-solid border-teal-500 border-r-transparent" />
          </div>
        ) : error ? (
          <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-2xl text-sm font-semibold">
            {error}
          </div>
        ) : stats ? (
          <>
            {cards.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
                {cards.map((card) => (
                  <StatCard key={card.label} {...card} />
                ))}
              </div>
            ) : null}

            {(showLeadFunnel || showOpportunityPipeline) && (
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                {showLeadFunnel ? (
                  <section className="xl:col-span-2 bg-[#15171e] border border-white/5 rounded-2xl p-5">
                    <div className="flex items-center justify-between mb-5">
                      <div>
                        <h2 className="text-white font-semibold">Lead Funnel</h2>
                        <p className="text-gray-500 text-xs mt-1">Live counts from the backend</p>
                      </div>
                      <span className="text-xs text-gray-500 bg-white/5 px-2.5 py-1 rounded-lg">
                        Conversion rate {stats.leadConversionRate.toFixed(1)}%
                      </span>
                    </div>
                    <div className="space-y-3">
                      {leadStageRows.map((stage) => (
                        <StageRow
                          key={stage.label}
                          label={stage.label}
                          count={stage.count}
                          share={stage.share}
                          accent={stage.accent}
                        />
                      ))}
                    </div>
                  </section>
                ) : null}

                {showLeadFunnel ? (
                  <section className="bg-[#15171e] border border-white/5 rounded-2xl p-5 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-white font-semibold">Executive Snapshot</h2>
                      <Activity size={15} className="text-gray-500" />
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                      <div className="rounded-2xl bg-white/5 p-4">
                        <p className="text-gray-500 text-xs font-semibold uppercase tracking-widest">Lead Conversion</p>
                        <p className="text-white text-3xl font-bold mt-2">{stats.leadConversionRate.toFixed(1)}%</p>
                      </div>
                      <div className="rounded-2xl bg-white/5 p-4">
                        <p className="text-gray-500 text-xs font-semibold uppercase tracking-widest">Pipeline Value</p>
                        <p className="text-white text-2xl font-bold mt-2">
                          {formatCurrency(Number(stats.opportunityPipelineValue ?? 0))}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-white/5 p-4">
                        <p className="text-gray-500 text-xs font-semibold uppercase tracking-widest">Active Opportunities</p>
                        <p className="text-white text-2xl font-bold mt-2">{stats.activeOpportunities}</p>
                      </div>
                    </div>
                  </section>
                ) : null}
              </div>
            )}

            {(showLeadFunnel || showOpportunityPipeline) && (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {showOpportunityPipeline ? (
                  <section className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                    <div className="flex items-center justify-between mb-5">
                      <div>
                        <h2 className="text-white font-semibold">Opportunity Pipeline</h2>
                        <p className="text-gray-500 text-xs mt-1">Stage distribution for current deals</p>
                      </div>
                      <BarChart3 size={15} className="text-gray-500" />
                    </div>
                    <div className="space-y-3">
                      {opportunityStageRows.map((stage) => (
                        <StageRow
                          key={stage.label}
                          label={stage.label}
                          count={stage.count}
                          share={stage.share}
                          accent={stage.accent}
                        />
                      ))}
                    </div>
                  </section>
                ) : null}

                {showLeadFunnel || showOpportunityPipeline ? (
                  <section className="bg-[#15171e] border border-white/5 rounded-2xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-5">
                        <h2 className="text-white font-semibold">Health Check</h2>
                        <BadgeDollarSign size={15} className="text-gray-500" />
                      </div>
                      <div className="space-y-3 text-sm text-gray-300">
                        <p>Organizations tracked: <span className="text-white font-semibold">{stats.totalOrganizations}</span></p>
                        <p>Contacts tracked: <span className="text-white font-semibold">{stats.totalContacts}</span></p>
                        <p>Leads tracked: <span className="text-white font-semibold">{stats.totalLeads}</span></p>
                        <p>Opportunities tracked: <span className="text-white font-semibold">{stats.totalOpportunities}</span></p>
                      </div>
                    </div>
                    <div className="mt-6 rounded-2xl border border-teal-500/20 bg-teal-500/10 p-4">
                      <p className="text-teal-300 text-sm font-semibold">Live data only</p>
                      <p className="text-teal-100/80 text-xs mt-1">
                        This dashboard now renders the backend aggregates directly, so there is no mock sales data in the UAT build.
                      </p>
                    </div>
                  </section>
                ) : null}
              </div>
            )}
          </>
        ) : null}
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
