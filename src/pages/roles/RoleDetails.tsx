import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Shield,
  ArrowLeft,
  Settings2,
  Ban,
  Eye,
  Pencil,
  Building2,
  Users,
  TrendingUp,
  Target,
  FileText,
  FileCheck2,
  ClipboardList,
  LineChart,
  Rocket,
  GitPullRequestArrow,
  UserCheck,
  ShieldAlert,
  LifeBuoy,
  BookOpen,
  BarChart3,
  HeartPulse,
  Layers,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { getRoleDetails, type RoleDetailsResponse } from "../../services/roleService";

// â”€â”€ Module access map (mirrors PermissionAssignment.tsx) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

type AccessLevel = "none" | "view" | "edit";

interface ModuleDef {
  id: string;
  label: string;
  icon: React.ReactNode;
  group: string;
  accentColor: string;
  viewPermissions: string[];
  editPermissions: string[];
}

const ALL_MODULES: ModuleDef[] = [
  { id: "organizations",       label: "Organizations",          icon: <Building2 size={15} />,          group: "Clients",                 accentColor: "sky",     viewPermissions: ["CLIENT_ONBOARDING_VIEW"],                             editPermissions: ["MANAGE_ORGANIZATIONS","CLIENT_ONBOARDING_VIEW","CLIENT_ONBOARDING_CREATE","CLIENT_ONBOARDING_UPDATE","CLIENT_ONBOARDING_DELETE","MANAGE_CLIENT_ONBOARDINGS"] },
  { id: "contacts",            label: "Contacts",               icon: <Users size={15} />,               group: "Clients",                 accentColor: "sky",     viewPermissions: [],                                                     editPermissions: ["MANAGE_CONTACTS"] },
  { id: "leads",               label: "Lead Management",        icon: <TrendingUp size={15} />,          group: "Sales Pipeline",          accentColor: "indigo",  viewPermissions: [],                                                     editPermissions: ["MANAGE_LEADS"] },
  { id: "opportunities",       label: "Opportunity Management", icon: <Target size={15} />,              group: "Sales Pipeline",          accentColor: "indigo",  viewPermissions: [],                                                     editPermissions: ["MANAGE_OPPORTUNITIES"] },
  { id: "proposals",           label: "Proposal Management",    icon: <FileText size={15} />,            group: "Sales Pipeline",          accentColor: "indigo",  viewPermissions: [],                                                     editPermissions: ["MANAGE_PROPOSALS"] },
  { id: "agreements",          label: "Agreement & Contract",   icon: <FileCheck2 size={15} />,          group: "Legal & Finance",         accentColor: "violet",  viewPermissions: [],                                                     editPermissions: ["MANAGE_AGREEMENTS"] },
  { id: "purchase_orders",     label: "Purchase Orders",        icon: <ClipboardList size={15} />,       group: "Legal & Finance",         accentColor: "violet",  viewPermissions: ["PURCHASE_ORDER_VIEW","PURCHASE_ORDER_DOWNLOAD"],       editPermissions: ["MANAGE_PURCHASE_ORDERS","PURCHASE_ORDER_VIEW","PURCHASE_ORDER_CREATE","PURCHASE_ORDER_UPDATE","PURCHASE_ORDER_DELETE","PURCHASE_ORDER_UPLOAD","PURCHASE_ORDER_DOWNLOAD","PURCHASE_ORDER_APPROVE","PURCHASE_ORDER_CONVERT"] },
  { id: "payment_tracking",    label: "Payment Tracking",       icon: <LineChart size={15} />,           group: "Legal & Finance",         accentColor: "violet",  viewPermissions: ["ACCESS_PAYMENT_TRACKING","BILLING_VIEW"],             editPermissions: ["ACCESS_PAYMENT_TRACKING","BILLING_VIEW","BILLING_CREATE","BILLING_UPDATE","MANAGE_BILLING"] },
  { id: "projects",            label: "Project Lifecycle",      icon: <Rocket size={15} />,              group: "Project Delivery",        accentColor: "sky",     viewPermissions: ["PROJECT_VIEW"],                                       editPermissions: ["PROJECT_VIEW","PROJECT_CREATE","PROJECT_UPDATE","PROJECT_DELETE","MANAGE_PROJECTS"] },
  { id: "change_requests",     label: "Change Requests",        icon: <GitPullRequestArrow size={15} />, group: "Project Delivery",        accentColor: "sky",     viewPermissions: ["PROJECT_VIEW"],                                       editPermissions: ["PROJECT_VIEW","PROJECT_CREATE","PROJECT_UPDATE","MANAGE_PROJECTS"] },
  { id: "resource_management", label: "Resource Management",    icon: <UserCheck size={15} />,           group: "Project Delivery",        accentColor: "sky",     viewPermissions: ["RESOURCE_VIEW","RESOURCE_FORECAST"],                  editPermissions: ["RESOURCE_VIEW","RESOURCE_CREATE","RESOURCE_UPDATE","RESOURCE_DELETE","RESOURCE_ALLOCATE","RESOURCE_APPROVE","RESOURCE_FORECAST","RESOURCE_REPORTS","MANAGE_RESOURCES"] },
  { id: "risk_management",     label: "Risk Management",        icon: <ShieldAlert size={15} />,         group: "Project Delivery",        accentColor: "amber",   viewPermissions: ["RISK_VIEW"],                                          editPermissions: ["MANAGE_RISKS","RISK_VIEW","RISK_CREATE","RISK_EDIT","RISK_DELETE","RISK_ASSIGN","RISK_REVIEW","RISK_REPORT","RISK_ADMIN"] },
  { id: "support_tickets",     label: "Post-Go-Live & Tickets", icon: <LifeBuoy size={15} />,            group: "Support & Relations",     accentColor: "teal",    viewPermissions: ["ACCESS_SUPPORT_TICKETS"],                             editPermissions: ["ACCESS_SUPPORT_TICKETS"] },
  { id: "client_comms",        label: "Client Comms Log",       icon: <BookOpen size={15} />,            group: "Support & Relations",     accentColor: "teal",    viewPermissions: ["ACCESS_CLIENT_COMMS"],                                editPermissions: ["ACCESS_CLIENT_COMMS"] },
  { id: "health_scorecard",    label: "Health Scorecard",       icon: <HeartPulse size={15} />,          group: "Customer Intelligence",   accentColor: "pink",    viewPermissions: ["ACCESS_HEALTH_SCORECARD"],                            editPermissions: ["ACCESS_HEALTH_SCORECARD"] },
  { id: "knowledge_hub",       label: "Knowledge Hub",          icon: <BookOpen size={15} />,            group: "Resources",               accentColor: "emerald", viewPermissions: ["ACCESS_KNOWLEDGE_HUB"],                               editPermissions: ["ACCESS_KNOWLEDGE_HUB"] },
  { id: "reports",             label: "Reports & Analytics",    icon: <BarChart3 size={15} />,           group: "Resources",               accentColor: "emerald", viewPermissions: ["VIEW_ANALYTICS"],                                     editPermissions: ["VIEW_ANALYTICS"] },
  { id: "users",               label: "Users",                  icon: <Users size={15} />,               group: "System",                  accentColor: "rose",    viewPermissions: [],                                                     editPermissions: ["MANAGE_USERS"] },
  { id: "roles",               label: "Roles & Permissions",    icon: <Layers size={15} />,              group: "System",                  accentColor: "rose",    viewPermissions: [],                                                     editPermissions: ["MANAGE_ROLES"] },
];

