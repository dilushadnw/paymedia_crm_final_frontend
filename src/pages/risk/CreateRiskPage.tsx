import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import { riskService } from "../../services/riskService";
import { getUsers } from "../../services/userService";
import { getProjects } from "../../services/projectLifecycleService";
import type { RiskCategory } from "../../types/risk";
import { ShieldAlert, ArrowLeft } from "lucide-react";

export default function CreateRiskPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<RiskCategory[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    categoryId: "",
    probability: "MEDIUM",
    impact: "MODERATE",
    ownerId: "",
    projectId: "",
    identificationDate: new Date().toISOString().split("T")[0],
    targetClosureDate: "",
  });

  useEffect(() => {
    fetchDropdowns();
  }, []);

  const fetchDropdowns = async () => {
    try {
      const [catRes, userRes, projRes] = await Promise.all([
        riskService.getCategories(),
        getUsers(),
        getProjects(),
      ]);

      if (catRes.success && catRes.data) setCategories(catRes.data);
      if (userRes && userRes.content) setUsers(userRes.content);
      if (projRes && projRes.content) setProjects(projRes.content);
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.categoryId) {
      setError("Title and Category are required.");
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const res = await riskService.createRisk(formData);
      if (res.success) {
        navigate("/risk-management");
      }
    } catch (err: any) {
      setError(err.message || "Failed to log new risk");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6 bg-[#0f1117] min-h-screen text-gray-100 max-w-4xl mx-auto">
        <button
          onClick={() => navigate("/risk-management")}
          className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={16} /> Back to Risk Register
        </button>

        <div className="bg-[#161922] p-6 rounded-xl border border-white/5 space-y-6">
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <ShieldAlert className="text-teal-400" size={22} /> Log New Project / Deal Risk
            </h1>
            <p className="text-xs text-gray-400 mt-1">
              Score is auto-calculated ($S = P \times I$) and priority assigned automatically.
            </p>
          </div>

          {error && (
            <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-sm flex items-center gap-2">
              <ShieldAlert size={16} /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1">Risk Title *</label>
              <input
                type="text"
                placeholder="e.g. Critical API integration performance bottleneck"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full bg-[#0f1117] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1">Description</label>
              <textarea
                rows={3}
                placeholder="Detailed description of risk exposure, triggers, and impact..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full bg-[#0f1117] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Risk Category *</label>
                <select
                  value={formData.categoryId}
                  onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                  className="w-full bg-[#0f1117] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                  required
                >
                  <option value="">-- Select Category --</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Probability *</label>
                <select
                  value={formData.probability}
                  onChange={(e) => setFormData({ ...formData, probability: e.target.value })}
                  className="w-full bg-[#0f1117] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                >
                  <option value="VERY_LOW">Very Low (1)</option>
                  <option value="LOW">Low (2)</option>
                  <option value="MEDIUM">Medium (3)</option>
                  <option value="HIGH">High (4)</option>
                  <option value="VERY_HIGH">Very High (5)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Impact *</label>
                <select
                  value={formData.impact}
                  onChange={(e) => setFormData({ ...formData, impact: e.target.value })}
                  className="w-full bg-[#0f1117] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                >
                  <option value="NEGLIGIBLE">Negligible (1)</option>
                  <option value="MINOR">Minor (2)</option>
                  <option value="MODERATE">Moderate (3)</option>
                  <option value="MAJOR">Major (4)</option>
                  <option value="SEVERE">Severe (5)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Risk Owner</label>
                <select
                  value={formData.ownerId}
                  onChange={(e) => setFormData({ ...formData, ownerId: e.target.value })}
                  className="w-full bg-[#0f1117] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                >
                  <option value="">-- Assign Owner --</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.fullName} ({u.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Target Project</label>
                <select
                  value={formData.projectId}
                  onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
                  className="w-full bg-[#0f1117] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                >
                  <option value="">-- Unassigned / General --</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.projectName} ({p.projectNumber})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-white/5">
              <button
                type="button"
                onClick={() => navigate("/risk-management")}
                className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm font-medium rounded-xl transition-all"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 bg-teal-500 hover:bg-teal-600 text-white text-sm font-medium rounded-xl transition-all shadow-lg shadow-teal-500/20 disabled:opacity-50"
              >
                {loading ? "Logging..." : "Log Risk"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
