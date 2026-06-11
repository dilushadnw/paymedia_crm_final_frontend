import { type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { isAuthenticated, decodeToken, getToken } from "../utils/tokenUtils";

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: string;
}

const ProtectedRoute = ({ children, requiredRole }: ProtectedRouteProps) => {
  if (!isAuthenticated()) {
    return <Navigate to="/" replace />;
  }

  if (requiredRole) {
    const token = getToken();
    if (token) {
      const decoded = decodeToken(token);
      if (!decoded || decoded.role !== requiredRole) {
        return <Navigate to="/dashboard" replace />;
      }
    } else {
      return <Navigate to="/" replace />;
    }
  }

  return <>{children}</>;
};

export default ProtectedRoute;
