import { useEffect, useState } from "react";
import { riskService } from "../../../services/riskService";
import type { RiskResponse } from "../../../types/risk";
import { ShieldAlert, CheckCircle2 } from "lucide-react";

export default function MitigationPlansTab() {
  const [risks, setRisks] = useState<RiskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await riskService.getAllRisks({ status: "MITIGATING" });
      if (res.success && res.data) setRisks(res.data.content);
    } catch (err: any) {
      setError(err.message || "Failed to load active mitigation plans");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <CheckCircle2 className="text-blue-400" size={20} /> Active Mitigation Tracking
        </h2>
        <p className="text-xs text-gray-400 mt-1">Risks currently in MITIGATING status with active response plans.</p>
      </div>

      {loading ? (
        <div className="p-8 text-center text-gray-400">Loading active mitigation plans...</div>
      ) : error ? (
        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl flex items-center gap-2">
          <ShieldAlert size={18} /> {error}
        </div>
      ) : (
        <div className="space-y-4">
          {risks.length === 0 ? (
            <div className="p-8 text-center bg-[#161922] rounded-xl border border-white/5 text-gray-500 text-sm">
              No active risk mitigation plans in progress.
            </div>
          ) : (
            risks.map((item) => (
              <div key={item.id} className="bg-[#161922] p-5 rounded-xl border border-white/5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-bold text-blue-400">{item.riskCode}</span>
                    <span className="text-sm font-bold text-white">{item.title}</span>
                  </div>
                  <span className="px-2.5 py-1 bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 rounded-full text-xs font-medium">
                    MITIGATING
                  </span>
                </div>
                <div className="text-xs text-gray-400">{item.description || "No description provided."}</div>
                <div className="flex items-center justify-between text-xs text-gray-400 pt-2 border-t border-white/5">
                  <span>Owner: {item.ownerName || "Unassigned"}</span>
                  <span>Target Closure: {item.targetClosureDate || "N/A"}</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
