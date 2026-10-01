import { useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { NAV_ITEM_PERMISSIONS } from "../config/routePermissions";
import { useTheme } from "../context/ThemeContext";
import {
  LayoutDashboard,
  Users,
  Building2,
  ChevronLeft,
  ChevronRight,
  Layers,
  TrendingUp,
  Target,
  FileText,
  FileCheck2,
  ClipboardList,
  GitPullRequestArrow,
  Rocket,
  LifeBuoy,
  BarChart3,
  LineChart,
  UserCheck,
  ShieldAlert,
  MessageSquare,
  BookOpen,
  HeartPulse,
  BrainCircuit,
  Settings,
  Sun,
  Moon,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface NavItem {
  label: string;
  to: string;
  icon: ReactNode;
}

interface NavGroup {
  heading: string;
  items: NavItem[];
}

// ─── Navigation structure (matches mockup exactly) ────────────────────────────

const NAV_GROUPS: NavGroup[] = [
  {
    heading: "Main",
    items: [
      { label: "Dashboard", to: "/dashboard", icon: <LayoutDashboard size={17} /> },
    ],
  },
  {
    heading: "Clients",
    items: [
      { label: "Organizations", to: "/organizations", icon: <Building2 size={17} /> },
      { label: "Contacts",      to: "/contacts",      icon: <Users size={17} /> },
    ],
  },
  {
    heading: "Sales Pipeline",
    items: [
      { label: "Lead Management",        to: "/leads",           icon: <TrendingUp size={17} /> },
      { label: "Opportunity Management", to: "/opportunities",   icon: <Target size={17} /> },
      { label: "Proposal Management",    to: "/proposals",       icon: <FileText size={17} /> },
    ],
  },
  {
    heading: "Legal & Finance",
    items: [
      { label: "Agreement & Contract", to: "/agreements",      icon: <FileCheck2 size={17} /> },
      { label: "Purchase Order",       to: "/purchase-orders", icon: <ClipboardList size={17} /> },
      { label: "Payment Tracking",     to: "/payment-tracking",icon: <LineChart size={17} /> },
    ],
  },
  {
    heading: "Project Delivery",
    items: [
      { label: "Project Lifecycle",   to: "/projects",            icon: <Rocket size={17} /> },
      { label: "Change Requests",     to: "/change-requests",     icon: <GitPullRequestArrow size={17} /> },
      { label: "Risk Management",     to: "/risk-management",     icon: <ShieldAlert size={17} /> },
    ],
  },
  {
    heading: "Support & Relations",
    items: [
      { label: "Post-Go-Live & Tickets", to: "/support-tickets",       icon: <LifeBuoy size={17} /> },
      { label: "Client Comms Log",      to: "/client-communications", icon: <BookOpen size={17} /> },
    ],
  },
  {
    heading: "Customer Intelligence",
    items: [
      { label: "Health Scorecard",   to: "/health-scorecard",    icon: <HeartPulse size={17} /> },
    ],
  },
  {
    heading: "Resources",
    items: [
      { label: "Knowledge Hub", to: "/knowledge-hub", icon: <BookOpen size={17} /> },
      { label: "Reports & Analytics", to: "/reports", icon: <BarChart3 size={17} /> },
    ],
  },
  {
    heading: "System",
    items: [
      { label: "Users",                  to: "/users",                 icon: <Users size={17} /> },
      { label: "Roles",                  to: "/roles",                 icon: <Layers size={17} /> },
      { label: "Audit Logs",             to: "/audit-logs",            icon: <ShieldAlert size={17} /> },
    ],
  },
];

// ─── Component ────────────────────────────────────────────────────────────────

const Sidebar = () => {
  const [collapsed, setCollapsed] = useState(false);
  const { hasAnyPermission } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const filteredNavGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      const required = NAV_ITEM_PERMISSIONS[item.to];
      if (!required) return true;
      return hasAnyPermission(required);
    }),
  })).filter((group) => group.items.length > 0);

  return (
    <aside
      style={{ background: "var(--bg-surface)", borderColor: "var(--border)" }}
      className={`
        relative flex flex-col border-r
        transition-all duration-300 ease-in-out shrink-0
        ${collapsed ? "w-16" : "w-60"}
      `}
    >
      {/* ── Logo ── */}
      <div
        style={{ borderColor: "var(--border)" }}
        className={`flex items-center border-b h-16 transition-all duration-300 overflow-hidden ${
          collapsed ? "justify-center px-2" : "justify-start px-5"
        }`}
      >
        {collapsed ? (
          <img
            src="/paymedia-orbit-icon.png"
            alt="PayMedia Orbit"
            className="w-8 h-8 object-contain transition-all duration-200"
          />
        ) : (
          <img
            src="/paymedia-orbit-logo.png"
            alt="PayMedia Orbit"
            className="h-9 max-w-[160px] w-auto object-contain object-left transition-all duration-200"
          />
        )}
      </div>

      {/* ── Navigation ── */}
      <nav className="flex-1 overflow-y-auto py-3 scrollbar-none">
        {filteredNavGroups.map((group, groupIndex) => (
          <div
            key={group.heading}
            className={groupIndex > 0 ? "mt-4" : ""}
          >
            {/* Group label */}
            {!collapsed && (
              <p className="px-4 mb-1 text-[10px] font-semibold uppercase tracking-widest text-gray-500">
                {group.heading}
              </p>
            )}

            {/* Nav items */}
            <ul className="space-y-0.5 px-2">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium
                       transition-all duration-150
                       ${isActive
                         ? "bg-blue-500/15 text-blue-400"
                         : "text-gray-400 hover:bg-white/5 hover:text-white"
                       }`
                    }
                    title={collapsed ? item.label : undefined}
                  >
                    <span className="shrink-0">{item.icon}</span>
                    {!collapsed && (
                      <span className="whitespace-nowrap truncate">{item.label}</span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* ── Bottom bar: Settings + theme toggle ── */}
      <div className="shrink-0 border-t border-white/5 px-2 py-2 flex items-center gap-1">
        <NavLink
          to="/settings"
          id="sidebar-settings-link"
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium
             transition-all duration-150 flex-1
             ${isActive
               ? "bg-blue-500/15 text-blue-400"
               : "text-gray-400 hover:bg-white/5 hover:text-white"
             }`
          }
          title={collapsed ? "Settings" : undefined}
        >
          <span className="shrink-0"><Settings size={17} /></span>
          {!collapsed && <span className="whitespace-nowrap truncate">Settings</span>}
        </NavLink>

        {/* Quick theme toggle icon */}
        <button
          id="sidebar-theme-toggle"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          title={isDark ? "Switch to Light" : "Switch to Dark"}
          className="
            w-9 h-9 rounded-xl flex items-center justify-center shrink-0
            text-gray-400 hover:bg-white/5 hover:text-white
            transition-all duration-150
          "
        >
          {isDark ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>

      {/* ── Collapse toggle ── */}
      <button
        onClick={() => setCollapsed((current) => !current)}
        className="
          absolute -right-3 top-1/2 -translate-y-1/2
          w-6 h-6 rounded-full bg-[#1e2028] border border-white/10
          flex items-center justify-center text-gray-400
          hover:text-white hover:border-blue-500/50
          transition-all duration-150 z-10
        "
        aria-label="Toggle sidebar"
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </aside>
  );
};

export default Sidebar;
