import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { riskService } from "../../../services/riskService";
import type { RiskResponse, RiskHeatmapResponse, RiskCategory } from "../../../types/risk";
import { Plus, Search, ShieldAlert, Download, Layers } from "lucide-react";

export default function RiskRegisterTab() {
  const [risks, setRisks] = useState<RiskResponse[]>([]);
  const [heatmap, setHeatmap] = useState<RiskHeatmapResponse | null>(null);
  const [categories, setCategories] = useState<RiskCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [priorityFilter, setPriorityFilter] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [riskRes, heatmapRes, catRes] = await Promise.all([
        riskService.getAllRisks(),
        riskService.getHeatmapMatrix(),
        riskService.getCategories(),
      ]);

      if (riskRes.success && riskRes.data) setRisks(riskRes.data.content);
      if (heatmapRes.success && heatmapRes.data) setHeatmap(heatmapRes.data);
      if (catRes.success && catRes.data) setCategories(catRes.data);
    } catch (err: any) {
      setError(err.message || "Failed to load risk register");
    } finally {
      setLoading(false);
    }
  };

  const filtered = risks.filter((r) => {
    const matchesSearch =
      r.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.riskCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (r.ownerName && r.ownerName.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus = !statusFilter || r.status === statusFilter;
    const matchesPriority = !priorityFilter || r.priority === priorityFilter;
    const matchesCategory = !categoryFilter || r.categoryId === categoryFilter;

    return matchesSearch && matchesStatus && matchesPriority && matchesCategory;
  });

  return (
    <div className="space-y-6">
      {/* Header / Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white">Risk Register & Assessment Matrix</h2>
          <p className="text-xs text-gray-400">Identify, score, and track project risks ($S = P \times I$).</p>
        </div>
        <div className="flex items-center gap-3">
          <a
            href={riskService.exportCsvUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-xl text-sm font-medium transition-all"
          >
            <Download size={16} /> Export CSV
          </a>
          <Link
            to="/risks/new"
            className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white font-medium text-sm rounded-xl transition-all shadow-lg shadow-blue-500/20"
          >
            <Plus size={16} /> Log New Risk
          </Link>
        </div>
      </div>

      {/* 5x5 Heatmap Grid */}
      {heatmap && (
        <div className="bg-[#161922] p-5 rounded-xl border border-white/5 space-y-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Layers size={16} className="text-blue-400" /> 5x5 Risk Heatmap Matrix (Probability vs Impact)
          </h3>
          <div className="grid grid-cols-5 gap-1.5 pt-2">
            {heatmap.cells.map((cell) => {
              const score = cell.probabilityValue * cell.impactValue;
              const bgColor =
                score >= 20
                  ? "bg-red-500/20 border-red-500/40 text-red-300"
                  : score >= 12
                  ? "bg-orange-500/20 border-orange-500/40 text-orange-300"
                  : score >= 6
                  ? "bg-yellow-500/20 border-yellow-500/40 text-yellow-300"
                  : "bg-blue-500/10 border-blue-500/20 text-blue-300";

              return (
                <div
                  key={`${cell.probabilityValue}-${cell.impactValue}`}
                  className={`p-2.5 rounded-lg border text-center transition-all ${bgColor}`}
                >
                  <div className="text-[10px] font-mono opacity-60">P{cell.probabilityValue} × I{cell.impactValue}</div>
                  <div className="text-base font-bold mt-0.5">{cell.riskCount}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Search and Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-[#161922] p-4 rounded-xl border border-white/5">
        <div className="relative sm:col-span-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Search risk, code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#0f1117] border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-[#0f1117] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
        >
          <option value="">All Statuses</option>
          <option value="OPEN">Open</option>
          <option value="MITIGATING">Mitigating</option>
          <option value="ESCALATED">Escalated</option>
          <option value="CLOSED">Closed</option>
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="bg-[#0f1117] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
        >
          <option value="">All Priorities</option>
          <option value="CRITICAL">Critical</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="bg-[#0f1117] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Risks Table */}
      {loading ? (
        <div className="p-8 text-center text-gray-400">Loading risk register...</div>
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
                  <th className="px-6 py-4">Title & Category</th>
                  <th className="px-6 py-4">P × I</th>
                  <th className="px-6 py-4">Score & Priority</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Owner</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                      No risks found matching criteria.
                    </td>
                  </tr>
                ) : (
                  filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-6 py-4 font-mono text-xs text-blue-400 font-bold">{item.riskCode}</td>
                      <td className="px-6 py-4 font-medium text-white">
                        <Link to={`/risks/${item.id}`} className="hover:text-blue-400">
                          {item.title}
                        </Link>
                        <div className="text-xs text-gray-400">{item.categoryName || "General"}</div>
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-gray-300">
                        {item.probability} × {item.impact}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                            item.priority === "CRITICAL"
                              ? "bg-red-500/20 text-red-400 border border-red-500/30"
                              : item.priority === "HIGH"
                              ? "bg-orange-500/20 text-orange-400 border border-orange-500/30"
                              : item.priority === "MEDIUM"
                              ? "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30"
                              : "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                          }`}
                        >
                          Score: {item.score} ({item.priority})
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                            item.status === "OPEN"
                              ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                              : item.status === "MITIGATING"
                              ? "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20"
                              : item.status === "ESCALATED"
                              ? "bg-red-500/10 text-red-400 border border-red-500/20"
                              : "bg-gray-500/10 text-gray-400 border border-gray-500/20"
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-gray-300">{item.ownerName || "Unassigned"}</td>
                      <td className="px-6 py-4 text-right">
                        <Link to={`/risks/${item.id}`} className="text-blue-400 hover:text-blue-300 text-xs font-medium">
                          Details →
                        </Link>
                      </td>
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
