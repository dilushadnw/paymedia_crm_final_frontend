import { useEffect, useState } from "react";
import { getProjects, type ProjectSummaryResponse } from "../../../services/projectLifecycleService";
import { resourceService } from "../../../services/resourceService";
import type { ResourceAllocationResponse, ResourceProfileSummaryResponse } from "../../../types/resource";
import {
  Search,
  Plus,
  ArrowLeft,
  Trash2
} from "lucide-react";

export default function ProjectAllocationsTab() {
  const [projects, setProjects] = useState<ProjectSummaryResponse[]>([]);
  const [selectedProject, setSelectedProject] = useState<ProjectSummaryResponse | null>(null);
  const [allocations, setAllocations] = useState<ResourceAllocationResponse[]>([]);
  const [resources, setResources] = useState<ResourceProfileSummaryResponse[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadingAllocations, setLoadingAllocations] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    resourceId: "",
    roleName: "Developer",
    allocationPercentage: 100,
    allocationType: "HARD" as "HARD" | "SOFT",
    startDate: new Date().toISOString().split("T")[0],
    endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    overrideJustification: ""
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [savingAllocation, setSavingAllocation] = useState(false);

  useEffect(() => {
    fetchProjects();
    fetchResources();
  }, []);

  useEffect(() => {
    if (selectedProject) {
      fetchAllocations(selectedProject.id);
    }
  }, [selectedProject]);

  const fetchProjects = async () => {
    try {
      setLoadingProjects(true);
      const res = await getProjects(0, 100);
      setProjects(res.content || []);
    } catch (err) {
      console.error("Failed to load projects", err);
    } finally {
      setLoadingProjects(false);
    }
  };

  const fetchResources = async () => {
    try {
      const res = await resourceService.getAllProfiles();
      if (res.success && res.data) {
        setResources(res.data.content || []);
      }
    } catch (err) {
      console.error("Failed to load resource profiles", err);
    }
  };

  const fetchAllocations = async (projectId: string) => {
    try {
      setLoadingAllocations(true);
      const res = await resourceService.getAllocationsByProject(projectId);
      if (res.success && res.data) {
        setAllocations(res.data.content || []);
      }
    } catch (err) {
      console.error("Failed to load project allocations", err);
    } finally {
      setLoadingAllocations(false);
    }
  };

  const handleAllocate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;

    if (!formData.resourceId) {
      setFormError("Please select a resource.");
      return;
    }

    try {
      setSavingAllocation(true);
      setFormError(null);
      const payload = {
        projectId: selectedProject.id,
        resourceId: formData.resourceId,
        allocationPercentage: Number(formData.allocationPercentage),
        allocationType: formData.allocationType,
        startDate: formData.startDate,
        endDate: formData.endDate,
        roleName: formData.roleName,
        overrideJustification: formData.overrideJustification || "Allocated by Resource Manager",
        status: "ACTIVE"
      };

      const res = await resourceService.createAllocation(payload);
      if (res.success) {
        setIsModalOpen(false);
        // Reset form
        setFormData({
          resourceId: "",
          roleName: "Developer",
          allocationPercentage: 100,
          allocationType: "HARD",
          startDate: new Date().toISOString().split("T")[0],
          endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
          overrideJustification: ""
        });
        // Refresh allocations
        fetchAllocations(selectedProject.id);
      } else {
        setFormError(res.message || "Failed to create allocation");
      }
    } catch (err: any) {
      setFormError(err.response?.data?.message || err.message || "An error occurred");
    } finally {
      setSavingAllocation(false);
    }
  };

  const handleRelease = async (allocationId: string) => {
    if (!window.confirm("Are you sure you want to release this resource allocation?")) return;

    try {
      const res = await resourceService.releaseAllocation(allocationId, "Released by manager");
      if (res.success && selectedProject) {
        fetchAllocations(selectedProject.id);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || err.message || "Failed to release resource");
    }
  };

  const filteredProjects = projects.filter(
    (p) =>
      p.projectName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.projectNumber.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* ── PROJECTS LIST VIEW ── */}
      {!selectedProject ? (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white">Project Resource Allocation</h2>
              <p className="text-xs text-gray-400">Select a project to allocate people, adjust workloads, and view staffing capacity.</p>
            </div>
          </div>

          {/* Search bar */}
          <div className="flex items-center gap-4 bg-[#161922] p-4 rounded-xl border border-white/5">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Search projects by name or number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-[#0f1117] border border-white/10 rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Projects Table */}
          {loadingProjects ? (
            <div className="p-8 text-center text-gray-400">Loading projects list...</div>
          ) : (
            <div className="bg-[#161922] rounded-xl border border-white/5 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-300">
                  <thead className="bg-[#1e222d] text-xs uppercase text-gray-400 tracking-wider">
                    <tr>
                      <th className="px-6 py-4">Project Details</th>
                      <th className="px-6 py-4">Project Manager</th>
                      <th className="px-6 py-4">Client / Organization</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredProjects.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                          No projects matching the criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredProjects.map((proj) => (
                        <tr key={proj.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="px-6 py-4">
                            <div className="font-semibold text-white">{proj.projectName}</div>
                            <div className="text-xs text-blue-400 font-mono mt-0.5">{proj.projectNumber}</div>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-300">
                            {proj.projectManagerName || "Unassigned"}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-400">
                            {proj.organizationName || "N/A"}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase ${
                                proj.status === "ACTIVE"
                                  ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                                  : proj.status === "PLANNED"
                                  ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                                  : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                              }`}
                            >
                              {proj.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              onClick={() => setSelectedProject(proj)}
                              className="px-3.5 py-1.5 bg-blue-500/10 border border-blue-500/30 text-blue-400 hover:bg-blue-500 hover:text-white rounded-xl text-xs font-semibold transition-all"
                            >
                              Manage Allocations
                            </button>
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
      ) : (
        // ── PROJECT ALLOCATIONS DETAILS VIEW ──
        <div className="space-y-6">
          {/* Back button and title */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSelectedProject(null)}
              className="p-2 bg-white/5 hover:bg-white/10 rounded-xl text-gray-400 hover:text-white transition-all"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white">{selectedProject.projectName}</h2>
                <span className="text-xs bg-white/10 text-blue-400 font-mono px-2 py-0.5 rounded">
                  {selectedProject.projectNumber}
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-0.5">
                Client: {selectedProject.organizationName || "N/A"} • Manager: {selectedProject.projectManagerName || "Unassigned"}
              </p>
            </div>
          </div>

          {/* Allocation Header / Action */}
          <div className="flex justify-between items-center bg-[#161922] p-5 rounded-xl border border-white/5">
            <div>
              <h3 className="font-semibold text-white text-base">Project Resource Roster</h3>
              <p className="text-xs text-gray-400">Total active team members allocated for execution of milestones.</p>
            </div>
            <button
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white font-medium text-sm rounded-xl transition-all shadow-lg shadow-blue-500/20"
            >
              <Plus size={16} /> Allocate Resource
            </button>
          </div>

          {/* Allocations Table */}
          {loadingAllocations ? (
            <div className="p-8 text-center text-gray-400">Loading team list...</div>
          ) : (
            <div className="bg-[#161922] rounded-xl border border-white/5 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-300">
                  <thead className="bg-[#1e222d] text-xs uppercase text-gray-400 tracking-wider">
                    <tr>
                      <th className="px-6 py-4">Resource</th>
                      <th className="px-6 py-4">Role in Project</th>
                      <th className="px-6 py-4">Allocation %</th>
                      <th className="px-6 py-4">Type</th>
                      <th className="px-6 py-4">Duration</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {allocations.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                          No resources allocated to this project yet. Click &quot;Allocate Resource&quot; to add.
                        </td>
                      </tr>
                    ) : (
                      allocations.map((alloc) => (
                        <tr key={alloc.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="px-6 py-4">
                            <div className="font-semibold text-white">{alloc.resourceFullName || "N/A"}</div>
                            <div className="text-xs text-gray-400 font-mono mt-0.5">{alloc.employeeCode}</div>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-300 font-medium">
                            {alloc.roleName || "Project Member"}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <div className="w-20 bg-gray-800 rounded-full h-2 overflow-hidden">
                                <div
                                  className="h-full bg-blue-500"
                                  style={{ width: `${Math.min(100, alloc.allocationPercentage || 0)}%` }}
                                />
                              </div>
                              <span className="text-xs font-mono text-gray-300">
                                {alloc.allocationPercentage || 0}%
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                                alloc.allocationType === "HARD"
                                  ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                                  : "bg-blue-500/10 text-blue-400 border-blue-500/20"
                              }`}
                            >
                              {alloc.allocationType}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-xs text-gray-400">
                            <div>{alloc.startDate}</div>
                            <div className="text-[10px] text-gray-500">to {alloc.endDate}</div>
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                alloc.status === "ACTIVE"
                                  ? "bg-blue-500/10 text-blue-400 border-blue-500/20"
                                  : "bg-gray-500/10 text-gray-400 border-gray-500/20"
                              }`}
                            >
                              {alloc.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            {alloc.status === "ACTIVE" && (
                              <button
                                onClick={() => handleRelease(alloc.id)}
                                className="p-1.5 bg-rose-500/10 hover:bg-rose-500 hover:text-white border border-rose-500/20 text-rose-400 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1"
                                title="Release Resource"
                              >
                                <Trash2 size={13} />
                                <span className="sr-only sm:not-sr-only">Release</span>
                              </button>
                            )}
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
      )}

      {/* ── ALLOCATE RESOURCE MODAL ── */}
      {isModalOpen && selectedProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#161922] border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl p-6 relative">
            <h3 className="text-lg font-bold text-white mb-2">Allocate Resource</h3>
            <p className="text-xs text-gray-400 mb-6">
              Configure allocation parameters to staff this team member on {selectedProject.projectName}.
            </p>

            <form onSubmit={handleAllocate} className="space-y-4">
              {/* Resource dropdown */}
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                  Select Employee
                </label>
                <select
                  value={formData.resourceId}
                  onChange={(e) => setFormData({ ...formData, resourceId: e.target.value })}
                  className="w-full bg-[#0f1117] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                  required
                >
                  <option value="">-- Select Resource --</option>
                  {resources.map((res) => {
                    const isAllocatedHere = allocations.some((a) => a.resourceId === res.id && a.status === "ACTIVE");
                    const currentAlloc = res.currentAllocationPercentage || 0;
                    return (
                      <option key={res.id} value={res.id} disabled={isAllocatedHere}>
                        {res.userFullName} ({res.designationTitle || "Team Member"} - LKR {res.billingRate || 0}/hr){isAllocatedHere ? " [ALREADY ALLOCATED HERE]" : ` [Current Alloc: ${currentAlloc}%]`}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Role in Project & Allocation % */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                    Project Role
                  </label>
                  <input
                    type="text"
                    value={formData.roleName}
                    onChange={(e) => setFormData({ ...formData, roleName: e.target.value })}
                    className="w-full bg-[#0f1117] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                    placeholder="e.g. Developer, QA, Lead"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5 flex justify-between">
                    <span>Allocation %</span>
                    <span className="text-blue-400 font-mono">{formData.allocationPercentage}%</span>
                  </label>
                  <input
                    type="number"
                    min="10"
                    max="100"
                    step="5"
                    value={formData.allocationPercentage}
                    onChange={(e) => setFormData({ ...formData, allocationPercentage: Number(e.target.value) })}
                    className="w-full bg-[#0f1117] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
              </div>

              {/* Allocation Type & Start Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                    Allocation Type
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, allocationType: "HARD" })}
                      className={`flex-1 py-2 text-xs font-bold rounded-xl border transition-all ${
                        formData.allocationType === "HARD"
                          ? "bg-rose-500/10 border-rose-500 text-rose-400"
                          : "bg-white/5 border-white/5 text-gray-400 hover:text-white"
                      }`}
                    >
                      HARD
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, allocationType: "SOFT" })}
                      className={`flex-1 py-2 text-xs font-bold rounded-xl border transition-all ${
                        formData.allocationType === "SOFT"
                          ? "bg-blue-500/10 border-blue-500 text-blue-400"
                          : "bg-white/5 border-white/5 text-gray-400 hover:text-white"
                      }`}
                    >
                      SOFT
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full bg-[#0f1117] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
              </div>

              {/* End Date */}
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                  End Date
                </label>
                <input
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  className="w-full bg-[#0f1117] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              {/* Justification */}
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                  Allocation Justification
                </label>
                <textarea
                  value={formData.overrideJustification}
                  onChange={(e) => setFormData({ ...formData, overrideJustification: e.target.value })}
                  className="w-full bg-[#0f1117] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-blue-500 h-16 resize-none"
                  placeholder="Reasoning for this resource assignment..."
                />
              </div>

              {formError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-xl font-medium">
                  {formError}
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setFormError(null);
                  }}
                  className="px-4 py-2 text-xs font-bold text-gray-400 hover:text-white rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAllocation}
                  className="px-5 py-2 bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold rounded-xl transition-all shadow-lg"
                >
                  {savingAllocation ? "Allocating..." : "Confirm Allocation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
