import { useEffect, useState } from "react";
import { riskService } from "../../../services/riskService";
import type { RiskResponse } from "../../../types/risk";
import { Clock, ShieldAlert } from "lucide-react";

export default function RiskReviewsTab() {
  const [risks, setRisks] = useState<RiskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await riskService.getAllRisks();
      if (res.success && res.data) setRisks(res.data.content);
    } catch (err: any) {
      setError(err.message || "Failed to load risk review log");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Clock className="text-teal-400" size={20} /> Periodic Risk Review Schedule
        </h2>
        <p className="text-xs text-gray-400 mt-1">Monitor upcoming review cycles, reviewer logs, and overdue reviews.</p>
      </div>

      {loading ? (
        <div className="p-8 text-center text-gray-400">Loading risk review schedule...</div>
      ) : error ? (
        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl flex items-center gap-2">
          <ShieldAlert size={18} /> {error}
        </div>
      ) : (
        <div className="bg-[#161922] rounded-xl border border-white/5 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-300">
              <thead className="bg-[#1e222d] text-xs uppercase text-gray-400 tracking-wider">
                <tr>
                  <th className="px-6 py-4">Risk Code</th>
                  <th className="px-6 py-4">Title</th>
                  <th className="px-6 py-4">Priority</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Owner</th>
                  <th className="px-6 py-4">Target Closure</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {risks.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                      No risk reviews logged.
                    </td>
                  </tr>
                ) : (
                  risks.map((item) => (
                    <tr key={item.id} className="hover:bg-white/[0.02]">
                      <td className="px-6 py-4 font-mono text-xs text-teal-400 font-bold">{item.riskCode}</td>
                      <td className="px-6 py-4 font-medium text-white">{item.title}</td>
                      <td className="px-6 py-4">
                        <span className="px-2 py-0.5 rounded text-xs font-bold bg-teal-500/10 text-teal-400">
                          {item.priority}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs">{item.status}</td>
                      <td className="px-6 py-4 text-xs">{item.ownerName || "Unassigned"}</td>
                      <td className="px-6 py-4 text-xs font-mono">{item.targetClosureDate || "N/A"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
