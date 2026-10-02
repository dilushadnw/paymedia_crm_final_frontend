import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Shield,
  ArrowLeft,
  Save,
  X,
  CheckCircle,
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
  RotateCcw,
  Eye,
  Pencil,
  Ban,
  ChevronDown,
  Info,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  getPermissions,
  getRoleDetails,
  updateRolePermissions,
  type PermissionResponse,
} from "../../services/roleService";

// â”€â”€â”€ Types â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

/** The three access levels for any module */
type AccessLevel = "none" | "view" | "edit";

interface ModuleDef {
  id: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  accentColor: string;
  /** Permission keys that grant VIEW-level access (tab visible, read-only) */
  viewPermissions: string[];
  /** Permission keys that grant EDIT-level access (full CRUD) */
  editPermissions: string[];
}

interface GroupDef {
  heading: string;
  accentColor: string;
  modules: ModuleDef[];
}

// â”€â”€â”€ Module Permission Map â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const MODULE_GROUPS: GroupDef[] = [
  {
    heading: "Clients",
    accentColor: "sky",
    modules: [
      {
        id: "organizations",
        label: "Organizations",
        description: "Client organization records & onboarding.",
        icon: <Building2 size={18} />,
        accentColor: "sky",
        viewPermissions: ["CLIENT_ONBOARDING_VIEW"],
        editPermissions: [
          "MANAGE_ORGANIZATIONS",
          "CLIENT_ONBOARDING_VIEW",
          "CLIENT_ONBOARDING_CREATE",
          "CLIENT_ONBOARDING_UPDATE",
          "CLIENT_ONBOARDING_DELETE",
          "MANAGE_CLIENT_ONBOARDINGS",
        ],
      },
      {
        id: "contacts",
        label: "Contacts",
        description: "Individual contact profiles and history.",
        icon: <Users size={18} />,
        accentColor: "sky",
        viewPermissions: [],
        editPermissions: ["MANAGE_CONTACTS"],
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
        description: "Capture and track inbound leads.",
        icon: <TrendingUp size={18} />,
        accentColor: "indigo",
        viewPermissions: [],
        editPermissions: ["MANAGE_LEADS"],
      },
      {
        id: "opportunities",
        label: "Opportunity Management",
        description: "Sales pipeline and deal tracking.",
        icon: <Target size={18} />,
        accentColor: "indigo",
        viewPermissions: [],
        editPermissions: ["MANAGE_OPPORTUNITIES"],
      },
      {
        id: "proposals",
        label: "Proposal Management",
        description: "Create and send client proposals.",
        icon: <FileText size={18} />,
        accentColor: "indigo",
        viewPermissions: [],
        editPermissions: ["MANAGE_PROPOSALS"],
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
        description: "Legal contracts and signed agreements.",
        icon: <FileCheck2 size={18} />,
        accentColor: "violet",
        viewPermissions: [],
        editPermissions: ["MANAGE_AGREEMENTS"],
      },
      {
        id: "purchase_orders",
        label: "Purchase Orders",
        description: "PO documents, approval and tracking.",
        icon: <ClipboardList size={18} />,
        accentColor: "violet",
        viewPermissions: ["PURCHASE_ORDER_VIEW", "PURCHASE_ORDER_DOWNLOAD"],
        editPermissions: [
          "MANAGE_PURCHASE_ORDERS",
          "PURCHASE_ORDER_VIEW",
          "PURCHASE_ORDER_CREATE",
          "PURCHASE_ORDER_UPDATE",
          "PURCHASE_ORDER_DELETE",
          "PURCHASE_ORDER_UPLOAD",
          "PURCHASE_ORDER_DOWNLOAD",
          "PURCHASE_ORDER_APPROVE",
          "PURCHASE_ORDER_CONVERT",
        ],
      },
      {
        id: "payment_tracking",
        label: "Payment Tracking",
        description: "Invoice milestones and billing records.",
        icon: <LineChart size={18} />,
        accentColor: "violet",
        viewPermissions: ["ACCESS_PAYMENT_TRACKING", "BILLING_VIEW"],
        editPermissions: [
          "ACCESS_PAYMENT_TRACKING",
          "BILLING_VIEW",
          "BILLING_CREATE",
          "BILLING_UPDATE",
          "MANAGE_BILLING",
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
        description: "End-to-end project delivery management.",
        icon: <Rocket size={18} />,
        accentColor: "sky",
        viewPermissions: ["PROJECT_VIEW"],
        editPermissions: [
          "PROJECT_VIEW",
          "PROJECT_CREATE",
          "PROJECT_UPDATE",
          "PROJECT_DELETE",
          "MANAGE_PROJECTS",
        ],
      },
      {
        id: "change_requests",
        label: "Change Requests",
        description: "Track scope changes and approvals.",
        icon: <GitPullRequestArrow size={18} />,
        accentColor: "sky",
        viewPermissions: ["PROJECT_VIEW"],
        editPermissions: [
          "PROJECT_VIEW",
          "PROJECT_CREATE",
          "PROJECT_UPDATE",
          "MANAGE_PROJECTS",
        ],
      },
      {
        id: "resource_management",
        label: "Resource Management",
        description: "Team profiles, allocation and forecasting.",
        icon: <UserCheck size={18} />,
        accentColor: "sky",
        viewPermissions: ["RESOURCE_VIEW", "RESOURCE_FORECAST"],
        editPermissions: [
          "RESOURCE_VIEW",
          "RESOURCE_CREATE",
          "RESOURCE_UPDATE",
          "RESOURCE_DELETE",
          "RESOURCE_ALLOCATE",
          "RESOURCE_APPROVE",
          "RESOURCE_FORECAST",
          "RESOURCE_REPORTS",
          "MANAGE_RESOURCES",
        ],
      },
      {
        id: "risk_management",
        label: "Risk Management",
        description: "Risk registers, mitigation and reviews.",
        icon: <ShieldAlert size={18} />,
        accentColor: "amber",
        viewPermissions: ["RISK_VIEW"],
        editPermissions: [
          "MANAGE_RISKS",
          "RISK_VIEW",
          "RISK_CREATE",
          "RISK_EDIT",
          "RISK_DELETE",
          "RISK_ASSIGN",
          "RISK_REVIEW",
          "RISK_REPORT",
          "RISK_ADMIN",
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
        description: "Client support tickets after deployment.",
        icon: <LifeBuoy size={18} />,
        accentColor: "teal",
        viewPermissions: ["ACCESS_SUPPORT_TICKETS"],
        editPermissions: ["ACCESS_SUPPORT_TICKETS"],
      },
      {
        id: "client_comms",
        label: "Client Comms Log",
        description: "Logged communications with clients.",
        icon: <BookOpen size={18} />,
        accentColor: "teal",
        viewPermissions: ["ACCESS_CLIENT_COMMS"],
        editPermissions: ["ACCESS_CLIENT_COMMS"],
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
        description: "Client health scores and churn prediction.",
        icon: <HeartPulse size={18} />,
        accentColor: "pink",
        viewPermissions: ["ACCESS_HEALTH_SCORECARD"],
        editPermissions: ["ACCESS_HEALTH_SCORECARD"],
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
        description: "Document library and knowledge base.",
        icon: <BookOpen size={18} />,
        accentColor: "emerald",
        viewPermissions: ["ACCESS_KNOWLEDGE_HUB"],
        editPermissions: ["ACCESS_KNOWLEDGE_HUB"],
      },
      {
        id: "reports",
        label: "Reports & Analytics",
        description: "Executive dashboards and analytics.",
        icon: <BarChart3 size={18} />,
        accentColor: "emerald",
        viewPermissions: ["VIEW_ANALYTICS"],
        editPermissions: ["VIEW_ANALYTICS"],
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
        description: "Manage system user accounts.",
        icon: <Users size={18} />,
        accentColor: "rose",
        viewPermissions: [],
        editPermissions: ["MANAGE_USERS"],
      },
      {
        id: "roles",
        label: "Roles & Permissions",
        description: "Configure role-based access control.",
        icon: <Layers size={18} />,
        accentColor: "rose",
        viewPermissions: [],
        editPermissions: ["MANAGE_ROLES"],
      },
    ],
  },
];

// â”€â”€â”€ Default Configurations Per Role â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

type RoleModuleDefault = Record<string, AccessLevel>;

const ROLE_DEFAULTS: Record<string, RoleModuleDefault | "ALL_EDIT"> = {
  ADMIN: "ALL_EDIT",
  SALES: {
    organizations: "edit",
    contacts: "edit",
    leads: "edit",
    opportunities: "edit",
    proposals: "edit",
    agreements: "none",
    purchase_orders: "edit",
    payment_tracking: "view",
    projects: "none",
    change_requests: "none",
    resource_management: "none",
    risk_management: "none",
    support_tickets: "view",
    client_comms: "view",
    health_scorecard: "view",
    knowledge_hub: "view",
    reports: "view",
    users: "none",
    roles: "none",
  },
  PROJECT_MANAGER: {
    organizations: "view",
    contacts: "none",
    leads: "none",
    opportunities: "none",
    proposals: "none",
    agreements: "none",
    purchase_orders: "none",
    payment_tracking: "view",
    projects: "edit",
    change_requests: "edit",
    resource_management: "edit",
    risk_management: "none",
    support_tickets: "view",
    client_comms: "view",
    health_scorecard: "view",
    knowledge_hub: "view",
    reports: "view",
    users: "none",
    roles: "none",
  },
  RESOURCE_MANAGER: {
    organizations: "none",
    contacts: "none",
    leads: "none",
    opportunities: "none",
    proposals: "none",
    agreements: "none",
    purchase_orders: "none",
    payment_tracking: "none",
    projects: "none",
    change_requests: "none",
    resource_management: "edit",
    risk_management: "none",
    support_tickets: "view",
    client_comms: "view",
    health_scorecard: "none",
    knowledge_hub: "view",
    reports: "view",
    users: "none",
    roles: "none",
  },
  EXECUTIVE: {
    organizations: "view",
    contacts: "none",
    leads: "view",
    opportunities: "view",
    proposals: "view",
    agreements: "view",
    purchase_orders: "view",
    payment_tracking: "view",
    projects: "view",
    change_requests: "view",
    resource_management: "view",
    risk_management: "none",
    support_tickets: "view",
    client_comms: "view",
    health_scorecard: "view",
    knowledge_hub: "view",
    reports: "view",
    users: "none",
    roles: "none",
  },
  FINANCE: {
    organizations: "none",
    contacts: "none",
    leads: "none",
    opportunities: "none",
    proposals: "none",
    agreements: "none",
    purchase_orders: "edit",
    payment_tracking: "edit",
    projects: "none",
    change_requests: "none",
    resource_management: "view",
    risk_management: "none",
    support_tickets: "none",
    client_comms: "none",
    health_scorecard: "none",
    knowledge_hub: "view",
    reports: "view",
    users: "none",
    roles: "none",
  },
  LEGAL: {
    organizations: "none",
    contacts: "none",
    leads: "none",
    opportunities: "none",
    proposals: "none",
    agreements: "edit",
    purchase_orders: "none",
    payment_tracking: "none",
    projects: "none",
    change_requests: "none",
    resource_management: "none",
    risk_management: "none",
    support_tickets: "none",
    client_comms: "none",
    health_scorecard: "none",
    knowledge_hub: "view",
    reports: "view",
    users: "none",
    roles: "none",
  },
  HR: {
    organizations: "none",
    contacts: "none",
    leads: "none",
    opportunities: "none",
    proposals: "none",
    agreements: "none",
    purchase_orders: "none",
    payment_tracking: "none",
    projects: "none",
    change_requests: "none",
    resource_management: "edit",
    risk_management: "none",
    support_tickets: "none",
    client_comms: "none",
    health_scorecard: "none",
    knowledge_hub: "view",
    reports: "none",
    users: "none",
    roles: "none",
  },
};

// â”€â”€â”€ Accent colour lookup â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const ACCENT: Record<string, {
  groupText: string;
  border: string;
  headerBg: string;
  iconBox: string;
  iconText: string;
  noneActive: string;
  viewActive: string;
  editActive: string;
}> = {
  sky: {
    groupText: "text-sky-400",
    border: "border-sky-500/30",
    headerBg: "bg-sky-500/6",
    iconBox: "bg-sky-500/12 border-sky-500/25",
    iconText: "text-sky-400",
    noneActive: "bg-gray-700/60 border-gray-500/40 text-gray-300",
    viewActive: "bg-sky-500/15 border-sky-500/40 text-sky-300",
    editActive: "bg-sky-500/25 border-sky-400/60 text-sky-200",
  },
  indigo: {
    groupText: "text-indigo-400",
    border: "border-indigo-500/30",
    headerBg: "bg-indigo-500/6",
    iconBox: "bg-indigo-500/12 border-indigo-500/25",
    iconText: "text-indigo-400",
    noneActive: "bg-gray-700/60 border-gray-500/40 text-gray-300",
    viewActive: "bg-indigo-500/15 border-indigo-500/40 text-indigo-300",
    editActive: "bg-indigo-500/25 border-indigo-400/60 text-indigo-200",
  },
  violet: {
    groupText: "text-violet-400",
    border: "border-violet-500/30",
    headerBg: "bg-violet-500/6",
    iconBox: "bg-violet-500/12 border-violet-500/25",
    iconText: "text-violet-400",
    noneActive: "bg-gray-700/60 border-gray-500/40 text-gray-300",
    viewActive: "bg-violet-500/15 border-violet-500/40 text-violet-300",
    editActive: "bg-violet-500/25 border-violet-400/60 text-violet-200",
  },
  amber: {
    groupText: "text-amber-400",
    border: "border-amber-500/30",
    headerBg: "bg-amber-500/6",
    iconBox: "bg-amber-500/12 border-amber-500/25",
    iconText: "text-amber-400",
    noneActive: "bg-gray-700/60 border-gray-500/40 text-gray-300",
    viewActive: "bg-amber-500/15 border-amber-500/40 text-amber-300",
    editActive: "bg-amber-500/25 border-amber-400/60 text-amber-200",
  },
  teal: {
    groupText: "text-teal-400",
    border: "border-teal-500/30",
    headerBg: "bg-teal-500/6",
    iconBox: "bg-teal-500/12 border-teal-500/25",
    iconText: "text-teal-400",
    noneActive: "bg-gray-700/60 border-gray-500/40 text-gray-300",
    viewActive: "bg-teal-500/15 border-teal-500/40 text-teal-300",
    editActive: "bg-teal-500/25 border-teal-400/60 text-teal-200",
  },
  pink: {
    groupText: "text-pink-400",
    border: "border-pink-500/30",
    headerBg: "bg-pink-500/6",
    iconBox: "bg-pink-500/12 border-pink-500/25",
    iconText: "text-pink-400",
    noneActive: "bg-gray-700/60 border-gray-500/40 text-gray-300",
    viewActive: "bg-pink-500/15 border-pink-500/40 text-pink-300",
    editActive: "bg-pink-500/25 border-pink-400/60 text-pink-200",
  },
  emerald: {
    groupText: "text-emerald-400",
    border: "border-emerald-500/30",
    headerBg: "bg-emerald-500/6",
    iconBox: "bg-emerald-500/12 border-emerald-500/25",
    iconText: "text-emerald-400",
    noneActive: "bg-gray-700/60 border-gray-500/40 text-gray-300",
    viewActive: "bg-emerald-500/15 border-emerald-500/40 text-emerald-300",
    editActive: "bg-emerald-500/25 border-emerald-400/60 text-emerald-200",
  },
  rose: {
    groupText: "text-rose-400",
    border: "border-rose-500/30",
    headerBg: "bg-rose-500/6",
    iconBox: "bg-rose-500/12 border-rose-500/25",
    iconText: "text-rose-400",
    noneActive: "bg-gray-700/60 border-gray-500/40 text-gray-300",
    viewActive: "bg-rose-500/15 border-rose-500/40 text-rose-300",
    editActive: "bg-rose-500/25 border-rose-400/60 text-rose-200",
  },
};

