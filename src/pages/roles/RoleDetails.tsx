import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Shield, ArrowLeft, Settings2, Key, CheckCircle } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { getRoleDetails, type RoleDetailsResponse } from "../../services/roleService";

const RoleDetails = () => {
  const { roleName } = useParams<{ roleName: string }>();
  const [role, setRole] = useState<RoleDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRoleDetails = async () => {
      if (!roleName) return;
      try {
        setLoading(true);
        const data = await getRoleDetails(roleName);
        setRole(data);
      } catch (err: any) {
        setError(err.message || "Failed to load role details");
      } finally {
        setLoading(false);
      }
    };
    fetchRoleDetails();
  }, [roleName]);

  return (
    <DashboardLayout pageTitle={`Role: ${roleName}`}>
      <div className="max-w-4xl space-y-6">
        {/* Back Link */}
        <Link
          to="/roles"
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={16} />
          Back to Roles
        </Link>

        {/* Loading / Error States */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl text-sm">
            {error}
          </div>
        )}

        {/* Detail Panel */}
        {!loading && !error && role && (
          <div className="space-y-6">
            {/* Header Card */}
            <div className="p-6 rounded-2xl bg-[#15171e]/60 border border-white/5 bg-gradient-to-r from-teal-500/5 to-transparent flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-2xl font-bold text-white tracking-wide">{role.name}</h2>
                  <span className="px-3 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-teal-500/10 text-teal-400 border border-teal-500/20">
                    System Role
                  </span>
                </div>
                <p className="text-gray-400 text-sm max-w-2xl leading-relaxed">{role.description}</p>
              </div>

              <Link
                to={`/roles/${role.name}/permissions`}
                className="flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-teal-500 hover:bg-teal-400 rounded-xl shadow-lg shadow-teal-500/20 transition-all shrink-0"
              >
                <Settings2 size={16} />
                Manage Permissions
              </Link>
            </div>

            {/* Permissions Panel */}
            <div className="p-6 rounded-2xl bg-[#15171e]/60 border border-white/5 space-y-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2 pb-3 border-b border-white/5">
                <Key className="text-teal-400" size={18} />
                Assigned Permissions ({role.permissions.length})
              </h3>

              {role.permissions.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center space-y-3">
                  <Shield size={40} className="text-gray-600" />
                  <p className="text-gray-400 font-medium">No Permissions Mapped</p>
                  <p className="text-gray-500 text-sm max-w-xs">
                    This role currently has no permissions assigned. Users under this role may have restricted access.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {role.permissions.map((perm) => (
                    <div
                      key={perm.id}
                      className="flex gap-3 p-4 rounded-xl bg-white/5 border border-white/5 hover:border-white/10 hover:bg-white/8 transition-all duration-200"
                    >
                      <CheckCircle className="text-teal-400 shrink-0 mt-0.5" size={16} />
                      <div className="space-y-1">
                        <p className="text-white text-sm font-semibold tracking-wide">{perm.name}</p>
                        <p className="text-gray-400 text-xs leading-relaxed">{perm.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default RoleDetails;
