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
    : `LKR ${new Intl.NumberFormat("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(n)}`;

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
  return {
    startDate: formatDate(start),
    endDate: formatDate(end),
  };
};

const ReportsPage = () => {
  const [activeTab, setActiveTab] = useState<ReportTab>("sales");
  const [datePreset, setDatePreset] = useState<DateRangePreset>("all");
  const [customStartDate, setCustomStartDate] = useState<string>("");
  const [customEndDate, setCustomEndDate] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshed, setRefreshed] = useState<Date>(new Date());

  // Analytics State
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
    const { startDate, endDate } = datePreset === "custom" 
      ? { startDate: customStartDate || undefined, endDate: customEndDate || undefined }
      : getDateRange(datePreset);
    try {
      if (activeTab === "executive") {
        const res = await getDashboardStats(startDate, endDate);
        setExecData(res);
      } else if (activeTab === "sales") {
        const res = await getSalesAnalytics(startDate, endDate);
        setSalesData(res);
      } else if (activeTab === "finance") {
        const res = await getFinanceAnalytics(startDate, endDate);
        setFinanceData(res);
      } else if (activeTab === "projects") {
        const res = await getProjectAnalytics(startDate, endDate);
        setProjectData(res);
      } else if (activeTab === "contract") {
        const res = await getContractAnalytics(startDate, endDate);
        setContractData(res);
      } else if (activeTab === "customer-health") {
        const res = await getCustomerHealthAnalytics(startDate, endDate);
        setHealthData(res);
      } else if (activeTab === "support") {
        const res = await getSupportAnalytics(startDate, endDate);
        setSupportData(res);
      } else if (activeTab === "audit") {
        const res = await getAuditAnalytics(startDate, endDate);
        setAuditData(res);
      }
      setRefreshed(new Date());
    } catch (err: any) {
      if (err?.response?.status === 403) {
        setError("Access Denied: You do not have permission to view this role dashboard.");
      } else {
        setError("Failed to load server analytics data. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, [activeTab, datePreset, customStartDate, customEndDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleExcelExport = async () => {
    setExporting(true);
    try {
      await downloadReportExcel(activeTab);
    } catch (err: any) {
      if (err?.response?.status === 403) {
        alert("DLP Security Notice: Bulk export threshold exceeded or role permission required.");
      } else {
        alert("Failed to export Excel report.");
      }
    } finally {
      setExporting(false);
    }
  };

  return (
    <DashboardLayout pageTitle="Reports & Analytics">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* ── Header ── */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Reports & Analytics</h1>
            <p className="text-gray-500 text-sm mt-1">
              Server-aggregated real-time enterprise metrics & export engine
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-gray-600 text-xs hidden sm:block">
              Refreshed: {refreshed.toLocaleTimeString()}
            </span>
            <button
              onClick={loadData}
              disabled={loading}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition active:scale-[0.98]"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>
        </div>

        {/* ── Filters & Tabs Bar ── */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-[#15171e] p-3 border border-white/5 rounded-2xl">
          {/* Dashboard Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setActiveTab("executive")}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeTab === "executive"
                  ? "bg-blue-500 text-white shadow-md shadow-blue-500/20"
                  : "text-gray-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <PieChart size={14} /> CEO Executive
            </button>
            <button
              onClick={() => setActiveTab("sales")}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeTab === "sales"
                  ? "bg-blue-500 text-white shadow-md shadow-blue-500/20"
                  : "text-gray-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <TrendingUp size={14} /> Sales Pipeline
            </button>
            <button
              onClick={() => setActiveTab("finance")}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeTab === "finance"
                  ? "bg-blue-500 text-white shadow-md shadow-blue-500/20"
                  : "text-gray-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <DollarSign size={14} /> Revenue & Finance
            </button>
            <button
              onClick={() => setActiveTab("projects")}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeTab === "projects"
                  ? "bg-blue-500 text-white shadow-md shadow-blue-500/20"
                  : "text-gray-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Briefcase size={14} /> Project Portfolio
            </button>
            <button
              onClick={() => setActiveTab("contract")}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeTab === "contract"
                  ? "bg-blue-500 text-white shadow-md shadow-blue-500/20"
                  : "text-gray-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <FileText size={14} /> Contract Intelligence
            </button>
            <button
              onClick={() => setActiveTab("customer-health")}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeTab === "customer-health"
                  ? "bg-blue-500 text-white shadow-md shadow-blue-500/20"
                  : "text-gray-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Users size={14} /> Customer Health
            </button>
            <button
              onClick={() => setActiveTab("support")}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeTab === "support"
                  ? "bg-blue-500 text-white shadow-md shadow-blue-500/20"
                  : "text-gray-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Headphones size={14} /> Support Operations
            </button>
          </div>

          {/* Date Range Selector */}
          <div className="flex flex-col gap-2 shrink-0">
            <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl">
              <Calendar size={14} className="text-gray-400 ml-2 mr-1" />
              {(["all", "7d", "30d", "90d", "180d", "1y", "custom"] as DateRangePreset[]).map((p) => (
                <button
                  key={p}
                  onClick={() => setDatePreset(p)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                    datePreset === p
                      ? "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  {p === "all" ? "All Time" : p.toUpperCase()}
                </button>
              ))}
            </div>
            {datePreset === "custom" && (
              <div className="flex items-center gap-2 bg-white/5 p-1.5 rounded-xl text-xs">
                <span className="text-gray-400 ml-1">From:</span>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="bg-[#1e2028] text-white px-2 py-1 rounded border border-white/10 outline-none focus:border-blue-500"
                />
                <span className="text-gray-400">To:</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="bg-[#1e2028] text-white px-2 py-1 rounded border border-white/10 outline-none focus:border-blue-500"
                />
              </div>
            )}
          </div>
        </div>

        {/* ── Error Banner ── */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-4 flex items-center gap-3 text-red-400 text-sm">
            <AlertCircle size={18} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* ── Loading Skeleton ── */}
        {loading && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 animate-pulse">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-[#15171e] border border-white/5 rounded-2xl h-32" />
            ))}
          </div>
        )}

        {/* ── Tab 1: CEO Executive Dashboard ── */}
        {!loading && activeTab === "executive" && execData && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">Pipeline Value</p>
                <p className="text-3xl font-bold text-blue-400 mt-2">{fmtCurrency(execData.opportunityPipelineValue)}</p>
                <p className="text-xs text-gray-500 mt-1">{execData.activeOpportunities} Active Opportunities</p>
              </div>
              <div className="bg-[#15171e] border border-amber-500/20 bg-amber-500/10 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">Expiring Contracts (30d)</p>
                <p className="text-3xl font-bold text-amber-100 mt-2">{fmt(execData.expiringContracts30Days)}</p>
                <p className="text-xs text-amber-300/70 mt-1">Requires Executive Renewal</p>
              </div>
              <div className="bg-[#15171e] border border-rose-500/20 bg-rose-500/10 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-rose-400">Overdue Payments</p>
                <p className="text-3xl font-bold text-rose-100 mt-2">{fmtCurrency(execData.overdueInvoicesAmount)}</p>
                <p className="text-xs text-rose-300/70 mt-1">{fmt(execData.overdueInvoicesCount)} Overdue Invoices</p>
              </div>
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">At-Risk Accounts</p>
                <p className="text-3xl font-bold text-white mt-2">{fmt(execData.atRiskOrganizationsCount)}</p>
                <p className="text-xs text-gray-500 mt-1">Active High-Severity Ticket Orgs</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                <p className="text-xs text-gray-400">Active Delivery Projects</p>
                <p className="text-2xl font-bold text-white mt-1">{fmt(execData.activeProjectsCount)}</p>
              </div>
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                <p className="text-xs text-gray-400">Critical Project Risks</p>
                <p className="text-2xl font-bold text-rose-400 mt-1">{fmt(execData.criticalRisksCount)}</p>
              </div>
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                <p className="text-xs text-gray-400">Lead Conversion Rate</p>
                <p className="text-2xl font-bold text-blue-300 mt-1">{execData.leadConversionRate.toFixed(1)}%</p>
              </div>
            </div>
          </div>
        )}

        {/* ── Tab 2: Sales Pipeline ── */}
        {!loading && activeTab === "sales" && salesData && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">Total Leads</p>
                <p className="text-3xl font-bold text-white mt-2">{fmt(salesData.totalLeads)}</p>
                <p className="text-xs text-blue-400 mt-1">{salesData.wonLeads} Converted Won</p>
              </div>
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">Conversion Rate</p>
                <p className="text-3xl font-bold text-white mt-2">{salesData.leadConversionRate.toFixed(1)}%</p>
                <p className="text-xs text-gray-500 mt-1">Lead to Deal Ratio</p>
              </div>
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">Deal Win Rate</p>
                <p className="text-3xl font-bold text-blue-400 mt-2">{(salesData.winRatePercent ?? 0).toFixed(1)}%</p>
                <p className="text-xs text-gray-500 mt-1">{salesData.wonOpportunitiesCount ?? 0} Won / {salesData.lostOpportunitiesCount ?? 0} Lost</p>
              </div>
              <div className="bg-[#15171e] border border-blue-500/20 bg-blue-500/10 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-blue-400">Pipeline Value</p>
                <p className="text-3xl font-bold text-blue-100 mt-2">{fmtCurrency(salesData.pipelineValue)}</p>
                <p className="text-xs text-blue-300/70 mt-1">Active Deal Forecast</p>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {/* Leads by Stage */}
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-6 space-y-4">
                <h3 className="text-lg font-bold text-white">Leads Funnel by Stage</h3>
                <div className="space-y-3">
                  {Object.entries(salesData.leadsByStage || {}).map(([stage, count]) => {
                    const pct = salesData.totalLeads > 0 ? Math.round((count / salesData.totalLeads) * 100) : 0;
                    const stageVal = salesData.leadValueByStage?.[stage] || 0;
                    return (
                      <div key={stage}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-300">{humanize(stage)}</span>
                          <span className="text-gray-400">
                            {count} ({pct}%) <span className="ml-2 text-blue-300">{fmtCurrency(stageVal)}</span>
                          </span>
                        </div>
                        <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                          <div className="h-full bg-blue-500 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Opps by Stage */}
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-6 space-y-4">
                <h3 className="text-lg font-bold text-white">Opportunity Stage Distribution</h3>
                <div className="space-y-3">
                  {Object.entries(salesData.opportunitiesByStage || {}).map(([stage, count]) => {
                    const pct = salesData.totalOpportunities > 0 ? Math.round((count / salesData.totalOpportunities) * 100) : 0;
                    const stageVal = salesData.opportunityValueByStage?.[stage] || 0;
                    return (
                      <div key={stage}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-300">{humanize(stage)}</span>
                          <span className="text-gray-400">
                            {count} ({pct}%) <span className="ml-2 text-blue-300">{fmtCurrency(stageVal)}</span>
                          </span>
                        </div>
                        <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                          <div className="h-full bg-blue-500 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Value Aggregation */}
            <div className="bg-[#15171e] border border-white/5 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-4">Total Forecast Value</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white/5 rounded-xl p-4">
                  <p className="text-xs text-gray-400 uppercase tracking-wider font-semibold">Total Lead Value</p>
                  <p className="text-2xl font-bold text-white mt-2">{fmtCurrency(salesData.leadValue)}</p>
                </div>
                <div className="bg-white/5 rounded-xl p-4">
                  <p className="text-xs text-gray-400 uppercase tracking-wider font-semibold">Total Opportunity Value</p>
                  <p className="text-2xl font-bold text-blue-300 mt-2">{fmtCurrency(salesData.pipelineValue)}</p>
                </div>
                <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
                  <p className="text-xs text-blue-400 uppercase tracking-wider font-semibold">Combined Value</p>
                  <p className="text-2xl font-bold text-blue-100 mt-2">{fmtCurrency(salesData.combinedPipelineValue)}</p>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* ── Tab 3: Revenue & Finance ── */}
        {!loading && activeTab === "finance" && financeData && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">Invoiced Amount</p>
                <p className="text-3xl font-bold text-white mt-2">{fmtCurrency(financeData.totalInvoicedAmount)}</p>
                <p className="text-xs text-gray-500 mt-1">{financeData.issuedInvoices} Issued Invoices</p>
              </div>
              <div className="bg-[#15171e] border border-blue-500/20 bg-blue-500/10 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-blue-400">Paid Revenue</p>
                <p className="text-3xl font-bold text-blue-100 mt-2">{fmtCurrency(financeData.totalPaidAmount)}</p>
                <p className="text-xs text-blue-300/70 mt-1">{(financeData.invoicedVsCollectedRatio ?? 0).toFixed(1)}% Collection Rate</p>
              </div>
              <div className="bg-[#15171e] border border-amber-500/20 bg-amber-500/10 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">Outstanding Receivables</p>
                <p className="text-3xl font-bold text-amber-100 mt-2">{fmtCurrency(financeData.totalOutstandingAmount)}</p>
                <p className="text-xs text-amber-300/70 mt-1">{financeData.overdueInvoices} Overdue Invoices</p>
              </div>
            </div>

            <div className="bg-[#15171e] border border-white/5 rounded-2xl p-6 space-y-4">
              <h3 className="text-lg font-bold text-white">Invoice Ageing Analysis (Based on Due Date)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white/5 rounded-xl p-4">
                  <p className="text-xs text-gray-400">0 - 30 Days Overdue</p>
                  <p className="text-2xl font-bold text-amber-300 mt-1">{fmtCurrency(financeData.ageing30DaysAmount)}</p>
                </div>
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4">
                  <p className="text-xs text-amber-400">31 - 60 Days Overdue</p>
                  <p className="text-2xl font-bold text-amber-200 mt-1">{fmtCurrency(financeData.ageing60DaysAmount)}</p>
                </div>
                <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4">
                  <p className="text-xs text-rose-400">61+ Days Overdue</p>
                  <p className="text-2xl font-bold text-rose-200 mt-1">{fmtCurrency(financeData.ageing90DaysPlusAmount)}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Tab 4: Project Portfolio ── */}
        {!loading && activeTab === "projects" && projectData && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">Total Projects</p>
                <p className="text-3xl font-bold text-white mt-2">{fmt(projectData.totalProjects)}</p>
                <p className="text-xs text-blue-400 mt-1">{projectData.activeProjects} Active Projects</p>
              </div>
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">Resource Utilization</p>
                <p className="text-3xl font-bold text-blue-300 mt-2">{(projectData.utilizationRatePercent ?? 0).toFixed(1)}%</p>
                <p className="text-xs text-gray-500 mt-1">{projectData.allocatedResources ?? 0} Allocated / {projectData.benchResources ?? 0} Bench</p>
              </div>
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">Change Requests (CR)</p>
                <p className="text-3xl font-bold text-white mt-2">{fmt(projectData.totalChangeRequests)}</p>
                <p className="text-xs text-amber-400 mt-1">{projectData.pendingChangeRequests} Pending Approval</p>
              </div>
              <div className="bg-[#15171e] border border-rose-500/20 bg-rose-500/10 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-rose-400">Project Risks</p>
                <p className="text-3xl font-bold text-rose-100 mt-2">{fmt(projectData.totalRisks)}</p>
                <p className="text-xs text-rose-300/70 mt-1">{projectData.criticalRisks} Critical, {projectData.highRisks} High</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
              <div className="bg-white/5 rounded-xl p-4">
                <p className="text-xs text-gray-400">Planning</p>
                <p className="text-xl font-bold text-white mt-1">{projectData.planningProjects ?? 0}</p>
              </div>
              <div className="bg-white/5 rounded-xl p-4">
                <p className="text-xs text-gray-400">In Progress</p>
                <p className="text-xl font-bold text-blue-300 mt-1">{projectData.inProgressProjects ?? 0}</p>
              </div>
              <div className="bg-white/5 rounded-xl p-4">
                <p className="text-xs text-gray-400">On Hold</p>
                <p className="text-xl font-bold text-amber-300 mt-1">{projectData.onHoldProjects ?? 0}</p>
              </div>
              <div className="bg-white/5 rounded-xl p-4">
                <p className="text-xs text-gray-400">Completed</p>
                <p className="text-xl font-bold text-blue-300 mt-1">{projectData.completedProjectsByStatus ?? projectData.completedProjects ?? 0}</p>
              </div>
              <div className="bg-white/5 rounded-xl p-4">
                <p className="text-xs text-gray-400">Cancelled</p>
                <p className="text-xl font-bold text-rose-300 mt-1">{projectData.cancelledProjects ?? 0}</p>
              </div>
            </div>
          </div>
        )}

        {/* ── Tab 5: Contract Intelligence ── */}
        {!loading && activeTab === "contract" && contractData && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">Total Agreements</p>
                <p className="text-3xl font-bold text-white mt-2">{fmt(contractData.totalAgreements)}</p>
                <p className="text-xs text-gray-500 mt-1">{contractData.activeAgreements} Active MSAs & SOWs</p>
              </div>
              <div className="bg-[#15171e] border border-amber-500/20 bg-amber-500/10 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">Expiring in 30 Days</p>
                <p className="text-3xl font-bold text-amber-100 mt-2">{contractData.expiringIn30Days}</p>
                <p className="text-xs text-amber-300/70 mt-1">Requires Renewal Action</p>
              </div>
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">Expiring in 60 Days</p>
                <p className="text-3xl font-bold text-white mt-2">{contractData.expiringIn60Days}</p>
              </div>
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">Expiring in 90 Days</p>
                <p className="text-3xl font-bold text-white mt-2">{contractData.expiringIn90Days}</p>
              </div>
            </div>
          </div>
        )}

        {/* ── Tab 6: Customer Health ── */}
        {!loading && activeTab === "customer-health" && healthData && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">Total Customer Organizations</p>
                <p className="text-3xl font-bold text-white mt-2">{fmt(healthData.totalOrganizations)}</p>
                <p className="text-xs text-blue-400 mt-1">{healthData.activeOrganizations} Active Orgs</p>
              </div>
              <div className="bg-[#15171e] border border-rose-500/20 bg-rose-500/10 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-rose-400">At-Risk Organizations</p>
                <p className="text-3xl font-bold text-rose-100 mt-2">{fmt(healthData.atRiskOrganizations)}</p>
                <p className="text-xs text-rose-300/70 mt-1">Active High-Priority Ticket Orgs</p>
              </div>
              <div className="bg-[#15171e] border border-amber-500/20 bg-amber-500/10 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">Orgs with Open Tickets</p>
                <p className="text-3xl font-bold text-amber-100 mt-2">{fmt(healthData.organizationsWithOpenTickets)}</p>
                <p className="text-xs text-amber-300/70 mt-1">{healthData.averageTicketsPerOrganization.toFixed(1)} Tickets / Org Avg</p>
              </div>
            </div>
          </div>
        )}

        {/* ── Tab 7: Support Operations ── */}
        {!loading && activeTab === "support" && supportData && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">Total Tickets</p>
                <p className="text-3xl font-bold text-white mt-2">{fmt(supportData.totalTickets)}</p>
                <p className="text-xs text-blue-400 mt-1">{supportData.openTickets} Open / {supportData.inProgressTickets} In Progress</p>
              </div>
              <div className="bg-[#15171e] border border-blue-500/20 bg-blue-500/10 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-blue-400">SLA Compliance Rate</p>
                <p className="text-3xl font-bold text-blue-100 mt-2">{(supportData.slaComplianceRatePercent ?? 0).toFixed(1)}%</p>
                <p className="text-xs text-rose-400 mt-1">{supportData.slaBreachedTickets} Breached Tickets</p>
              </div>
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">Avg Resolution Time</p>
                <p className="text-3xl font-bold text-blue-300 mt-2">{(supportData.avgResolutionTimeHours ?? 0).toFixed(1)} hrs</p>
                <p className="text-xs text-gray-500 mt-1">From Ticket Creation</p>
              </div>
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">Resolved & Closed</p>
                <p className="text-3xl font-bold text-white mt-2">{fmt(supportData.resolvedTickets + supportData.closedTickets)}</p>
              </div>
            </div>
          </div>
        )}

        {/* ── Tab 8: Audit & Security ── */}
        {!loading && activeTab === "audit" && auditData && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">Total Audit Logs</p>
                <p className="text-3xl font-bold text-white mt-2">{fmt(auditData.totalAuditLogs)}</p>
              </div>
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">User Actions</p>
                <p className="text-3xl font-bold text-white mt-2">{fmt(auditData.userActivityLogs)}</p>
              </div>
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">Document Downloads</p>
                <p className="text-3xl font-bold text-white mt-2">{fmt(auditData.documentDownloadLogs)}</p>
              </div>
              <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">Report Exports</p>
                <p className="text-3xl font-bold text-white mt-2">{fmt(auditData.exportLogs)}</p>
              </div>
            </div>
          </div>
        )}

      </div>
    </DashboardLayout>
  );
};

export default ReportsPage;
