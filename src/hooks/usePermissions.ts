import { useMemo } from "react";
import { useAuth } from "../context/AuthContext";
import {
  hasPermission as checkPermission,
  hasAnyPermission as checkAnyPermission,
  hasAllPermissions as checkAllPermissions,
  hasRole as checkRole,
  isAdmin as checkIsAdmin,
  canViewModule,
} from "../utils/permissions";
import type { Permission } from "../config/routePermissions";

export const usePermissions = () => {
  const { permissions, userRole } = useAuth();

  return useMemo(
    () => ({
      permissions,
      userRole,
      hasPermission: (permission: string) => checkPermission(permissions, permission),
      hasAnyPermission: (required: string[]) => checkAnyPermission(permissions, required),
      hasAllPermissions: (required: string[]) => checkAllPermissions(permissions, required),
      hasRole: (role: string) => checkRole(userRole, role),
      isAdmin: () => checkIsAdmin(userRole),
      canViewModule: (modulePermissions: Permission[]) =>
        canViewModule(permissions, modulePermissions),
    }),
    [permissions, userRole]
  );
};
