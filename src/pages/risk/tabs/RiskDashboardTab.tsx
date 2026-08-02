import { useEffect, useState } from "react";
import { riskService } from "../../../services/riskService";
import type { RiskDashboardKpis } from "../../../types/risk";
import { ShieldAlert, AlertTriangle, CheckCircle2, Clock, Activity } from "lucide-react";

export default function RiskDashboardTab() {
  const [kpis, setKpis] = useState<RiskDashboardKpis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchKpis();
  }, []);

  const fetchKpis = async () => {
    try {
      setLoading(true);
      const res = await riskService.getDashboardKpis();
      if (res.success && res.data) setKpis(res.data);
    } catch (err: any) {
      setError(err.message || "Failed to load risk dashboard KPIs");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {loading ? (
        <div className="p-8 text-center text-gray-400">Loading risk dashboard KPIs...</div>
      ) : error ? (
        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl flex items-center gap-2">
          <ShieldAlert size={18} /> {error}
        </div>
      ) : kpis ? (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#161922] p-5 rounded-xl border border-white/5 space-y-2">
              <div className="text-xs font-semibold uppercase text-gray-400 flex items-center justify-between">
                <span>Total Logged Risks</span>
                <Activity size={16} className="text-teal-400" />
              </div>
              <div className="text-2xl font-bold text-white">{kpis.totalRisks}</div>
              <div className="text-xs text-gray-400">{kpis.openRisks} Active Open / {kpis.closedRisks} Closed</div>
            </div>

            <div className="bg-[#161922] p-5 rounded-xl border border-white/5 space-y-2">
              <div className="text-xs font-semibold uppercase text-gray-400 flex items-center justify-between">
                <span>Critical Risks</span>
                <AlertTriangle size={16} className="text-red-400" />
              </div>
              <div className="text-2xl font-bold text-red-400">{kpis.criticalRisks}</div>
              <div className="text-xs text-gray-400">Requires immediate PM executive action</div>
            </div>

            <div className="bg-[#161922] p-5 rounded-xl border border-white/5 space-y-2">
              <div className="text-xs font-semibold uppercase text-gray-400 flex items-center justify-between">
                <span>High & Mitigating</span>
                <Clock size={16} className="text-yellow-400" />
              </div>
              <div className="text-2xl font-bold text-yellow-400">{kpis.highRisks + kpis.mitigatingRisks}</div>
              <div className="text-xs text-gray-400">{kpis.mitigatingRisks} active mitigation plans</div>
            </div>

            <div className="bg-[#161922] p-5 rounded-xl border border-white/5 space-y-2">
              <div className="text-xs font-semibold uppercase text-gray-400 flex items-center justify-between">
                <span>Overdue Reviews</span>
                <CheckCircle2 size={16} className="text-blue-400" />
              </div>
              <div className="text-2xl font-bold text-blue-400">{kpis.overdueReviews}</div>
              <div className="text-xs text-gray-400">Reviews requiring periodic update</div>
            </div>
          </div>

          {/* Breakdown Grids */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#161922] p-6 rounded-xl border border-white/5 space-y-4">
              <h3 className="text-sm font-bold text-white">Risks by Category</h3>
              <div className="space-y-2">
                {Object.entries(kpis.risksByCategory).length === 0 ? (
                  <p className="text-xs text-gray-500">No category statistics available.</p>
                ) : (
                  Object.entries(kpis.risksByCategory).map(([cat, count]) => (
                    <div key={cat} className="flex justify-between items-center p-3 bg-[#0f1117] rounded-xl border border-white/5">
                      <span className="text-xs font-medium text-gray-300">{cat}</span>
                      <span className="text-xs font-mono font-bold text-teal-400">{count}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-[#161922] p-6 rounded-xl border border-white/5 space-y-4">
              <h3 className="text-sm font-bold text-white">Risks by Priority</h3>
              <div className="space-y-2">
                {Object.entries(kpis.risksByPriority).length === 0 ? (
                  <p className="text-xs text-gray-500">No priority statistics available.</p>
                ) : (
                  Object.entries(kpis.risksByPriority).map(([prio, count]) => (
                    <div key={prio} className="flex justify-between items-center p-3 bg-[#0f1117] rounded-xl border border-white/5">
                      <span className="text-xs font-medium text-gray-300">{prio}</span>
                      <span className="text-xs font-mono font-bold text-teal-400">{count}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
