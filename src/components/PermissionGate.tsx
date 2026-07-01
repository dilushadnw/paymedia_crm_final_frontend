import { type ReactNode } from "react";
import { usePermissions } from "../hooks/usePermissions";

interface PermissionGateProps {
  anyOf: string[];
  children: ReactNode;
  fallback?: ReactNode;
}

/** Renders children only when the current user has at least one of the required permissions. */
const PermissionGate = ({ anyOf, children, fallback = null }: PermissionGateProps) => {
  const { hasAnyPermission } = usePermissions();
  return hasAnyPermission(anyOf) ? <>{children}</> : <>{fallback}</>;
};

export default PermissionGate;
