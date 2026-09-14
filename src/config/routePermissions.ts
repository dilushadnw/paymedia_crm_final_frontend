/**
 * Route and navigation permission requirements derived from backend @PreAuthorize annotations.
 * Do not invent business rules — these mirror controller authorization gates.
 */

export const PERMISSIONS = {
  MANAGE_USERS: "MANAGE_USERS",
  MANAGE_ROLES: "MANAGE_ROLES",
  MANAGE_ORGANIZATIONS: "MANAGE_ORGANIZATIONS",
  MANAGE_LEADS: "MANAGE_LEADS",
  MANAGE_CONTACTS: "MANAGE_CONTACTS",
  MANAGE_OPPORTUNITIES: "MANAGE_OPPORTUNITIES",
  MANAGE_PROPOSALS: "MANAGE_PROPOSALS",
  MANAGE_AGREEMENTS: "MANAGE_AGREEMENTS",
  MANAGE_PURCHASE_ORDERS: "MANAGE_PURCHASE_ORDERS",
  MANAGE_BILLING: "MANAGE_BILLING",
  MANAGE_PROJECTS: "MANAGE_PROJECTS",
  MANAGE_CLIENT_ONBOARDINGS: "MANAGE_CLIENT_ONBOARDINGS",
  MANAGE_RESOURCES: "MANAGE_RESOURCES",
  VIEW_ANALYTICS: "VIEW_ANALYTICS",
  PROJECT_VIEW: "PROJECT_VIEW",
  PROJECT_CREATE: "PROJECT_CREATE",
  PROJECT_UPDATE: "PROJECT_UPDATE",
  CLIENT_ONBOARDING_VIEW: "CLIENT_ONBOARDING_VIEW",
  CLIENT_ONBOARDING_CREATE: "CLIENT_ONBOARDING_CREATE",
  CLIENT_ONBOARDING_UPDATE: "CLIENT_ONBOARDING_UPDATE",
  PURCHASE_ORDER_VIEW: "PURCHASE_ORDER_VIEW",
  PURCHASE_ORDER_CREATE: "PURCHASE_ORDER_CREATE",
  PURCHASE_ORDER_UPDATE: "PURCHASE_ORDER_UPDATE",
  BILLING_VIEW: "BILLING_VIEW",
  BILLING_CREATE: "BILLING_CREATE",
  BILLING_UPDATE: "BILLING_UPDATE",
  RESOURCE_VIEW: "RESOURCE_VIEW",
  RESOURCE_CREATE: "RESOURCE_CREATE",
  RESOURCE_UPDATE: "RESOURCE_UPDATE",
  RESOURCE_ALLOCATE: "RESOURCE_ALLOCATE",
  RESOURCE_APPROVE: "RESOURCE_APPROVE",
  // Module-visibility permissions (control sidebar per role)
  ACCESS_PAYMENT_TRACKING: "ACCESS_PAYMENT_TRACKING",
  ACCESS_SUPPORT_TICKETS: "ACCESS_SUPPORT_TICKETS",
  ACCESS_CLIENT_COMMS: "ACCESS_CLIENT_COMMS",
  ACCESS_HEALTH_SCORECARD: "ACCESS_HEALTH_SCORECARD",
  ACCESS_KNOWLEDGE_HUB: "ACCESS_KNOWLEDGE_HUB",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

/** Permissions required to view a module (list/read endpoints). */
export const MODULE_VIEW: Record<string, Permission[]> = {
  dashboard: [PERMISSIONS.VIEW_ANALYTICS],
  organizations: [PERMISSIONS.MANAGE_ORGANIZATIONS],
  contacts: [PERMISSIONS.MANAGE_CONTACTS],
  leads: [PERMISSIONS.MANAGE_LEADS],
  opportunities: [PERMISSIONS.MANAGE_OPPORTUNITIES],
  proposals: [PERMISSIONS.MANAGE_PROPOSALS],
  agreements: [PERMISSIONS.MANAGE_AGREEMENTS],
  purchaseOrders: [PERMISSIONS.PURCHASE_ORDER_VIEW, PERMISSIONS.MANAGE_PURCHASE_ORDERS],
  clientOnboarding: [PERMISSIONS.CLIENT_ONBOARDING_VIEW, PERMISSIONS.MANAGE_CLIENT_ONBOARDINGS],
  projects: [PERMISSIONS.PROJECT_VIEW, PERMISSIONS.MANAGE_PROJECTS],
  changeRequests: [PERMISSIONS.PROJECT_VIEW, PERMISSIONS.MANAGE_PROJECTS, PERMISSIONS.BILLING_VIEW],
  resources: [PERMISSIONS.RESOURCE_VIEW, PERMISSIONS.MANAGE_RESOURCES],
  risks: [PERMISSIONS.RESOURCE_VIEW, PERMISSIONS.MANAGE_RESOURCES],
  users: [PERMISSIONS.MANAGE_USERS],
  roles: [PERMISSIONS.MANAGE_ROLES],
};

/** Permissions required to create records in a module. */
export const MODULE_CREATE: Record<string, Permission[]> = {
  organizations: [PERMISSIONS.MANAGE_ORGANIZATIONS],
  leads: [PERMISSIONS.MANAGE_LEADS],
  proposals: [PERMISSIONS.MANAGE_PROPOSALS],
  agreements: [PERMISSIONS.MANAGE_AGREEMENTS],
  purchaseOrders: [PERMISSIONS.PURCHASE_ORDER_CREATE, PERMISSIONS.MANAGE_PURCHASE_ORDERS],
  clientOnboarding: [PERMISSIONS.CLIENT_ONBOARDING_CREATE, PERMISSIONS.MANAGE_CLIENT_ONBOARDINGS],
  projects: [PERMISSIONS.PROJECT_CREATE, PERMISSIONS.MANAGE_PROJECTS],
  changeRequests: [PERMISSIONS.PROJECT_CREATE, PERMISSIONS.MANAGE_PROJECTS],
  resources: [PERMISSIONS.RESOURCE_CREATE, PERMISSIONS.MANAGE_RESOURCES],
  risks: [PERMISSIONS.RESOURCE_CREATE, PERMISSIONS.MANAGE_RESOURCES],
};

/** Route path prefix → view permissions (any one grants access). */
export const ROUTE_VIEW_PERMISSIONS: Record<string, Permission[]> = {
  "/dashboard": MODULE_VIEW.dashboard,
  "/organizations": MODULE_VIEW.organizations,
  "/contacts": MODULE_VIEW.contacts,
  "/leads": MODULE_VIEW.leads,
  "/opportunities": MODULE_VIEW.opportunities,
  "/proposals": MODULE_VIEW.proposals,
  "/agreements": MODULE_VIEW.agreements,
  "/purchase-orders": MODULE_VIEW.purchaseOrders,
  "/client-onboardings": MODULE_VIEW.clientOnboarding,
  "/projects": MODULE_VIEW.projects,
  "/change-requests": MODULE_VIEW.changeRequests,
  "/resource-management": MODULE_VIEW.resources,
  "/risk-management": MODULE_VIEW.risks,
  "/users": MODULE_VIEW.users,
  "/roles": MODULE_VIEW.roles,
  "/communication": [],
};

/** Nav item path → view permissions. */
export const NAV_ITEM_PERMISSIONS: Record<string, Permission[]> = {
  "/dashboard": MODULE_VIEW.dashboard,
  "/organizations": MODULE_VIEW.organizations,
  "/contacts": MODULE_VIEW.contacts,
  "/leads": MODULE_VIEW.leads,
  "/opportunities": MODULE_VIEW.opportunities,
  "/proposals": MODULE_VIEW.proposals,
  "/purchase-orders": MODULE_VIEW.purchaseOrders,
  "/client-onboardings": MODULE_VIEW.clientOnboarding,
  "/projects": MODULE_VIEW.projects,
  "/change-requests": MODULE_VIEW.changeRequests,
  "/resource-management": MODULE_VIEW.resources,
  "/risk-management": MODULE_VIEW.risks,
  "/agreements": MODULE_VIEW.agreements,
  "/users": MODULE_VIEW.users,
  "/roles": MODULE_VIEW.roles,
  "/communication": [],
  // Permission-gated module-visibility routes
  "/payment-tracking": [PERMISSIONS.ACCESS_PAYMENT_TRACKING, PERMISSIONS.BILLING_VIEW, PERMISSIONS.MANAGE_BILLING],
  "/support-tickets": [PERMISSIONS.ACCESS_SUPPORT_TICKETS],
  "/client-communications": [PERMISSIONS.ACCESS_CLIENT_COMMS],
  "/health-scorecard": [PERMISSIONS.ACCESS_HEALTH_SCORECARD],
  "/knowledge-hub": [PERMISSIONS.ACCESS_KNOWLEDGE_HUB],
  "/reports": [PERMISSIONS.VIEW_ANALYTICS],
};

/** Ordered landing routes after login (first match wins). */
export const LANDING_ROUTES: { path: string; permissions: Permission[] }[] = [
  { path: "/dashboard", permissions: MODULE_VIEW.dashboard },
  { path: "/organizations", permissions: MODULE_VIEW.organizations },
  { path: "/contacts", permissions: MODULE_VIEW.contacts },
  { path: "/leads", permissions: MODULE_VIEW.leads },
  { path: "/opportunities", permissions: MODULE_VIEW.opportunities },
  { path: "/proposals", permissions: MODULE_VIEW.proposals },
  { path: "/purchase-orders", permissions: MODULE_VIEW.purchaseOrders },
  { path: "/client-onboardings", permissions: MODULE_VIEW.clientOnboarding },
  { path: "/projects", permissions: MODULE_VIEW.projects },
  { path: "/change-requests", permissions: MODULE_VIEW.changeRequests },
  { path: "/resource-management", permissions: MODULE_VIEW.resources },
  { path: "/agreements", permissions: MODULE_VIEW.agreements },
  { path: "/users", permissions: MODULE_VIEW.users },
  { path: "/roles", permissions: MODULE_VIEW.roles },
];

/** Dashboard stat cards → module view permissions. */
export const DASHBOARD_CARD_PERMISSIONS: Record<string, Permission[]> = {
  Organizations: MODULE_VIEW.organizations,
  Contacts: MODULE_VIEW.contacts,
  Leads: MODULE_VIEW.leads,
  Opportunities: MODULE_VIEW.opportunities,
  "Active Deals": MODULE_VIEW.opportunities,
};

/** Permissions required to update records (edit routes). */
export const MODULE_UPDATE: Record<string, Permission[]> = {
  purchaseOrders: [PERMISSIONS.PURCHASE_ORDER_UPDATE, PERMISSIONS.MANAGE_PURCHASE_ORDERS],
  clientOnboarding: [PERMISSIONS.CLIENT_ONBOARDING_UPDATE, PERMISSIONS.MANAGE_CLIENT_ONBOARDINGS],
  projects: [PERMISSIONS.PROJECT_UPDATE, PERMISSIONS.MANAGE_PROJECTS],
  resources: [PERMISSIONS.RESOURCE_UPDATE, PERMISSIONS.MANAGE_RESOURCES],
};

/** Exact or prefix paths that require create/update permissions instead of view. */
export const ROUTE_MUTATION_PERMISSIONS: Record<string, Permission[]> = {
  "/organizations/create": MODULE_CREATE.organizations,
  "/leads/create": MODULE_CREATE.leads,
  "/proposals/new": MODULE_CREATE.proposals,
  "/agreements/new": MODULE_CREATE.agreements,
  "/purchase-orders/new": MODULE_CREATE.purchaseOrders,
  "/client-onboardings/new": MODULE_CREATE.clientOnboarding,
  "/projects/new": MODULE_CREATE.projects,
  "/change-requests/new": MODULE_CREATE.changeRequests,
  "/resources/new": MODULE_CREATE.resources,
};

/** Resolve permissions for a route path (supports nested paths and mutation routes). */
export const getRoutePermissions = (pathname: string): Permission[] | undefined => {
  const mutationPrefixes = Object.keys(ROUTE_MUTATION_PERMISSIONS).sort(
    (a, b) => b.length - a.length
  );
  for (const prefix of mutationPrefixes) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return ROUTE_MUTATION_PERMISSIONS[prefix];
    }
  }

  if (/^\/purchase-orders\/[^/]+\/edit$/.test(pathname)) {
    return MODULE_UPDATE.purchaseOrders;
  }
  if (/^\/client-onboardings\/[^/]+\/edit$/.test(pathname)) {
    return MODULE_UPDATE.clientOnboarding;
  }
  if (/^\/projects\/[^/]+\/edit$/.test(pathname)) {
    return MODULE_UPDATE.projects;
  }

  return getRouteViewPermissions(pathname);
};

/** @deprecated Use getRoutePermissions */
export const getRouteViewPermissions = (pathname: string): Permission[] | undefined => {
  const sortedPrefixes = Object.keys(ROUTE_VIEW_PERMISSIONS).sort(
    (a, b) => b.length - a.length
  );
  for (const prefix of sortedPrefixes) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return ROUTE_VIEW_PERMISSIONS[prefix];
    }
  }
  return undefined;
};
