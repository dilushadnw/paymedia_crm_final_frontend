import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import { resourceService } from "../../services/resourceService";
import type { ResourceProfileSummaryResponse } from "../../types/resource";
import { Plus, Search, UserCheck, ShieldAlert } from "lucide-react";

export default function ResourceListPage() {
  const [profiles, setProfiles] = useState<ResourceProfileSummaryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetchProfiles();
  }, []);

  const fetchProfiles = async () => {
    try {
      setLoading(true);
      const res = await resourceService.getAllProfiles();
      if (res.success && res.data) {
        setProfiles(res.data.content);
      }
    } catch (err: any) {
      setError(err.message || "Failed to load resource profiles");
    } finally {
      setLoading(false);
    }
  };

  const filtered = profiles.filter(
    (p) =>
      p.userFullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.employeeCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.departmentName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6 bg-[#0f1117] min-h-screen text-gray-100">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <UserCheck className="text-blue-400" size={24} /> Resource Management
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              Directory of employee resources, skills, capacity, and allocation status.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/capacity-planner"
              className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-200 rounded-xl text-sm font-medium transition-all"
            >
              Capacity Planner
            </Link>
            <Link
              to="/resources/new"
              className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white font-medium text-sm rounded-xl transition-all shadow-lg shadow-blue-500/20"
            >
              <Plus size={16} /> Register Resource
            </Link>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row items-center gap-4 bg-[#161922] p-4 rounded-xl border border-white/5">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search by name, code, or department..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[#0f1117] border border-white/10 rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="p-8 text-center text-gray-400">Loading resources...</div>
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
                    <th className="px-6 py-4">Employee</th>
                    <th className="px-6 py-4">Code</th>
                    <th className="px-6 py-4">Department</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Current Allocation</th>
                    <th className="px-6 py-4">Billing Rate</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                        No resource profiles found.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((item) => (
                      <tr key={item.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="px-6 py-4 font-medium text-white">
                          <Link to={`/resources/${item.id}`} className="hover:text-blue-400">
                            {item.userFullName || "N/A"}
                          </Link>
                          <div className="text-xs text-gray-400">{item.designationTitle || "Team Member"}</div>
                        </td>
                        <td className="px-6 py-4 font-mono text-xs text-blue-400">{item.employeeCode}</td>
                        <td className="px-6 py-4">{item.departmentName || "Unassigned"}</td>
                        <td className="px-6 py-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                              item.status === "ACTIVE"
                                ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                                : item.status === "BENCH"
                                ? "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20"
                                : "bg-gray-500/10 text-gray-400 border border-gray-500/20"
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-24 bg-gray-800 rounded-full h-2 overflow-hidden">
                              <div
                                className={`h-full ${
                                  (item.currentAllocationPercentage || 0) > 100
                                    ? "bg-red-500"
                                    : (item.currentAllocationPercentage || 0) >= 80
                                    ? "bg-blue-500"
                                    : "bg-yellow-500"
                                }`}
                                style={{ width: `${Math.min(100, item.currentAllocationPercentage || 0)}%` }}
                              />
                            </div>
                            <span className="text-xs font-mono text-gray-300">
                              {item.currentAllocationPercentage || 0}%
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 font-mono">LKR {item.billingRate || 0}/hr</td>
                        <td className="px-6 py-4 text-right">
                          <Link
                            to={`/resources/${item.id}`}
                            className="text-blue-400 hover:text-blue-300 text-xs font-medium"
                          >
                            View Profile →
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
    </DashboardLayout>
  );
}
