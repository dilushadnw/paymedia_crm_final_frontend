import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Shield,
  ArrowLeft,
  Save,
  X,
  CheckSquare,
  Square,
  CheckCircle,
  Info,
  Users,
  TrendingUp,
  FileText,
  DollarSign,
  Layers,
  AlertTriangle,
  Settings,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  getPermissions,
  getRoleDetails,
  updateRolePermissions,
  type PermissionResponse,
} from "../../services/roleService";

// ─── Declarative Category Configuration ────────────────────────────────────────
interface PermissionDef {
  key: string;        // matches PermissionResponse.name from the API
  label: string;      // human-readable label shown in the UI
  description: string;
}

interface PermissionCategory {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  accentColor: string; // key into accentClasses map
  permissions: PermissionDef[];
}

const PERMISSION_CATEGORIES: PermissionCategory[] = [
  {
    id: "organizations_contacts",
    name: "Organizations & Contacts",
    description:
      "Control access to client accounts, contact records, and onboarding workflows.",
    icon: <Users size={18} />,
    accentColor: "teal",
    permissions: [
      {
        key: "MANAGE_ORGANIZATIONS",
        label: "Manage Organizations",
        description: "Create, update, and delete organization records.",
      },
      {
        key: "CLIENT_ONBOARDING_VIEW",
        label: "View Client Onboarding",
        description: "Read client onboarding submissions and status.",
      },
      {
        key: "CLIENT_ONBOARDING_DELETE",
        label: "Delete Client Onboarding",
        description: "Permanently remove client onboarding records.",
      },
    ],
  },
  {
    id: "sales_pipeline",
    name: "Sales Pipeline & Proposals",
    description:
      "Manage leads, opportunities, and the full proposal lifecycle.",
    icon: <TrendingUp size={18} />,
    accentColor: "indigo",
    permissions: [
      {
        key: "MANAGE_PROPOSALS",
        label: "Manage Proposals",
        description: "Create, update, view, and delete proposals.",
      },
    ],
  },
  {
    id: "legal_purchase_orders",
    name: "Legal & Purchase Orders",
    description:
      "Govern access to purchase order documents and legal agreements.",
    icon: <FileText size={18} />,
    accentColor: "violet",
    permissions: [
      {
        key: "PURCHASE_ORDER_VIEW",
        label: "View Purchase Orders",
        description: "Read purchase order documents and details.",
      },
      {
        key: "PURCHASE_ORDER_UPDATE",
        label: "Update Purchase Orders",
        description: "Modify existing purchase order records.",
      },
      {
        key: "PURCHASE_ORDER_DOWNLOAD",
        label: "Download Purchase Orders",
        description: "Export and download purchase order documents.",
      },
      {
        key: "PURCHASE_ORDER_DELETE",
        label: "Delete Purchase Orders",
        description: "Permanently remove purchase orders from the system.",
      },
    ],
  },
  {
    id: "financial_billing",
    name: "Financial & Billing",
    description:
      "Control billing record creation and financial data modifications.",
    icon: <DollarSign size={18} />,
    accentColor: "emerald",
    permissions: [
      {
        key: "BILLING_CREATE",
        label: "Create Billing Records",
        description: "Raise new invoices and billing entries.",
      },
      {
        key: "BILLING_UPDATE",
        label: "Update Billing Records",
        description: "Edit existing invoices and payment details.",
      },
    ],
  },
  {
    id: "project_delivery",
    name: "Project Delivery & Lifecycle",
    description:
      "Manage project creation, updates, and the full delivery lifecycle.",
    icon: <Layers size={18} />,
    accentColor: "sky",
    permissions: [
      {
        key: "PROJECT_CREATE",
        label: "Create Projects",
        description: "Initiate new project records in the system.",
      },
      {
        key: "PROJECT_UPDATE",
        label: "Update Projects",
        description: "Update projects, documents, and approvals.",
      },
      {
        key: "PROJECT_DELETE",
        label: "Delete Projects",
        description: "Permanently delete project records.",
      },
      {
        key: "MANAGE_PROJECTS",
        label: "Manage Projects",
        description: "Full administrative control over all project entities.",
      },
    ],
  },
  {
    id: "resource_risk",
    name: "Resource & Risk Management",
    description:
      "Handle resource forecasting, allocation, and enterprise risk governance.",
    icon: <AlertTriangle size={18} />,
    accentColor: "amber",
    permissions: [
      {
        key: "RESOURCE_FORECAST",
        label: "Forecast Resources",
        description: "View and create resource demand forecasts.",
      },
      {
        key: "RESOURCE_DELETE",
        label: "Delete Resource Profiles",
        description: "Remove resource profiles from the system.",
      },
      {
        key: "MANAGE_RISKS",
        label: "Manage Risks",
        description: "Full CRUD access over risk registers.",
      },
      {
        key: "RISK_EDIT",
        label: "Edit Risks",
        description: "Update risk details, impact, and probability.",
      },
      {
        key: "RISK_REVIEW",
        label: "Review Risks",
        description: "Review and approve risk assessments.",
      },
      {
        key: "RISK_DELETE",
        label: "Delete Risks",
        description: "Permanently remove risk entries.",
      },
    ],
  },
  {
    id: "system_governance",
    name: "System & Governance",
    description:
      "Administrative controls for role management and executive reporting.",
    icon: <Settings size={18} />,
    accentColor: "rose",
    permissions: [
      {
        key: "MANAGE_ROLES",
        label: "Manage Roles",
        description: "Manage role-to-permission assignments.",
      },
      {
        key: "VIEW_ANALYTICS",
        label: "View Analytics",
        description: "Access executive read-only analytics dashboard.",
      },
    ],
  },
];

