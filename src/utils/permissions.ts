import { LANDING_ROUTES, type Permission } from "../config/routePermissions";

export const hasPermission = (
  permissions: string[],
  permission: string
): boolean => permissions.includes(permission);

export const hasAnyPermission = (
  permissions: string[],
  required: string[]
): boolean => required.some((p) => permissions.includes(p));

export const hasAllPermissions = (
  permissions: string[],
  required: string[]
): boolean => required.every((p) => permissions.includes(p));

export const hasRole = (role: string | null, requiredRole: string): boolean =>
  role === requiredRole;

export const isAdmin = (role: string | null): boolean => role === "ADMIN";

export const getDefaultLandingRoute = (permissions: string[]): string => {
  for (const { path, permissions: required } of LANDING_ROUTES) {
    if (hasAnyPermission(permissions, required)) {
      return path;
    }
  }
  return "/access-denied";
};

export const canViewModule = (
  permissions: string[],
  modulePermissions: Permission[]
): boolean => hasAnyPermission(permissions, modulePermissions);