// â”€â”€â”€ Helper: Derive AccessLevel from current assignedIds â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function deriveLevel(
  module: ModuleDef,
  assignedIds: Set<string>,
  nameToId: Map<string, string>
): AccessLevel {
  const hasAny = (keys: string[]) =>
    keys.some((k) => {
      const id = nameToId.get(k);
      return id ? assignedIds.has(id) : false;
    });

  const editOnlyKeys = module.editPermissions.filter(
    (k) => !module.viewPermissions.includes(k)
  );

  if (editOnlyKeys.length > 0 && hasAny(editOnlyKeys)) return "edit";
  if (module.editPermissions.length > 0 && module.viewPermissions.length === 0 && hasAny(module.editPermissions)) return "edit";
  if (module.viewPermissions.length > 0 && hasAny(module.viewPermissions)) return "view";
  return "none";
}

// â”€â”€â”€ Helper: Apply an AccessLevel to assignedIds â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function applyLevel(
  module: ModuleDef,
  level: AccessLevel,
  prev: Set<string>,
  nameToId: Map<string, string>
): Set<string> {
  const updated = new Set(prev);

  // Remove all permissions for this module first
  [...module.viewPermissions, ...module.editPermissions].forEach((key) => {
    const id = nameToId.get(key);
    if (id) updated.delete(id);
  });

  if (level === "view") {
    module.viewPermissions.forEach((key) => {
      const id = nameToId.get(key);
      if (id) updated.add(id);
    });
  } else if (level === "edit") {
    module.editPermissions.forEach((key) => {
      const id = nameToId.get(key);
      if (id) updated.add(id);
    });
  }

  return updated;
}