// ─── Tailwind accent class lookup ───────────────────────────────────────────────
const accentClasses: Record<
  string,
  {
    icon: string;
    border: string;
    cardActive: string;
    badge: string;
    selectBtn: string;
  }
> = {
  teal: {
    icon: "text-teal-400",
    border: "border-teal-500/30",
    cardActive: "bg-teal-500/5 border-teal-500/20 hover:border-teal-500/40",
    badge: "bg-teal-500/10 text-teal-400",
    selectBtn: "text-teal-300 bg-teal-500/10 hover:bg-teal-500/20",
  },
  indigo: {
    icon: "text-indigo-400",
    border: "border-indigo-500/30",
    cardActive: "bg-indigo-500/5 border-indigo-500/20 hover:border-indigo-500/40",
    badge: "bg-indigo-500/10 text-indigo-400",
    selectBtn: "text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20",
  },
  violet: {
    icon: "text-violet-400",
    border: "border-violet-500/30",
    cardActive: "bg-violet-500/5 border-violet-500/20 hover:border-violet-500/40",
    badge: "bg-violet-500/10 text-violet-400",
    selectBtn: "text-violet-300 bg-violet-500/10 hover:bg-violet-500/20",
  },
  emerald: {
    icon: "text-emerald-400",
    border: "border-emerald-500/30",
    cardActive: "bg-emerald-500/5 border-emerald-500/20 hover:border-emerald-500/40",
    badge: "bg-emerald-500/10 text-emerald-400",
    selectBtn: "text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20",
  },
  sky: {
    icon: "text-sky-400",
    border: "border-sky-500/30",
    cardActive: "bg-sky-500/5 border-sky-500/20 hover:border-sky-500/40",
    badge: "bg-sky-500/10 text-sky-400",
    selectBtn: "text-sky-300 bg-sky-500/10 hover:bg-sky-500/20",
  },
  amber: {
    icon: "text-amber-400",
    border: "border-amber-500/30",
    cardActive: "bg-amber-500/5 border-amber-500/20 hover:border-amber-500/40",
    badge: "bg-amber-500/10 text-amber-400",
    selectBtn: "text-amber-300 bg-amber-500/10 hover:bg-amber-500/20",
  },
  rose: {
    icon: "text-rose-400",
    border: "border-rose-500/30",
    cardActive: "bg-rose-500/5 border-rose-500/20 hover:border-rose-500/40",
    badge: "bg-rose-500/10 text-rose-400",
    selectBtn: "text-rose-300 bg-rose-500/10 hover:bg-rose-500/20",
  },
};

