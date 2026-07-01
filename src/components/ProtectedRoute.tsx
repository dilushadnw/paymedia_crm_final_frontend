import { type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { isAuthenticated } from "../utils/tokenUtils";
import { useAuth } from "../context/AuthContext";
import { getRoutePermissions } from "../config/routePermissions";

interface ProtectedRouteProps {
  children: ReactNode;
  /** @deprecated Use requiredAnyPermission — mirrors backend hasAuthority checks */
  requiredRole?: string;
  requiredAnyPermission?: string[];
  requiredAllPermissions?: string[];
}

const ProtectedRoute = ({
  children,
  requiredRole,
  requiredAnyPermission,
  requiredAllPermissions,
}: ProtectedRouteProps) => {
  const location = useLocation();
  const { permissionsLoaded, hasAnyPermission, hasAllPermissions, hasRole } = useAuth();

  if (!isAuthenticated()) {
    return <Navigate to="/" replace />;
  }

  if (!permissionsLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0f1117] text-gray-300">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-solid border-teal-500 border-r-transparent" />
      </div>
    );
  }

  if (requiredRole && !hasRole(requiredRole)) {
    return <Navigate to="/access-denied" replace state={{ from: location.pathname }} />;
  }

  const routePermissions =
    requiredAnyPermission ??
    (() => {
      const resolved = getRoutePermissions(location.pathname);
      return resolved;
    })();

  if (routePermissions && routePermissions.length > 0 && !hasAnyPermission(routePermissions)) {
    return <Navigate to="/access-denied" replace state={{ from: location.pathname }} />;
  }

  if (
    requiredAllPermissions &&
    requiredAllPermissions.length > 0 &&
    !hasAllPermissions(requiredAllPermissions)
  ) {
    return <Navigate to="/access-denied" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
