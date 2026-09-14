import { useEffect, useState } from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { resourceService } from "../../services/resourceService";
import type { CapacityOverviewResponse } from "../../types/resource";
import { Calendar, Users, ShieldAlert } from "lucide-react";

export default function CapacityPlannerPage() {
  const [data, setData] = useState<CapacityOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCapacity();
  }, []);

  const fetchCapacity = async () => {
    try {
      setLoading(true);
      const res = await resourceService.getCapacityOverview();
      if (res.success && res.data) {
        setData(res.data);
      }
    } catch (err: any) {
      setError(err.message || "Failed to load capacity overview");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6 bg-[#0f1117] min-h-screen text-gray-100">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Calendar className="text-blue-400" size={24} /> Capacity & Utilization Planner
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Departmental capacity breakdown, gross vs. allocated hours, and bench metrics.
          </p>
        </div>

        {loading ? (
          <div className="p-8 text-center text-gray-400">Calculating capacity metrics...</div>
        ) : error ? (
          <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl flex items-center gap-2">
            <ShieldAlert size={18} /> {error}
          </div>
        ) : data ? (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#161922] p-5 rounded-xl border border-white/5 space-y-2">
                <div className="text-xs font-semibold uppercase text-gray-400">Total Capacity (Gross)</div>
                <div className="text-2xl font-bold text-white">{data.grossCapacityHours} hrs/wk</div>
                <div className="text-xs text-gray-400">Across {data.totalResources} active resources</div>
              </div>

              <div className="bg-[#161922] p-5 rounded-xl border border-white/5 space-y-2">
                <div className="text-xs font-semibold uppercase text-gray-400">Allocated Capacity</div>
                <div className="text-2xl font-bold text-blue-400">{data.allocatedCapacityHours} hrs/wk</div>
                <div className="text-xs text-gray-400">{data.overallUtilizationPercentage}% Overall Utilization</div>
              </div>

              <div className="bg-[#161922] p-5 rounded-xl border border-white/5 space-y-2">
                <div className="text-xs font-semibold uppercase text-gray-400">Available Capacity</div>
                <div className="text-2xl font-bold text-blue-400">{data.availableCapacityHours} hrs/wk</div>
                <div className="text-xs text-gray-400">Unallocated available hours</div>
              </div>

              <div className="bg-[#161922] p-5 rounded-xl border border-white/5 space-y-2">
                <div className="text-xs font-semibold uppercase text-gray-400">Bench & Overallocated</div>
                <div className="text-2xl font-bold text-yellow-400 flex items-center gap-2">
                  <span>{data.benchResources} Bench</span>
                  <span className="text-xs text-red-400">({data.overallocatedResources} Over)</span>
                </div>
                <div className="text-xs text-gray-400">Idle resources requiring allocation</div>
              </div>
            </div>

            {/* Department Breakdown */}
            <div className="bg-[#161922] p-6 rounded-xl border border-white/5 space-y-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Users size={20} className="text-blue-400" /> Departmental Capacity Breakdown
              </h2>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-300">
                  <thead className="bg-[#1e222d] text-xs uppercase text-gray-400 tracking-wider">
                    <tr>
                      <th className="px-6 py-3">Department</th>
                      <th className="px-6 py-3">Resources</th>
                      <th className="px-6 py-3">Total Capacity</th>
                      <th className="px-6 py-3">Allocated Hours</th>
                      <th className="px-6 py-3">Available Hours</th>
                      <th className="px-6 py-3">Utilization</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {data.departmentBreakdown.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-6 text-center text-gray-500">
                          No department capacity records found.
                        </td>
                      </tr>
                    ) : (
                      data.departmentBreakdown.map((dept) => (
                        <tr key={dept.departmentId || dept.departmentCode} className="hover:bg-white/[0.02]">
                          <td className="px-6 py-4 font-medium text-white">{dept.departmentName}</td>
                          <td className="px-6 py-4">{dept.totalResources}</td>
                          <td className="px-6 py-4 font-mono">{dept.totalCapacityHours} hrs</td>
                          <td className="px-6 py-4 font-mono text-blue-400">{dept.allocatedHours} hrs</td>
                          <td className="px-6 py-4 font-mono text-blue-400">{dept.availableHours} hrs</td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <div className="w-20 bg-gray-800 rounded-full h-2 overflow-hidden">
                                <div
                                  className="h-full bg-blue-500"
                                  style={{ width: `${Math.min(100, dept.utilizationPercentage || 0)}%` }}
                                />
                              </div>
                              <span className="text-xs font-mono text-gray-300">{dept.utilizationPercentage}%</span>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </DashboardLayout>
  );
}
