import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import {
  getToken,
  setToken,
  removeToken,
  isAuthenticated as checkAuth,
  decodeToken,
} from "../utils/tokenUtils";

// ─── Types ────────────────────────────────────────────────────────────────────

interface AuthContextType {
  token: string | null;
  isAuthenticated: boolean;
  userEmail: string | null;
  userRole: string | null;
  saveToken: (token: string) => void;
  logout: () => void;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ─── Provider ─────────────────────────────────────────────────────────────────

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setTokenState] = useState<string | null>(getToken());

  const saveToken = useCallback((newToken: string) => {
    setToken(newToken);
    setTokenState(newToken);
  }, []);

  const logout = useCallback(() => {
    removeToken();
    setTokenState(null);
  }, []);

  // Decode role and email from token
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
        saveToken,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// ─── Hook ─────────────────────────────────────────────────────────────────────

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return context;
};
