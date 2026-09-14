import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import { resourceService } from "../../services/resourceService";
import { getUsers } from "../../services/userService";
import { UserCheck, ShieldAlert, ArrowLeft } from "lucide-react";

export default function CreateResourcePage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    userId: "",
    employmentType: "FULL_TIME",
    status: "ACTIVE",
    costRate: 45,
    billingRate: 110,
    overtimeRate: 67.5,
    currency: "USD",
    isBillable: true,
    weeklyCapacityHours: 40,
    location: "Remote",
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await getUsers();
      if (res && res.content) {
        setUsers(res.content || []);
      }
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.userId) {
      setError("Please select a user");
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const res = await resourceService.createProfile(formData);
      if (res.success) {
        navigate("/resource-management");
      }
    } catch (err: any) {
      setError(err.message || "Failed to create resource profile");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6 bg-[#0f1117] min-h-screen text-gray-100 max-w-4xl mx-auto">
        <button
          onClick={() => navigate("/resource-management")}
          className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={16} /> Back to Resources
        </button>

        <div className="bg-[#161922] p-6 rounded-xl border border-white/5 space-y-6">
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <UserCheck className="text-blue-400" size={22} /> Register Employee Resource
            </h1>
            <p className="text-xs text-gray-400 mt-1">Create a new resource profile for PSA staffing & billing.</p>
          </div>

          {error && (
            <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-sm flex items-center gap-2">
              <ShieldAlert size={16} /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1">Target User *</label>
              <select
                value={formData.userId}
                onChange={(e) => setFormData({ ...formData, userId: e.target.value })}
                className="w-full bg-[#0f1117] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                required
              >
                <option value="">-- Select User --</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName} ({u.email})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Employment Type</label>
                <select
                  value={formData.employmentType}
                  onChange={(e) => setFormData({ ...formData, employmentType: e.target.value })}
                  className="w-full bg-[#0f1117] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="FULL_TIME">Full Time</option>
                  <option value="PART_TIME">Part Time</option>
                  <option value="CONTRACTOR">Contractor</option>
                  <option value="INTERN">Intern</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Weekly Capacity (Hours)</label>
                <input
                  type="number"
                  value={formData.weeklyCapacityHours}
                  onChange={(e) => setFormData({ ...formData, weeklyCapacityHours: Number(e.target.value) })}
                  className="w-full bg-[#0f1117] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Internal Cost Rate (LKR/hr)</label>
                <input
                  type="number"
                  value={formData.costRate}
                  onChange={(e) => setFormData({ ...formData, costRate: Number(e.target.value) })}
                  className="w-full bg-[#0f1117] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Customer Billing Rate (LKR/hr)</label>
                <input
                  type="number"
                  value={formData.billingRate}
                  onChange={(e) => setFormData({ ...formData, billingRate: Number(e.target.value) })}
                  className="w-full bg-[#0f1117] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-white/5">
              <button
                type="button"
                onClick={() => navigate("/resource-management")}
                className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm font-medium rounded-xl transition-all"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium rounded-xl transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50"
              >
                {loading ? "Creating..." : "Save Profile"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
