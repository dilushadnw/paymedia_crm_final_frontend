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
  Layers,
  Building2,
  Target,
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
  Eye,
  EyeOff,
  Lock,
  RotateCcw,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  getPermissions,
  getRoleDetails,
  updateRolePermissions,
  type PermissionResponse,
} from "../../services/roleService";

// ─── Types ─────────────────────────────────────────────────────────────────────

interface PermissionDef {
  key: string;
  label: string;
  description: string;
}

interface SidebarModuleSection {
  id: string;
  label: string;       // Sidebar item label
  icon: React.ReactNode;
  accentColor: string;
  /** Permission keys from NAV_ITEM_PERMISSIONS that gate this item's sidebar visibility */
  visibilityPermissions: string[];
  /** Additional granular CRUD/action permissions scoped to this module */
  granularPermissions: PermissionDef[];
}

interface SidebarGroupDef {
  heading: string;
  accentColor: string;
  modules: SidebarModuleSection[];
}

// ─── Sidebar-aligned Permission Groups ─────────────────────────────────────────

const SIDEBAR_GROUPS: SidebarGroupDef[] = [
  {
    heading: "Clients",
    accentColor: "sky",
    modules: [
      {
        id: "organizations",
        label: "Organizations",
        icon: <Building2 size={17} />,
        accentColor: "sky",
        visibilityPermissions: ["MANAGE_ORGANIZATIONS"],
        granularPermissions: [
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
        id: "contacts",
        label: "Contacts",
        icon: <Users size={17} />,
        accentColor: "sky",
        visibilityPermissions: ["MANAGE_CONTACTS"],
        granularPermissions: [
          {
            key: "MANAGE_CONTACTS",
            label: "Manage Contacts",
            description: "Create, update, view, and delete contact records.",
          },
        ],
      },
    ],
  },
  {
    heading: "Sales Pipeline",
    accentColor: "indigo",
    modules: [
      {
        id: "leads",
        label: "Lead Management",
        icon: <TrendingUp size={17} />,
        accentColor: "indigo",
        visibilityPermissions: ["MANAGE_LEADS"],
        granularPermissions: [
          {
            key: "MANAGE_LEADS",
            label: "Manage Leads",
            description: "Create, update, view, and delete lead records.",
          },
        ],
      },
      {
        id: "opportunities",
        label: "Opportunity Management",
        icon: <Target size={17} />,
        accentColor: "indigo",
        visibilityPermissions: ["MANAGE_OPPORTUNITIES"],
        granularPermissions: [
          {
            key: "MANAGE_OPPORTUNITIES",
            label: "Manage Opportunities",
            description: "Full access to opportunity pipeline records.",
          },
        ],
      },
      {
        id: "proposals",
        label: "Proposal Management",
        icon: <FileText size={17} />,
        accentColor: "indigo",
        visibilityPermissions: ["MANAGE_PROPOSALS"],
        granularPermissions: [
          {
            key: "MANAGE_PROPOSALS",
            label: "Manage Proposals",
            description: "Create, update, view, and delete proposals.",
          },
        ],
      },
    ],
  },
  {
    heading: "Legal & Finance",
    accentColor: "violet",
    modules: [
      {
        id: "agreements",
        label: "Agreement & Contract",
        icon: <FileCheck2 size={17} />,
        accentColor: "violet",
        visibilityPermissions: ["MANAGE_AGREEMENTS"],
        granularPermissions: [
          {
            key: "MANAGE_AGREEMENTS",
            label: "Manage Agreements",
            description: "Create, update, view, and delete legal agreements.",
          },
        ],
      },
      {
        id: "purchase_orders",
        label: "Purchase Order",
        icon: <ClipboardList size={17} />,
        accentColor: "violet",
        visibilityPermissions: ["PURCHASE_ORDER_VIEW", "MANAGE_PURCHASE_ORDERS"],
        granularPermissions: [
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
            description: "Permanently remove purchase orders.",
          },
        ],
      },
      {
        id: "payment_tracking",
        label: "Payment Tracking",
        icon: <LineChart size={17} />,
        accentColor: "violet",
        visibilityPermissions: ["ACCESS_PAYMENT_TRACKING", "BILLING_VIEW", "MANAGE_BILLING"],
        granularPermissions: [
          {
            key: "BILLING_VIEW",
            label: "View Billing Records",
            description: "Read invoices and payment milestone details.",
          },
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
    ],
  },
  {
    heading: "Project Delivery",
    accentColor: "sky",
    modules: [
      {
        id: "projects",
        label: "Project Lifecycle",
        icon: <Rocket size={17} />,
        accentColor: "sky",
        visibilityPermissions: ["PROJECT_VIEW", "MANAGE_PROJECTS"],
        granularPermissions: [
          {
            key: "PROJECT_VIEW",
            label: "View Projects",
            description: "Read project records and delivery details.",
          },
          {
            key: "PROJECT_CREATE",
            label: "Create Projects",
            description: "Initiate new project records in the system.",
          },
          {
            key: "PROJECT_UPDATE",
            label: "Update Projects",
            description: "Update project documents and approvals.",
          },
          {
            key: "PROJECT_DELETE",
            label: "Delete Projects",
            description: "Permanently delete project records.",
          },
          {
            key: "MANAGE_PROJECTS",
            label: "Full Project Management",
            description: "Full administrative control over all project entities.",
          },
        ],
      },
      {
        id: "change_requests",
        label: "Change Requests",
        icon: <GitPullRequestArrow size={17} />,
        accentColor: "sky",
        visibilityPermissions: ["PROJECT_VIEW", "MANAGE_PROJECTS"],
        granularPermissions: [],     // Visibility shared with Project Lifecycle
      },
      {
        id: "resource_management",
        label: "Resource Management",
        icon: <UserCheck size={17} />,
        accentColor: "sky",
        visibilityPermissions: ["RESOURCE_VIEW", "MANAGE_RESOURCES"],
        granularPermissions: [
          {
            key: "RESOURCE_VIEW",
            label: "View Resources",
            description: "View resource profiles and allocation data.",
          },
          {
            key: "RESOURCE_CREATE",
            label: "Create Resource Profiles",
            description: "Add new resource records to the system.",
          },
          {
            key: "RESOURCE_UPDATE",
            label: "Update Resource Profiles",
            description: "Modify resource skills and availability.",
          },
          {
            key: "RESOURCE_ALLOCATE",
            label: "Allocate Resources",
            description: "Assign resources to projects and tasks.",
          },
          {
            key: "RESOURCE_APPROVE",
            label: "Approve Resource Requests",
            description: "Approve or reject resource allocation requests.",
          },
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
        ],
      },
      {
        id: "risk_management",
        label: "Risk Management",
        icon: <ShieldAlert size={17} />,
        accentColor: "amber",
        visibilityPermissions: ["MANAGE_RISKS"],
        granularPermissions: [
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
    ],
  },
  {
    heading: "Support & Relations",
    accentColor: "teal",
    modules: [
      {
        id: "support_tickets",
        label: "Post-Go-Live & Tickets",
        icon: <LifeBuoy size={17} />,
        accentColor: "teal",
        visibilityPermissions: ["ACCESS_SUPPORT_TICKETS"],
        granularPermissions: [],
      },
      {
        id: "client_comms",
        label: "Client Comms Log",
        icon: <BookOpen size={17} />,
        accentColor: "teal",
        visibilityPermissions: ["ACCESS_CLIENT_COMMS"],
        granularPermissions: [],
      },
    ],
  },
  {
    heading: "Customer Intelligence",
    accentColor: "pink",
    modules: [
      {
        id: "health_scorecard",
        label: "Health Scorecard",
        icon: <HeartPulse size={17} />,
        accentColor: "pink",
        visibilityPermissions: ["ACCESS_HEALTH_SCORECARD"],
        granularPermissions: [],
      },
    ],
  },
  {
    heading: "Resources",
    accentColor: "emerald",
    modules: [
      {
        id: "knowledge_hub",
        label: "Knowledge Hub",
        icon: <BookOpen size={17} />,
        accentColor: "emerald",
        visibilityPermissions: ["ACCESS_KNOWLEDGE_HUB"],
        granularPermissions: [],
      },
      {
        id: "reports",
        label: "Reports & Analytics",
        icon: <BarChart3 size={17} />,
        accentColor: "emerald",
        visibilityPermissions: ["VIEW_ANALYTICS"],
        granularPermissions: [
          {
            key: "VIEW_ANALYTICS",
            label: "View Analytics",
            description: "Access executive read-only analytics dashboard.",
          },
        ],
      },
    ],
  },
  {
    heading: "System",
    accentColor: "rose",
    modules: [
      {
        id: "users",
        label: "Users",
        icon: <Users size={17} />,
        accentColor: "rose",
        visibilityPermissions: ["MANAGE_USERS"],
        granularPermissions: [
          {
            key: "MANAGE_USERS",
            label: "Manage Users",
            description: "Create, update, deactivate, and manage user accounts.",
          },
        ],
      },
      {
        id: "roles",
        label: "Roles & Permissions",
        icon: <Layers size={17} />,
        accentColor: "rose",
        visibilityPermissions: ["MANAGE_ROLES"],
        granularPermissions: [
          {
            key: "MANAGE_ROLES",
            label: "Manage Roles",
            description: "Manage role-to-permission assignments.",
          },
        ],
      },
    ],
  },
];

// ─── Role Default Permissions (mirrors DatabaseSeeder.java) ──────────────────────
// These are the permission NAME strings that each role gets by default.
// ADMIN is special: receives ALL permissions.

const ROLE_DEFAULTS: Record<string, string[] | "ALL"> = {
  ADMIN: "ALL",
  SALES: [
    "MANAGE_ORGANIZATIONS", "MANAGE_LEADS", "MANAGE_CONTACTS", "MANAGE_OPPORTUNITIES",
    "MANAGE_PROPOSALS", "MANAGE_PURCHASE_ORDERS", "VIEW_ANALYTICS",
    "PURCHASE_ORDER_VIEW", "PURCHASE_ORDER_CREATE", "PURCHASE_ORDER_UPDATE",
    "PURCHASE_ORDER_UPLOAD", "PURCHASE_ORDER_DOWNLOAD", "PURCHASE_ORDER_CONVERT",
    "ACCESS_PAYMENT_TRACKING", "ACCESS_SUPPORT_TICKETS",
    "ACCESS_CLIENT_COMMS", "ACCESS_HEALTH_SCORECARD", "ACCESS_KNOWLEDGE_HUB",
  ],
  PROJECT_MANAGER: [
    "MANAGE_PROJECTS", "PROJECT_VIEW", "PROJECT_CREATE", "PROJECT_UPDATE", "PROJECT_DELETE",
    "MANAGE_CLIENT_ONBOARDINGS", "CLIENT_ONBOARDING_VIEW", "CLIENT_ONBOARDING_CREATE",
    "CLIENT_ONBOARDING_UPDATE", "CLIENT_ONBOARDING_DELETE", "VIEW_ANALYTICS",
    "RESOURCE_VIEW", "RESOURCE_CREATE", "RESOURCE_ALLOCATE",
    "ACCESS_PAYMENT_TRACKING", "ACCESS_SUPPORT_TICKETS",
    "ACCESS_CLIENT_COMMS", "ACCESS_HEALTH_SCORECARD", "ACCESS_KNOWLEDGE_HUB",
  ],
  RESOURCE_MANAGER: [
    "MANAGE_RESOURCES", "RESOURCE_VIEW", "RESOURCE_CREATE", "RESOURCE_UPDATE",
    "RESOURCE_ALLOCATE", "RESOURCE_APPROVE", "RESOURCE_FORECAST", "RESOURCE_REPORTS",
    "VIEW_ANALYTICS",
    "ACCESS_SUPPORT_TICKETS", "ACCESS_CLIENT_COMMS", "ACCESS_KNOWLEDGE_HUB",
  ],
  HR: [
    "RESOURCE_VIEW", "RESOURCE_CREATE", "RESOURCE_UPDATE", "RESOURCE_REPORTS",
    "ACCESS_KNOWLEDGE_HUB",
  ],
  EXECUTIVE: [
    "VIEW_ANALYTICS", "PROJECT_VIEW", "CLIENT_ONBOARDING_VIEW",
    "PURCHASE_ORDER_VIEW", "MANAGE_AGREEMENTS", "RESOURCE_VIEW", "RESOURCE_FORECAST", "RESOURCE_REPORTS",
    "ACCESS_PAYMENT_TRACKING", "ACCESS_SUPPORT_TICKETS",
    "ACCESS_CLIENT_COMMS", "ACCESS_HEALTH_SCORECARD", "ACCESS_KNOWLEDGE_HUB",
  ],
  LEGAL: [
    "MANAGE_AGREEMENTS", "VIEW_ANALYTICS",
    "ACCESS_KNOWLEDGE_HUB",
  ],
  FINANCE: [
    "VIEW_ANALYTICS", "MANAGE_PURCHASE_ORDERS", "PURCHASE_ORDER_VIEW",
    "PURCHASE_ORDER_DOWNLOAD", "PURCHASE_ORDER_APPROVE",
    "MANAGE_BILLING", "BILLING_VIEW", "BILLING_CREATE", "BILLING_UPDATE",
    "RESOURCE_VIEW", "RESOURCE_REPORTS",
    "ACCESS_PAYMENT_TRACKING", "ACCESS_KNOWLEDGE_HUB",
  ],
};

// ─── Accent class lookup ─────────────────────────────────────────────────────────

const accentClasses: Record<string, {
  groupHeading: string;
  border: string;
  headerBg: string;
  icon: string;
  badge: string;
  cardActive: string;
  toggleOn: string;
  toggleRing: string;
  visibleBadge: string;
  selectBtn: string;
}> = {
  sky: {
    groupHeading: "text-sky-400",
    border: "border-sky-500/25",
    headerBg: "bg-sky-500/5",
    icon: "text-sky-400",
    badge: "bg-sky-500/10 text-sky-400 border-sky-500/20",
    cardActive: "bg-sky-500/8 border-sky-500/25",
    toggleOn: "bg-sky-500",
    toggleRing: "ring-sky-500/30",
    visibleBadge: "bg-sky-500/10 text-sky-400 border border-sky-500/20",
    selectBtn: "text-sky-300 bg-sky-500/10 hover:bg-sky-500/20",
  },
  indigo: {
    groupHeading: "text-indigo-400",
    border: "border-indigo-500/25",
    headerBg: "bg-indigo-500/5",
    icon: "text-indigo-400",
    badge: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
    cardActive: "bg-indigo-500/8 border-indigo-500/25",
    toggleOn: "bg-indigo-500",
    toggleRing: "ring-indigo-500/30",
    visibleBadge: "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20",
    selectBtn: "text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20",
  },
  violet: {
    groupHeading: "text-violet-400",
    border: "border-violet-500/25",
    headerBg: "bg-violet-500/5",
    icon: "text-violet-400",
    badge: "bg-violet-500/10 text-violet-400 border-violet-500/20",
    cardActive: "bg-violet-500/8 border-violet-500/25",
    toggleOn: "bg-violet-500",
    toggleRing: "ring-violet-500/30",
    visibleBadge: "bg-violet-500/10 text-violet-400 border border-violet-500/20",
    selectBtn: "text-violet-300 bg-violet-500/10 hover:bg-violet-500/20",
  },
  amber: {
    groupHeading: "text-amber-400",
    border: "border-amber-500/25",
    headerBg: "bg-amber-500/5",
    icon: "text-amber-400",
    badge: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    cardActive: "bg-amber-500/8 border-amber-500/25",
    toggleOn: "bg-amber-500",
    toggleRing: "ring-amber-500/30",
    visibleBadge: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
    selectBtn: "text-amber-300 bg-amber-500/10 hover:bg-amber-500/20",
  },
  teal: {
    groupHeading: "text-teal-400",
    border: "border-teal-500/25",
    headerBg: "bg-teal-500/5",
    icon: "text-teal-400",
    badge: "bg-teal-500/10 text-teal-400 border-teal-500/20",
    cardActive: "bg-teal-500/8 border-teal-500/25",
    toggleOn: "bg-teal-500",
    toggleRing: "ring-teal-500/30",
    visibleBadge: "bg-teal-500/10 text-teal-400 border border-teal-500/20",
    selectBtn: "text-teal-300 bg-teal-500/10 hover:bg-teal-500/20",
  },
  pink: {
    groupHeading: "text-pink-400",
    border: "border-pink-500/25",
    headerBg: "bg-pink-500/5",
    icon: "text-pink-400",
    badge: "bg-pink-500/10 text-pink-400 border-pink-500/20",
    cardActive: "bg-pink-500/8 border-pink-500/25",
    toggleOn: "bg-pink-500",
    toggleRing: "ring-pink-500/30",
    visibleBadge: "bg-pink-500/10 text-pink-400 border border-pink-500/20",
    selectBtn: "text-pink-300 bg-pink-500/10 hover:bg-pink-500/20",
  },
  emerald: {
    groupHeading: "text-emerald-400",
    border: "border-emerald-500/25",
    headerBg: "bg-emerald-500/5",
    icon: "text-emerald-400",
    badge: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    cardActive: "bg-emerald-500/8 border-emerald-500/25",
    toggleOn: "bg-emerald-500",
    toggleRing: "ring-emerald-500/30",
    visibleBadge: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
    selectBtn: "text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20",
  },
  rose: {
    groupHeading: "text-rose-400",
    border: "border-rose-500/25",
    headerBg: "bg-rose-500/5",
    icon: "text-rose-400",
    badge: "bg-rose-500/10 text-rose-400 border-rose-500/20",
    cardActive: "bg-rose-500/8 border-rose-500/25",
    toggleOn: "bg-rose-500",
    toggleRing: "ring-rose-500/30",
    visibleBadge: "bg-rose-500/10 text-rose-400 border border-rose-500/20",
    selectBtn: "text-rose-300 bg-rose-500/10 hover:bg-rose-500/20",
  },
};

// ─── Toggle Switch Component ─────────────────────────────────────────────────────

const ToggleSwitch = ({
  isOn,
  onToggle,
  colorOn,
}: {
  isOn: boolean;
  onToggle: () => void;
  colorOn: string;
}) => (
  <button
    type="button"
    onClick={onToggle}
    aria-checked={isOn}
    role="switch"
    className={`
      relative inline-flex items-center h-6 w-11 rounded-full border transition-all duration-200 focus:outline-none
      ${isOn
        ? `${colorOn} border-transparent shadow-lg`
        : "bg-white/5 border-white/10 hover:border-white/20"
      }
    `}
  >
    <span
      className={`
        inline-block w-4 h-4 rounded-full bg-white shadow-md transform transition-transform duration-200
        ${isOn ? "translate-x-6" : "translate-x-1"}
      `}
    />
  </button>
);

// ─── Main Component ──────────────────────────────────────────────────────────────

const PermissionAssignment = () => {
  const { roleName } = useParams<{ roleName: string }>();
  const navigate = useNavigate();

  const [permissions, setPermissions] = useState<PermissionResponse[]>([]);
  const [assignedIds, setAssignedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);
  const [resetting, setResetting] = useState(false);

  // Build name→id lookup from API response
  const permissionByName = new Map<string, string>(
    permissions.map((p) => [p.name, p.id])
  );

  // ── Data loading ─────────────────────────────────────────────────────────────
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

  // ── Toggle helpers ────────────────────────────────────────────────────────────
  const toggleById = (id: string) => {
    setAssignedIds((prev) => {
      const updated = new Set(prev);
      updated.has(id) ? updated.delete(id) : updated.add(id);
      return updated;
    });
  };

  /** Is the module visible? True when ANY of the visibility permissions is assigned, or no gate. */
  const isModuleVisible = (module: SidebarModuleSection): boolean => {
    if (module.visibilityPermissions.length === 0) return true;
    return module.visibilityPermissions.some((key) => {
      const id = permissionByName.get(key);
      return id ? assignedIds.has(id) : false;
    });
  };

  /** Toggle module visibility — adds/removes all visibility permissions at once. */
  const toggleModuleVisibility = (module: SidebarModuleSection) => {
    const currentlyVisible = isModuleVisible(module);
    setAssignedIds((prev) => {
      const updated = new Set(prev);
      module.visibilityPermissions.forEach((key) => {
        const id = permissionByName.get(key);
        if (!id) return;
        currentlyVisible ? updated.delete(id) : updated.add(id);
      });
      return updated;
    });
  };

  const handleSelectAll = () =>
    setAssignedIds(new Set(permissions.map((p) => p.id)));

  const handleClearAll = () => setAssignedIds(new Set());

  /** Reset to this role's seeded default permissions. */
  const handleResetToDefault = () => {
    const defaults = roleName ? ROLE_DEFAULTS[roleName] : undefined;
    if (!defaults) return; // unknown role — no-op

    if (defaults === "ALL") {
      // ADMIN: grant every permission
      setAssignedIds(new Set(permissions.map((p) => p.id)));
    } else {
      const defaultIds = new Set<string>();
      (defaults as string[]).forEach((name) => {
        const id = permissionByName.get(name);
        if (id) defaultIds.add(id);
      });
      setAssignedIds(defaultIds);
    }

    // Brief visual flash to confirm reset
    setResetting(true);
    setTimeout(() => setResetting(false), 1200);
  };

  const hasDefaultDefined = roleName ? roleName in ROLE_DEFAULTS : false;

  // ── Save ─────────────────────────────────────────────────────────────────────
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

  // Collect all permission keys defined in the config to detect uncategorised ones
  const categorisedKeys = new Set<string>([
    ...SIDEBAR_GROUPS.flatMap((g) =>
      g.modules.flatMap((m) => [
        ...m.visibilityPermissions,
        ...m.granularPermissions.map((p) => p.key),
      ])
    ),
  ]);
  const uncategorised = permissions.filter((p) => !categorisedKeys.has(p.name));

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <DashboardLayout pageTitle={`Manage Permissions: ${roleName}`}>
      <div className="max-w-5xl space-y-7">

        {/* Back Link */}
        <Link
          to={`/roles/${roleName}`}
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={16} />
          Back to Role Details
        </Link>

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-16">
            <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {/* Alerts */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl text-sm">
            {error}
          </div>
        )}
        {success && (
          <div className="flex items-center gap-3 bg-blue-500/10 border border-blue-500/20 text-blue-400 p-4 rounded-2xl text-sm animate-pulse">
            <CheckCircle size={18} />
            Permissions updated successfully! Redirecting…
          </div>
        )}

        {/* ── Main Form ── */}
        {!loading && roleName && (
          <form onSubmit={handleSave} className="space-y-8">

            {/* Global header card */}
            <div className="p-6 rounded-2xl bg-[#15171e]/60 border border-white/5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/5">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Shield className="text-blue-400" size={18} />
                    Map Permissions to Role
                    <span className="ml-1 px-2.5 py-0.5 text-xs font-semibold bg-blue-500/15 text-blue-400 rounded-full border border-blue-500/20">
                      {roleName}
                    </span>
                  </h3>
                  <p className="text-gray-500 text-xs mt-1">
                    Toggle module visibility and fine-tune action permissions for this role.
                  </p>
                </div>

                {/* Global select / clear / reset */}
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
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

                  {/* Reset to Default — only when role has a known default */}
                  {hasDefaultDefined && (
                    <>
                      <div className="w-px h-5 bg-white/10" />
                      <button
                        type="button"
                        onClick={handleResetToDefault}
                        title={`Reset to default permissions for ${roleName}`}
                        className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all duration-200 ${
                          resetting
                            ? "text-amber-300 bg-amber-500/15 border-amber-500/30 scale-95"
                            : "text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/20 hover:border-amber-500/40"
                        }`}
                      >
                        <RotateCcw
                          size={13}
                          className={resetting ? "animate-spin" : ""}
                        />
                        {resetting ? "Reset!" : "Reset to Default"}
                      </button>
                    </>
                  )}
                </div>

              </div>

              {/* How-to hint */}
              <div className="flex items-start gap-3 p-4 bg-blue-500/5 border border-blue-500/10 rounded-xl">
                <Info className="text-blue-400 mt-0.5 shrink-0" size={16} />
                <p className="text-gray-400 text-xs leading-relaxed">
                  <strong className="text-white">Visibility toggle</strong> — controls whether the sidebar module is visible to users in this role.{" "}
                  <strong className="text-white">Action checkboxes</strong> — fine-tune individual CRUD capabilities within each module. Changes take effect on the user's next request.
                </p>
              </div>
            </div>

            {/* ── Permission not loaded fallback ── */}
            {permissions.length === 0 ? (
              <div className="py-16 text-center text-gray-500 text-sm">
                No system permissions defined. Run the permission seeder to populate.
              </div>
            ) : (
              <div className="space-y-10">
                {SIDEBAR_GROUPS.map((group) => {
                  const groupAccent = accentClasses[group.accentColor] ?? accentClasses["sky"];

                  // Skip groups where none of the modules have any API-known permissions
                  const hasAnyKnownPerm = group.modules.some(
                    (m) =>
                      m.visibilityPermissions.some((k) => permissionByName.has(k)) ||
                      m.granularPermissions.some((p) => permissionByName.has(p.key))
                  );

                  return (
                    <div key={group.heading} className="space-y-3">
                      {/* ── Group heading divider ── */}
                      <div className="flex items-center gap-3 pt-1">
                        <p className={`text-[11px] font-bold uppercase tracking-widest shrink-0 ${groupAccent.groupHeading}`}>
                          {group.heading}
                        </p>
                        <div className="flex-1 h-px bg-white/5" />
                      </div>

                      {/* ── Module cards ── */}
                      <div className="space-y-3">
                        {group.modules.map((module) => {
                          const accent = accentClasses[module.accentColor] ?? groupAccent;
                          const alwaysVisible = module.visibilityPermissions.length === 0;
                          const visibilityKnown = module.visibilityPermissions.some((k) =>
                            permissionByName.has(k)
                          );
                          const moduleVisible = isModuleVisible(module);

                          // Known granular perms for this module
                          const knownGranular = module.granularPermissions.filter((p) =>
                            permissionByName.has(p.key)
                          );

                          // Skip entirely if module has no known permissions AND not always-visible
                          if (!alwaysVisible && !visibilityKnown && knownGranular.length === 0) {
                            return null;
                          }

                          return (
                            <div
                              key={module.id}
                              className={`rounded-2xl border bg-[#15171e]/60 overflow-hidden transition-all duration-300 ${
                                moduleVisible
                                  ? accent.border
                                  : "border-white/8 border-dashed"
                              }`}
                            >
                              {/* ── Card Header ── */}
                              <div
                                className={`px-5 py-4 border-b transition-colors duration-200 ${
                                  moduleVisible
                                    ? `${accent.headerBg} border-white/5`
                                    : "bg-white/[0.015] border-white/5"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-4">
                                  {/* Left: Icon + Label */}
                                  <div className="flex items-center gap-3">
                                    <div
                                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border transition-all duration-200 ${
                                        moduleVisible
                                          ? `${accent.badge}`
                                          : "bg-white/5 border-white/10 grayscale"
                                      }`}
                                    >
                                      <span className={moduleVisible ? accent.icon : "text-gray-600"}>
                                        {module.icon}
                                      </span>
                                    </div>
                                    <div>
                                      <h4
                                        className={`text-sm font-bold leading-none transition-colors duration-200 ${
                                          moduleVisible ? "text-white" : "text-gray-500 line-through decoration-gray-600"
                                        }`}
                                      >
                                        {module.label}
                                      </h4>
                                      {alwaysVisible ? (
                                        <span className={`inline-flex items-center gap-1 mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                                          moduleVisible ? accent.visibleBadge : "bg-white/5 text-gray-500 border border-white/10"
                                        }`}>
                                          <Lock size={9} />
                                          {moduleVisible
                                            ? "Always Visible — UI toggle only"
                                            : "UI Hidden (no backend permission gate)"}
                                        </span>
                                      ) : (
                                        <p className="text-gray-500 text-[11px] mt-0.5">
                                          Visibility:{" "}
                                          <code className="text-gray-400 font-mono text-[10px]">
                                            {module.visibilityPermissions.join(" | ")}
                                          </code>
                                        </p>
                                      )}
                                    </div>
                                  </div>

                                  {/* Right: Visibility toggle — shown for ALL modules */}
                                  <div className="flex items-center gap-2.5 shrink-0">
                                    <span
                                      className={`text-[11px] font-semibold transition-colors duration-200 ${
                                        moduleVisible ? accent.icon : "text-gray-500"
                                      }`}
                                    >
                                      {moduleVisible ? (
                                        <span className="flex items-center gap-1">
                                          <Eye size={12} /> Visible
                                        </span>
                                      ) : (
                                        <span className="flex items-center gap-1">
                                          <EyeOff size={12} /> Hidden
                                        </span>
                                      )}
                                    </span>
                                    {(alwaysVisible || visibilityKnown) && (
                                      <ToggleSwitch
                                        isOn={moduleVisible}
                                        onToggle={() => toggleModuleVisibility(module)}
                                        colorOn={accent.toggleOn}
                                      />
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* ── Hidden state banner ── */}
                              {!moduleVisible && (
                                <div className="flex items-center gap-2.5 px-5 py-2.5 bg-white/[0.02] border-b border-white/5">
                                  <EyeOff size={13} className="text-gray-600 shrink-0" />
                                  <p className="text-gray-600 text-[11px]">
                                    {alwaysVisible
                                      ? "This module is hidden in the UI preview. Since it has no backend permission gate, this is a local note only — all users will still see it until a backend permission is configured."
                                      : "This module is hidden from the sidebar for users with this role. Toggle it ON to make it visible again."}
                                  </p>
                                </div>
                              )}

                              {/* ── Granular permissions grid — auto-hidden when module is off ── */}
                              {moduleVisible && knownGranular.length > 0 && (
                                <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                                  {knownGranular.map((def) => {
                                    const id = permissionByName.get(def.key)!;
                                    const isChecked = assignedIds.has(id);

                                    return (
                                      <div
                                        key={def.key}
                                        onClick={() => toggleById(id)}
                                        className={`
                                          flex gap-3 p-3 rounded-xl border transition-all duration-150 cursor-pointer select-none
                                          ${isChecked
                                            ? accent.cardActive
                                            : "bg-white/[0.02] border-white/5 hover:border-white/10 hover:bg-white/[0.04]"
                                          }
                                        `}
                                      >
                                        <div className="shrink-0 mt-0.5">
                                          {isChecked ? (
                                            <CheckSquare size={15} className={accent.icon} />
                                          ) : (
                                            <Square size={15} className="text-gray-600" />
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
                              )}

                              {/* No granular perms & module visible & not always-visible: subtle note */}
                              {moduleVisible && knownGranular.length === 0 && !alwaysVisible && (
                                <div className="px-5 py-3">
                                  <p className="text-gray-600 text-xs italic">
                                    Visibility is controlled by the toggle above. No additional action-level permissions.
                                  </p>
                                </div>
                              )}

                              {/* Always-visible, visible, no granular perms */}
                              {moduleVisible && knownGranular.length === 0 && alwaysVisible && (
                                <div className="px-5 py-3">
                                  <p className="text-gray-600 text-xs italic">
                                    No action-level permissions for this module. Visibility is managed by the toggle.
                                  </p>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                {/* ── Uncategorised fallback ── */}
                {uncategorised.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 pt-1">
                      <p className="text-[11px] font-bold uppercase tracking-widest text-gray-500 shrink-0">
                        Other Permissions
                      </p>
                      <div className="flex-1 h-px bg-white/5" />
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-[#15171e]/60 overflow-hidden">
                      <div className="px-5 py-4 border-b border-white/5 bg-white/[0.02]">
                        <h4 className="text-sm font-bold text-white flex items-center gap-2">
                          <Shield size={14} className="text-gray-400" />
                          Additional Permissions
                        </h4>
                        <p className="text-gray-500 text-xs mt-0.5">
                          System permissions not yet mapped to a sidebar module.
                        </p>
                      </div>
                      <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                        {uncategorised.map((perm) => {
                          const isChecked = assignedIds.has(perm.id);
                          return (
                            <div
                              key={perm.id}
                              onClick={() => toggleById(perm.id)}
                              className={`
                                flex gap-3 p-3 rounded-xl border transition-all duration-150 cursor-pointer select-none
                                ${isChecked
                                  ? "bg-blue-500/5 border-blue-500/20"
                                  : "bg-white/[0.02] border-white/5 hover:border-white/10 hover:bg-white/[0.04]"
                                }
                              `}
                            >
                              <div className="shrink-0 mt-0.5">
                                {isChecked ? (
                                  <CheckSquare size={15} className="text-blue-400" />
                                ) : (
                                  <Square size={15} className="text-gray-600" />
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
                  </div>
                )}
              </div>
            )}

            {/* ── Bottom action bar ── */}
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/5">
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
                className="flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-500 hover:bg-blue-400 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-lg shadow-blue-500/20 transition-all"
              >
                <Save size={16} />
                {saving ? "Saving…" : "Save Permissions"}
              </button>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
};

export default PermissionAssignment;