const PermissionAssignment = () => {
  const { roleName } = useParams<{ roleName: string }>();
  const navigate = useNavigate();

  const [permissions, setPermissions] = useState<PermissionResponse[]>([]);
  const [assignedIds, setAssignedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);

  // Build a name→id lookup so we can resolve permissions by key from the config
  const permissionByName = new Map<string, string>(
    permissions.map((p) => [p.name, p.id])
  );

  // ── Data loading ────────────────────────────────────────────────────────────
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

  // ── Toggle helpers ──────────────────────────────────────────────────────────
  const toggleById = (id: string) => {
    setAssignedIds((prev) => {
      const updated = new Set(prev);
      updated.has(id) ? updated.delete(id) : updated.add(id);
      return updated;
    });
  };

  /** Select / deselect all permissions that belong to a specific category */
  const toggleCategory = (category: PermissionCategory, selectAll: boolean) => {
    setAssignedIds((prev) => {
      const updated = new Set(prev);
      category.permissions.forEach((def) => {
        const id = permissionByName.get(def.key);
        if (!id) return;
        selectAll ? updated.add(id) : updated.delete(id);
      });
      return updated;
    });
  };

  /** True when every known permission in the category is checked */
  const isCategoryFullySelected = (category: PermissionCategory): boolean =>
    category.permissions.every((def) => {
      const id = permissionByName.get(def.key);
      return id ? assignedIds.has(id) : true;
    });

  const handleSelectAll = () =>
    setAssignedIds(new Set(permissions.map((p) => p.id)));

  const handleClearAll = () => setAssignedIds(new Set());

  // ── Save ────────────────────────────────────────────────────────────────────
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

  // Permissions not mapped to any category (API-only permissions)
  const categorisedKeys = new Set(
    PERMISSION_CATEGORIES.flatMap((c) => c.permissions.map((p) => p.key))
  );
  const uncategorised = permissions.filter((p) => !categorisedKeys.has(p.name));

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <DashboardLayout pageTitle={`Manage Permissions: ${roleName}`}>
      <div className="max-w-5xl space-y-6">
        {/* Back Link */}
        <Link
          to={`/roles/${roleName}`}
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={16} />
          Back to Role Details
        </Link>

        {/* Loading spinner */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {/* Status alerts */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl text-sm">
            {error}
          </div>
        )}
        {success && (
          <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-2xl text-sm animate-pulse">
            <CheckCircle size={18} />
            Permissions updated successfully! Redirecting…
          </div>
        )}

        {/* ── Main Form ── */}
        {!loading && roleName && (
          <form onSubmit={handleSave} className="space-y-6">

            {/* Global header card */}
            <div className="p-6 rounded-2xl bg-[#15171e]/60 border border-white/5 space-y-4">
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

                {/* Global select / clear */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-all"
                  >
                    <CheckSquare size={13} />
                    Check All
                  </button>
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-all"
                  >
                    <Square size={13} />
                    Uncheck All
                  </button>
                </div>
              </div>

              {/* Hint banner */}
              <div className="flex items-start gap-3 p-4 bg-teal-500/5 border border-teal-500/10 rounded-xl">
                <Info className="text-teal-400 mt-0.5 shrink-0" size={16} />
                <p className="text-gray-400 text-xs leading-relaxed">
                  Tip: Permissions apply dynamically to all users assigned to the{" "}
                  <strong className="text-white">{roleName}</strong> role. Changes
                  take effect on their next request or action.
                </p>
              </div>
            </div>

            {/* ── Category cards ── */}
            {permissions.length === 0 ? (
              <div className="py-16 text-center text-gray-500 text-sm">
                No system permissions defined. Run seeder to seed permissions.
              </div>
            ) : (
              <div className="space-y-4">
                {PERMISSION_CATEGORIES.map((category) => {
                  const accent =
                    accentClasses[category.accentColor] ?? accentClasses["teal"];
                  const fullySelected = isCategoryFullySelected(category);

                  // Only render categories that have at least one permission returned by the API
                  const knownPerms = category.permissions.filter((def) =>
                    permissionByName.has(def.key)
                  );
                  if (knownPerms.length === 0) return null;

                  return (
                    <div
                      key={category.id}
                      className={`rounded-2xl border bg-[#15171e]/60 overflow-hidden transition-all ${accent.border}`}
                    >
                      {/* Card header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-white/5">
                        <div className="flex items-start gap-3">
                          <div className={`mt-0.5 shrink-0 p-2 rounded-lg ${accent.badge}`}>
                            <span className={accent.icon}>{category.icon}</span>
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-white">
                              {category.name}
                            </h4>
                            <p className="text-gray-500 text-xs mt-0.5 leading-relaxed">
                              {category.description}
                            </p>
                          </div>
                        </div>

                        {/* Per-section Select All toggle */}
                        <button
                          type="button"
                          onClick={() => toggleCategory(category, !fullySelected)}
                          className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${accent.selectBtn}`}
                        >
                          {fullySelected ? (
                            <>
                              <CheckSquare size={13} /> Deselect All
                            </>
                          ) : (
                            <>
                              <Square size={13} /> Select All
                            </>
                          )}
                        </button>
                      </div>

                      {/* Permission grid — 2 cols on md, 3 cols on xl */}
                      <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                        {knownPerms.map((def) => {
                          const id = permissionByName.get(def.key)!;
                          const isChecked = assignedIds.has(id);

                          return (
                            <div
                              key={def.key}
                              onClick={() => toggleById(id)}
                              className={`
                                flex gap-3 p-3.5 rounded-xl border transition-all duration-150 cursor-pointer select-none
                                ${
                                  isChecked
                                    ? accent.cardActive
                                    : "bg-white/[0.02] border-white/5 hover:border-white/10 hover:bg-white/[0.04]"
                                }
                              `}
                            >
                              <div className="shrink-0 mt-0.5">
                                {isChecked ? (
                                  <CheckSquare size={16} className={accent.icon} />
                                ) : (
                                  <Square size={16} className="text-gray-600" />
                                )}
                              </div>
                              <div className="space-y-0.5 min-w-0">
                                <p className="text-white text-xs font-semibold tracking-wide truncate">
                                  {def.label}
                                </p>
                                <p className="text-gray-500 text-[11px] leading-relaxed">
                                  {def.description}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                {/* ── Uncategorised fallback ── */}
                {uncategorised.length > 0 && (
                  <div className="rounded-2xl border border-white/10 bg-[#15171e]/60 overflow-hidden">
                    <div className="px-5 py-4 border-b border-white/5">
                      <h4 className="text-sm font-bold text-white flex items-center gap-2">
                        <Shield size={15} className="text-gray-400" />
                        Other Permissions
                      </h4>
                      <p className="text-gray-500 text-xs mt-0.5">
                        Additional permissions not yet mapped to a module.
                      </p>
                    </div>
                    <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                      {uncategorised.map((perm) => {
                        const isChecked = assignedIds.has(perm.id);
                        return (
                          <div
                            key={perm.id}
                            onClick={() => toggleById(perm.id)}
                            className={`
                              flex gap-3 p-3.5 rounded-xl border transition-all duration-150 cursor-pointer select-none
                              ${
                                isChecked
                                  ? "bg-teal-500/5 border-teal-500/20 hover:border-teal-500/40"
                                  : "bg-white/[0.02] border-white/5 hover:border-white/10 hover:bg-white/[0.04]"
                              }
                            `}
                          >
                            <div className="shrink-0 mt-0.5">
                              {isChecked ? (
                                <CheckSquare size={16} className="text-teal-400" />
                              ) : (
                                <Square size={16} className="text-gray-600" />
                              )}
                            </div>
                            <div className="space-y-0.5 min-w-0">
                              <p className="text-white text-xs font-semibold tracking-wide truncate">
                                {perm.name}
                              </p>
                              <p className="text-gray-500 text-[11px] leading-relaxed">
                                {perm.description}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Bottom action bar */}
            <div className="flex items-center justify-end gap-3 pt-2">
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
                {saving ? "Saving…" : "Save Mappings"}
              </button>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
};

export default PermissionAssignment;