// â”€â”€â”€ AccessLevelSelector Component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const levelDefs: { value: AccessLevel; label: string; icon: React.ReactNode; desc: string }[] = [
  { value: "none",  label: "No Access", icon: <Ban    size={13} />, desc: "Tab hidden, routes blocked" },
  { value: "view",  label: "View Only", icon: <Eye    size={13} />, desc: "Read-only, no actions" },
  { value: "edit",  label: "Editable",  icon: <Pencil size={13} />, desc: "Full create, edit & delete" },
];

interface AccessSelectorProps {
  moduleId: string;
  current: AccessLevel;
  accent: typeof ACCENT[string];
  hasViewPerms: boolean;
  onChange: (level: AccessLevel) => void;
}

const AccessSelector = ({ moduleId, current, accent, hasViewPerms, onChange }: AccessSelectorProps) => {
  const available = hasViewPerms ? levelDefs : levelDefs.filter(l => l.value !== "view");

  return (
    <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/6">
      {available.map((lvl) => {
        const isActive = current === lvl.value;
        let activeClass = "";
        if (isActive) {
          if (lvl.value === "none") activeClass = accent.noneActive;
          else if (lvl.value === "view") activeClass = accent.viewActive;
          else activeClass = accent.editActive;
        }
        return (
          <button
            key={lvl.value}
            type="button"
            id={`access-${moduleId}-${lvl.value}`}
            title={lvl.desc}
            onClick={() => onChange(lvl.value)}
            className={`
              flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold
              border transition-all duration-150 select-none
              ${isActive
                ? `${activeClass} shadow-sm`
                : "border-transparent text-gray-500 hover:text-gray-300 hover:bg-white/5"
              }
            `}
          >
            {lvl.icon}
            <span className="hidden sm:inline">{lvl.label}</span>
          </button>
        );
      })}
    </div>
  );
};