function deriveLevel(module: ModuleDef, permNames: Set<string>): AccessLevel {
  const hasAny = (keys: string[]) => keys.some(k => permNames.has(k));
  const editOnly = module.editPermissions.filter(k => !module.viewPermissions.includes(k));
  if (editOnly.length > 0 && hasAny(editOnly)) return "edit";
  if (module.editPermissions.length > 0 && module.viewPermissions.length === 0 && hasAny(module.editPermissions)) return "edit";
  if (module.viewPermissions.length > 0 && hasAny(module.viewPermissions)) return "view";
  return "none";
}

// â”€â”€ Badge component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const LevelBadge = ({ level }: { level: AccessLevel }) => {
  if (level === "none") return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-700/40 text-gray-500 border border-gray-600/20">
      <Ban size={8} /> No Access
    </span>
  );
  if (level === "view") return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/10 text-sky-400 border border-sky-500/20">
      <Eye size={8} /> View Only
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
      <Pencil size={8} /> Editable
    </span>
  );
};

// â”€â”€ Main Component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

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

  // Build a Set of assigned permission names for fast lookup
  const permNames = new Set(role?.permissions.map(p => p.name) ?? []);

  // Compute levels
  const moduleLevels: Record<string, AccessLevel> = {};
  ALL_MODULES.forEach(m => { moduleLevels[m.id] = deriveLevel(m, permNames); });

  // Group modules
  const groups: Record<string, ModuleDef[]> = {};
  ALL_MODULES.forEach(m => {
    if (!groups[m.group]) groups[m.group] = [];
    groups[m.group].push(m);
  });

  // Summary counts
  const editCount = Object.values(moduleLevels).filter(v => v === "edit").length;
  const viewCount = Object.values(moduleLevels).filter(v => v === "view").length;
  const noneCount = Object.values(moduleLevels).filter(v => v === "none").length;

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

        {/* Loading / Error */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl text-sm">{error}</div>
        )}

        {!loading && !error && role && (
          <div className="space-y-6">

            {/* Header Card */}
            <div className="p-6 rounded-2xl bg-[#15171e]/60 border border-white/5 bg-gradient-to-r from-blue-500/5 to-transparent flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-2xl font-bold text-white tracking-wide">{role.name}</h2>
                  <span className="px-3 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/20">
                    System Role
                  </span>
                </div>
                <p className="text-gray-400 text-sm max-w-2xl leading-relaxed">{role.description}</p>

                {/* Summary bar */}
                <div className="flex items-center gap-4 pt-1 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
                    <Pencil size={11} /> <strong>{editCount}</strong> editable
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-sky-400">
                    <Eye size={11} /> <strong>{viewCount}</strong> view-only
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-gray-500">
                    <Ban size={11} /> <strong>{noneCount}</strong> hidden
                  </span>
                </div>
              </div>

              <Link
                to={`/roles/${role.name}/permissions`}
                className="flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-500 hover:bg-blue-400 rounded-xl shadow-lg shadow-blue-500/20 transition-all shrink-0"
              >
                <Settings2 size={16} />
                Manage Permissions
              </Link>
            </div>

            {/* Module Access Panel */}
            <div className="rounded-2xl bg-[#15171e]/60 border border-white/5 overflow-hidden">
              <div className="px-6 py-4 border-b border-white/5 flex items-center gap-2">
                <Shield className="text-blue-400" size={17} />
                <h3 className="text-base font-bold text-white">Module Access</h3>
                <span className="ml-1 px-2 py-0.5 text-[10px] font-bold bg-white/5 text-gray-400 rounded-full border border-white/10">
                  {ALL_MODULES.length} modules
                </span>
              </div>

              <div className="divide-y divide-white/[0.04]">
                {Object.entries(groups).map(([groupName, modules]) => (
                  <div key={groupName}>
                    {/* Group label */}
                    <div className="px-6 py-2.5 bg-white/[0.02]">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">{groupName}</p>
                    </div>

                    {/* Module rows */}
                    {modules.map(module => {
                      const level = moduleLevels[module.id];
                      return (
                        <div
                          key={module.id}
                          className={`flex items-center justify-between px-6 py-3 transition-colors ${
                            level === "none" ? "opacity-50" : ""
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span className={`${
                              level === "edit" ? "text-emerald-400" :
                              level === "view" ? "text-sky-400" :
                              "text-gray-600"
                            }`}>
                              {module.icon}
                            </span>
                            <span className={`text-sm font-medium ${level === "none" ? "text-gray-500" : "text-gray-200"}`}>
                              {module.label}
                            </span>
                          </div>
                          <LevelBadge level={level} />
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default RoleDetails;

