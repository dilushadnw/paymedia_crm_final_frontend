import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from "react";
import {
  getToken,
  setToken,
  removeToken,
  isAuthenticated as checkAuth,
  decodeToken,
  getPermissions as getStoredPermissions,
  setPermissions as storePermissions,
} from "../utils/tokenUtils";
import { fetchCurrentUser } from "../services/authService";
import {
  hasPermission as checkPermission,
  hasAnyPermission as checkAnyPermission,
  hasAllPermissions as checkAllPermissions,
  hasRole as checkRole,
  isAdmin,
} from "../utils/permissions";

interface AuthContextType {
  token: string | null;
  isAuthenticated: boolean;
  userEmail: string | null;
  userRole: string | null;
  permissions: string[];
  permissionsLoaded: boolean;
  saveAuth: (token: string, permissions: string[]) => void;
  logout: () => void;
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (required: string[]) => boolean;
  hasAllPermissions: (required: string[]) => boolean;
  hasRole: (role: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setTokenState] = useState<string | null>(getToken());
  const [permissions, setPermissionsState] = useState<string[]>(getStoredPermissions());
  const [permissionsLoaded, setPermissionsLoaded] = useState(() => getStoredPermissions().length > 0);

  const saveAuth = useCallback((newToken: string, newPermissions: string[]) => {
    setToken(newToken);
    storePermissions(newPermissions);
    setTokenState(newToken);
    setPermissionsState(newPermissions);
    setPermissionsLoaded(true);
  }, []);

  const logout = useCallback(() => {
    removeToken();
    setTokenState(null);
    setPermissionsState([]);
    setPermissionsLoaded(false);
  }, []);

  useEffect(() => {
    const loadPermissions = async () => {
      if (!token) {
        setPermissionsLoaded(true);
        return;
      }

      if (getStoredPermissions().length > 0) {
        setPermissionsLoaded(true);
        return;
      }

      try {
        const currentUser = await fetchCurrentUser();
        storePermissions(currentUser.permissions);
        setPermissionsState(currentUser.permissions);
      } catch {
        logout();
      } finally {
        setPermissionsLoaded(true);
      }
    };

    loadPermissions();
  }, [token, logout]);

  let userEmail: string | null = null;
  let userRole: string | null = null;
  if (token) {
    const decoded = decodeToken(token);
    if (decoded) {
      userEmail = decoded.sub;
      userRole = decoded.role;
    }
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        isAuthenticated: checkAuth(),
        userEmail,
        userRole,
        permissions,
        permissionsLoaded,
        saveAuth,
        logout,
        hasPermission: (permission: string) => isAdmin(userRole) || checkPermission(permissions, permission),
        hasAnyPermission: (required: string[]) => isAdmin(userRole) || checkAnyPermission(permissions, required),
        hasAllPermissions: (required: string[]) => isAdmin(userRole) || checkAllPermissions(permissions, required),
        hasRole: (role: string) => checkRole(userRole, role),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return context;
};