// â”€â”€â”€ Level Badge â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const LevelBadge = ({ level }: { level: AccessLevel }) => {
  if (level === "none") return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-700/50 text-gray-400 border border-gray-600/30">
      <Ban size={9} /> No Access
    </span>
  );
  if (level === "view") return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/10 text-sky-400 border border-sky-500/20">
      <Eye size={9} /> View Only
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
      <Pencil size={9} /> Editable
    </span>
  );
};

// â”€â”€â”€ Stats bar â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const PermissionStats = ({ moduleLevels }: { moduleLevels: Record<string, AccessLevel> }) => {
  const allModules = MODULE_GROUPS.flatMap(g => g.modules);
  const total = allModules.length;
  const noneCount = allModules.filter(m => moduleLevels[m.id] === "none").length;
  const viewCount = allModules.filter(m => moduleLevels[m.id] === "view").length;
  const editCount = allModules.filter(m => moduleLevels[m.id] === "edit").length;

  return (
    <div className="flex items-center gap-5 text-xs flex-wrap">
      <div className="flex items-center gap-1.5 text-gray-500">
        <Ban size={11} />
        <span className="text-gray-300 font-semibold">{noneCount}</span>
        <span>hidden</span>
      </div>
      <div className="flex items-center gap-1.5 text-gray-500">
        <Eye size={11} />
        <span className="text-sky-400 font-semibold">{viewCount}</span>
        <span>view-only</span>
      </div>
      <div className="flex items-center gap-1.5 text-gray-500">
        <Pencil size={11} />
        <span className="text-emerald-400 font-semibold">{editCount}</span>
        <span>editable</span>
      </div>
      <div className="ml-auto text-gray-600 text-[10px]">{total} total modules</div>
    </div>
  );
};

