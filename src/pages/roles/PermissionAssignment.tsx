import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Shield, ArrowLeft, Save, X, CheckSquare, Square, CheckCircle, Info } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  getPermissions,
  getRoleDetails,
  updateRolePermissions,
  type PermissionResponse,
} from "../../services/roleService";

const PermissionAssignment = () => {
  const { roleName } = useParams<{ roleName: string }>();
  const navigate = useNavigate();

  const [permissions, setPermissions] = useState<PermissionResponse[]>([]);
  const [assignedIds, setAssignedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);

  useEffect(() => {
    const loadData = async () => {
      if (!roleName) return;
      try {
        setLoading(true);
        const [allPerms, roleDetails] = await Promise.all([
          getPermissions(),
          getRoleDetails(roleName),
        ]);
        setPermissions(allPerms);
        setAssignedIds(new Set(roleDetails.permissions.map((p) => p.id)));
      } catch (err: any) {
        setError(err.message || "Failed to load permissions configuration");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [roleName]);

  const handleToggle = (id: string) => {
    setAssignedIds((prev) => {
      const updated = new Set(prev);
      if (updated.has(id)) {
        updated.delete(id);
      } else {
        updated.add(id);
      }
      return updated;
    });
  };

  const handleSelectAll = () => {
    setAssignedIds(new Set(permissions.map((p) => p.id)));
  };

  const handleClearAll = () => {
    setAssignedIds(new Set());
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleName) return;
    try {
      setSaving(true);
      setError(null);
      await updateRolePermissions(roleName, Array.from(assignedIds));
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        navigate(`/roles/${roleName}`);
      }, 1500);
    } catch (err: any) {
      setError(err.message || "Failed to save permission modifications");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout pageTitle={`Manage Permissions: ${roleName}`}>
      <div className="max-w-4xl space-y-6">
        {/* Back Link */}
        <Link
          to={`/roles/${roleName}`}
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={16} />
          Back to Role Details
        </Link>

        {/* Loading States */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}

        {/* Status Alerts */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl text-sm">
            {error}
          </div>
        )}

        {success && (
          <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-2xl text-sm animate-pulse">
            <CheckCircle size={18} />
            Permissions updated successfully! Redirecting...
          </div>
        )}

        {/* Form Container */}
        {!loading && roleName && (
          <form onSubmit={handleSave} className="space-y-6">
            <div className="p-6 rounded-2xl bg-[#15171e]/60 border border-white/5 space-y-6">
              {/* Header Actions */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/5">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Shield className="text-teal-400" size={18} />
                    Map Permissions to Role
                  </h3>
                  <p className="text-gray-500 text-xs mt-1">
                    Select the operations and access capabilities allowed for this system role.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-all"
                  >
                    Check All
                  </button>
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-all"
                  >
                    Uncheck All
                  </button>
                </div>
              </div>

              {/* Informative Hint */}
              <div className="flex items-start gap-3 p-4 bg-teal-500/5 border border-teal-500/10 rounded-xl">
                <Info className="text-teal-400 mt-0.5 shrink-0" size={16} />
                <p className="text-gray-400 text-xs leading-relaxed">
                  Tip: Permissions apply dynamically to all users assigned to the <strong>{roleName}</strong> role. Changes take effect on their next request or action.
                </p>
              </div>

              {/* Checklist Grid */}
              {permissions.length === 0 ? (
                <div className="py-12 text-center text-gray-500 text-sm">
                  No system permissions defined. Run seeder to seed permissions.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {permissions.map((perm) => {
                    const isChecked = assignedIds.has(perm.id);

                    return (
                      <div
                        key={perm.id}
                        onClick={() => handleToggle(perm.id)}
                        className={`
                          flex gap-3 p-4 rounded-xl border transition-all duration-150 cursor-pointer select-none
                          ${
                            isChecked
                              ? "bg-teal-500/5 border-teal-500/20 hover:border-teal-500/40"
                              : "bg-white/5 border-white/5 hover:border-white/10 hover:bg-white/8"
                          }
                        `}
                      >
                        <div className="shrink-0 mt-0.5 text-teal-400">
                          {isChecked ? <CheckSquare size={18} /> : <Square className="text-gray-600" size={18} />}
                        </div>
                        <div className="space-y-1">
                          <p className="text-white text-sm font-semibold tracking-wide">{perm.name}</p>
                          <p className="text-gray-400 text-xs leading-relaxed">{perm.description}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="flex items-center justify-end gap-3">
              <Link
                to={`/roles/${roleName}`}
                className="flex items-center gap-2 px-5 py-3 text-sm font-semibold text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl transition-all"
              >
                <X size={16} />
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-teal-500 hover:bg-teal-400 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-lg shadow-teal-500/20 transition-all"
              >
                <Save size={16} />
                {saving ? "Saving..." : "Save Mappings"}
              </button>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
};

export default PermissionAssignment;
