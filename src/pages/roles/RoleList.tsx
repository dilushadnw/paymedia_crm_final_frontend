import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Shield, Key, Eye, Settings2 } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { getRoles, type RoleResponse } from "../../services/roleService";

// Visual config for role cards (colors, icons)
const ROLE_THEMES: Record<string, { gradient: string; text: string; bg: string; iconBg: string }> = {
  ADMIN: {
    gradient: "from-red-500/20 to-orange-500/20 hover:border-red-500/40",
    text: "text-red-400",
    bg: "bg-red-500/10",
    iconBg: "bg-red-500/20 text-red-400",
  },
  SALES: {
    gradient: "from-blue-500/20 to-blue-500/20 hover:border-blue-500/40",
    text: "text-blue-400",
    bg: "bg-blue-500/10",
    iconBg: "bg-blue-500/20 text-blue-400",
  },
  LEGAL: {
    gradient: "from-blue-500/20 to-cyan-500/20 hover:border-blue-500/40",
    text: "text-blue-400",
    bg: "bg-blue-500/10",
    iconBg: "bg-blue-500/20 text-blue-400",
  },
  FINANCE: {
    gradient: "from-amber-500/20 to-yellow-500/20 hover:border-amber-500/40",
    text: "text-amber-400",
    bg: "bg-amber-500/10",
    iconBg: "bg-amber-500/20 text-amber-400",
  },
  PROJECT_MANAGER: {
    gradient: "from-purple-500/20 to-pink-500/20 hover:border-purple-500/40",
    text: "text-purple-400",
    bg: "bg-purple-500/10",
    iconBg: "bg-purple-500/20 text-purple-400",
  },
  EXECUTIVE: {
    gradient: "from-indigo-500/20 to-violet-500/20 hover:border-indigo-500/40",
    text: "text-indigo-400",
    bg: "bg-indigo-500/10",
    iconBg: "bg-indigo-500/20 text-indigo-400",
  },
};

const RoleList = () => {
  const [roles, setRoles] = useState<RoleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRoles = async () => {
      try {
        setLoading(true);
        const data = await getRoles();
        setRoles(data);
      } catch (err: any) {
        setError(err.message || "Failed to load roles");
      } finally {
        setLoading(false);
      }
    };
    fetchRoles();
  }, []);

  return (
    <DashboardLayout pageTitle="Roles & Permissions">
      <div className="space-y-6">
        {/* Header section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Shield className="text-blue-400" size={22} />
              System Access Roles
            </h2>
            <p className="text-gray-500 text-sm mt-1">
              Configure access permissions mapped to system roles and manage capabilities.
            </p>
          </div>
        </div>

        {/* Loading / Error States */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl text-sm">
            {error}
          </div>
        )}

        {/* Role Cards Grid */}
        {!loading && !error && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {roles
              .filter((role) => !["HR", "RESOURCE_MANAGER", "ADMIN"].includes(role.name))
              .map((role) => {
              const theme = ROLE_THEMES[role.name] || {
                gradient: "from-gray-500/20 to-slate-500/20 hover:border-gray-500/40",
                text: "text-gray-400",
                bg: "bg-gray-500/10",
                iconBg: "bg-gray-500/20 text-gray-400",
              };

              return (
                <div
                  key={role.name}
                  className={`
                    relative flex flex-col justify-between p-6 rounded-2xl bg-white dark:bg-[#15171e]/60 border border-gray-200 dark:border-white/5
                    dark:bg-gradient-to-br ${theme.gradient} transition-all duration-300 group hover:-translate-y-1
                  `}
                >
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold uppercase ${theme.bg} ${theme.text}`}>
                        {role.name.replace("_", " ")}
                      </span>
                      <div className={`p-2 rounded-xl ${theme.iconBg}`}>
                        <Key size={18} />
                      </div>
                    </div>

                    {/* Content */}
                    <div>
                      <h3 className="text-white text-lg font-bold group-hover:text-blue-400 transition-colors">
                        {role.name}
                      </h3>
                      <p className="text-gray-400 text-sm mt-2 line-clamp-3 leading-relaxed">
                        {role.description}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-white/5">
                    <Link
                      to={`/roles/${role.name}`}
                      className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl transition-all"
                    >
                      <Eye size={14} />
                      View
                    </Link>
                    <Link
                      to={`/roles/${role.name}/permissions`}
                      className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-400 hover:text-white bg-blue-500/10 hover:bg-blue-500 rounded-xl transition-all"
                    >
                      <Settings2 size={14} />
                      Manage
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default RoleList;