// â”€â”€â”€ Main Component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const PermissionAssignment = () => {
  const { roleName } = useParams<{ roleName: string }>();
  const navigate = useNavigate();

  const [permissions, setPermissions] = useState<PermissionResponse[]>([]);
  const [assignedIds, setAssignedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(
    new Set(MODULE_GROUPS.map(g => g.heading))
  );

  // Build nameâ†’id lookup
  const nameToId = new Map<string, string>(
    permissions.map((p) => [p.name, p.id])
  );

  // â”€â”€ Load data â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  useEffect(() => {
    const load = async () => {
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
        setError(err.message || "Failed to load permissions");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [roleName]);

  // â”€â”€ Derive module levels â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const moduleLevels: Record<string, AccessLevel> = {};
  MODULE_GROUPS.forEach((group) =>
    group.modules.forEach((m) => {
      moduleLevels[m.id] = deriveLevel(m, assignedIds, nameToId);
    })
  );

  // â”€â”€ Change a single module's level â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const setModuleLevel = useCallback(
    (module: ModuleDef, level: AccessLevel) => {
      setAssignedIds((prev) => applyLevel(module, level, prev, nameToId));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [nameToId.size, assignedIds]
  );

  // â”€â”€ Bulk actions â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const setAllLevels = (level: AccessLevel) => {
    setAssignedIds((prev) => {
      let updated = new Set(prev);
      MODULE_GROUPS.forEach((group) =>
        group.modules.forEach((m) => {
          updated = applyLevel(m, level, updated, nameToId);
        })
      );
      return updated;
    });
  };

  // â”€â”€ Reset to role defaults â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handleResetToDefault = () => {
    const defaults = roleName ? ROLE_DEFAULTS[roleName] : undefined;
    if (!defaults) return;

    if (defaults === "ALL_EDIT") {
      setAllLevels("edit");
    } else {
      setAssignedIds((prev) => {
        let updated = new Set(prev);
        MODULE_GROUPS.forEach((group) =>
          group.modules.forEach((m) => {
            updated = applyLevel(m, "none", updated, nameToId);
          })
        );
        MODULE_GROUPS.forEach((group) =>
          group.modules.forEach((m) => {
            const lvl = (defaults as RoleModuleDefault)[m.id] ?? "none";
            updated = applyLevel(m, lvl, updated, nameToId);
          })
        );
        return updated;
      });
    }

    setResetting(true);
    setTimeout(() => setResetting(false), 1200);
  };

  const hasDefault = roleName ? roleName in ROLE_DEFAULTS : false;

  // â”€â”€ Toggle group expand/collapse â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const toggleGroup = (heading: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      next.has(heading) ? next.delete(heading) : next.add(heading);
      return next;
    });
  };

  // â”€â”€ Save â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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
      setError(err.message || "Failed to save permissions");
    } finally {
      setSaving(false);
    }
  };

  // â”€â”€ Render â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  return (
    <DashboardLayout pageTitle={`Manage Permissions: ${roleName}`}>
      <div className="max-w-5xl space-y-6">

        {/* Back link */}
        <Link
          to={`/roles/${roleName}`}
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={15} />
          Back to Role Details
        </Link>

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-20">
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
          <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-2xl text-sm animate-pulse">
            <CheckCircle size={17} />
            Permissions saved successfully! Redirectingâ€¦
          </div>
        )}

        {/* â”€â”€ Main Form â”€â”€ */}
        {!loading && roleName && (
          <form onSubmit={handleSave} className="space-y-6">

            {/* â”€â”€ Header card â”€â”€ */}
            <div className="rounded-2xl bg-[#15171e]/70 border border-white/6 overflow-hidden">

              {/* Title row */}
              <div className="px-6 py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-white/5">
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Shield className="text-blue-400" size={17} />
                    Manage Permissions
                    <span className="ml-1 px-2.5 py-0.5 text-xs font-bold bg-blue-500/15 text-blue-400 rounded-full border border-blue-500/20 tracking-wide">
                      {roleName}
                    </span>
                  </h3>
                  <p className="text-gray-500 text-xs">
                    Set access level per module:{" "}
                    <span className="text-gray-400 font-medium">No Access</span>,{" "}
                    <span className="text-sky-400 font-medium">View Only</span>, or{" "}
                    <span className="text-emerald-400 font-medium">Editable</span>.
                  </p>
                </div>

                {/* Quick action buttons */}
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <button
                    type="button"
                    id="btn-set-all-view"
                    onClick={() => setAllLevels("view")}
                    title="Set all modules to View Only"
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-300 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/20 hover:border-sky-500/40 rounded-lg transition-all"
                  >
                    <Eye size={12} />
                    All View
                  </button>
                  <button
                    type="button"
                    id="btn-set-all-edit"
                    onClick={() => setAllLevels("edit")}
                    title="Set all modules to Editable"
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 hover:border-emerald-500/40 rounded-lg transition-all"
                  >
                    <Pencil size={12} />
                    All Edit
                  </button>
                  <button
                    type="button"
                    id="btn-set-all-none"
                    onClick={() => setAllLevels("none")}
                    title="Remove all access"
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-400 bg-white/5 hover:bg-white/10 border border-white/8 hover:border-white/15 rounded-lg transition-all"
                  >
                    <Ban size={12} />
                    Clear All
                  </button>

                  {hasDefault && (
                    <>
                      <div className="w-px h-5 bg-white/10" />
                      <button
                        type="button"
                        id="btn-reset-default"
                        onClick={handleResetToDefault}
                        title={`Reset to default configuration for ${roleName}`}
                        className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all duration-200 ${
                          resetting
                            ? "text-amber-300 bg-amber-500/15 border-amber-500/30 scale-95"
                            : "text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/20 hover:border-amber-500/40"
                        }`}
                      >
                        <RotateCcw size={12} className={resetting ? "animate-spin" : ""} />
                        {resetting ? "Reset!" : "Reset to Default"}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* How-to hint */}
              <div className="px-6 py-3 flex items-start gap-3 bg-blue-500/[0.04] border-b border-blue-500/10">
                <Info className="text-blue-400/70 mt-0.5 shrink-0" size={14} />
                <p className="text-gray-500 text-[11px] leading-relaxed">
                  <span className="text-gray-300 font-medium">No Access</span> â€” tab hidden, routes blocked.{" "}
                  <span className="text-sky-400 font-medium">View Only</span> â€” tab visible; create/edit/delete actions are hidden.{" "}
                  <span className="text-emerald-400 font-medium">Editable</span> â€” full CRUD access.
                  Changes take effect on the user's next login.
                </p>
              </div>

              {/* Stats bar */}
              <div className="px-6 py-3">
                <PermissionStats moduleLevels={moduleLevels} />
              </div>
            </div>

            {/* â”€â”€ Module groups â”€â”€ */}
            {permissions.length === 0 ? (
              <div className="py-16 text-center text-gray-500 text-sm">
                No system permissions found. Run the permission seeder to populate.
              </div>
            ) : (
              <div className="space-y-4">
                {MODULE_GROUPS.map((group) => {
                  const gAccent = ACCENT[group.accentColor] ?? ACCENT.sky;
                  const isExpanded = expandedGroups.has(group.heading);

                  const groupModules = group.modules;
                  const editCount = groupModules.filter(m => moduleLevels[m.id] === "edit").length;
                  const viewCount = groupModules.filter(m => moduleLevels[m.id] === "view").length;
                  const noneCount = groupModules.filter(m => moduleLevels[m.id] === "none").length;

                  return (
                    <div key={group.heading} className="rounded-2xl border border-white/6 bg-[#15171e]/60 overflow-hidden">

                      {/* â”€â”€ Group header â”€â”€ */}
                      <button
                        type="button"
                        onClick={() => toggleGroup(group.heading)}
                        className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-white/[0.02] transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <p className={`text-[11px] font-bold uppercase tracking-widest ${gAccent.groupText}`}>
                            {group.heading}
                          </p>
                          <div className="flex items-center gap-1">
                            {editCount > 0 && (
                              <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                {editCount} edit
                              </span>
                            )}
                            {viewCount > 0 && (
                              <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-sky-500/10 text-sky-400 border border-sky-500/20">
                                {viewCount} view
                              </span>
                            )}
                            {noneCount > 0 && (
                              <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-gray-700/40 text-gray-500 border border-gray-600/20">
                                {noneCount} hidden
                              </span>
                            )}
                          </div>
                        </div>
                        <ChevronDown
                          size={14}
                          className={`text-gray-500 transition-transform duration-200 ${isExpanded ? "" : "-rotate-90"}`}
                        />
                      </button>

                      {/* â”€â”€ Module rows â”€â”€ */}
                      {isExpanded && (
                        <div className="border-t border-white/5 divide-y divide-white/[0.04]">
                          {groupModules.map((module) => {
                            const mAccent = ACCENT[module.accentColor] ?? gAccent;
                            const level = moduleLevels[module.id];
                            const hasViewPerms = module.viewPermissions.length > 0;

                            return (
                              <div
                                key={module.id}
                                className={`px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3 transition-colors duration-150 ${
                                  level === "none"
                                    ? "bg-white/[0.01]"
                                    : level === "view"
                                    ? "bg-sky-500/[0.03]"
                                    : "bg-emerald-500/[0.03]"
                                }`}
                              >
                                {/* Left: icon + info */}
                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                  <div
                                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border transition-all duration-200 ${
                                      level === "none"
                                        ? "bg-white/[0.03] border-white/8 grayscale opacity-40"
                                        : `${mAccent.iconBox}`
                                    }`}
                                  >
                                    <span className={level === "none" ? "text-gray-600" : mAccent.iconText}>
                                      {module.icon}
                                    </span>
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <h4 className={`text-sm font-semibold leading-none transition-colors ${
                                        level === "none" ? "text-gray-500" : "text-white"
                                      }`}>
                                        {module.label}
                                      </h4>
                                      <LevelBadge level={level} />
                                    </div>
                                    <p className="text-gray-500 text-[11px] mt-0.5 truncate">
                                      {module.description}
                                    </p>
                                  </div>
                                </div>

                                {/* Right: access selector */}
                                <div className="shrink-0">
                                  <AccessSelector
                                    moduleId={module.id}
                                    current={level}
                                    accent={mAccent}
                                    hasViewPerms={hasViewPerms}
                                    onChange={(newLevel) => setModuleLevel(module, newLevel)}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* â”€â”€ Bottom action bar â”€â”€ */}
            <div className="flex items-center justify-between pt-3 border-t border-white/5">
              <p className="text-gray-600 text-xs hidden sm:block">
                {Object.values(moduleLevels).filter(v => v !== "none").length} of{" "}
                {MODULE_GROUPS.flatMap(g => g.modules).length} modules accessible
              </p>
              <div className="flex items-center gap-3 ml-auto">
                <Link
                  to={`/roles/${roleName}`}
                  className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl transition-all"
                >
                  <X size={15} />
                  Cancel
                </Link>
                <button
                  type="submit"
                  id="btn-save-permissions"
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-blue-500 hover:bg-blue-400 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-lg shadow-blue-500/20 transition-all"
                >
                  <Save size={15} />
                  {saving ? "Saving..." : "Save Permissions"}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
};

export default PermissionAssignment;

