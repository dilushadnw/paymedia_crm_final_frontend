import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Cloud,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { login } from "../services/authService";
import { useAuth } from "../context/AuthContext";
import { getDefaultLandingRoute } from "../utils/permissions";

const Login = () => {
  const navigate = useNavigate();
  const { saveAuth } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setError(null);

    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await login(email, password);
      const { token, permissions } = response.data;

      saveAuth(token, permissions);
      navigate(getDefaultLandingRoute(permissions), { replace: true });
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleLogin();
  };

  return (
    <div id="login-page-root" className="auth-page-root">
      <div className="auth-shell">
        <div className="auth-brand-panel">
          <div className="auth-dot-grid auth-dot-grid-top" />
          <div className="auth-dot-grid auth-dot-grid-bottom" />

          <div className="auth-brand-content">
            <span className="login-brand-title auth-brand-title">PayMedia</span>
            <span className="auth-brand-line" />
            <h1 className="auth-brand-heading">
              Unified
              <br />
              Management
              <br />
              Ecosystem
            </h1>
            <p className="auth-brand-copy">
              Verify your credentials to synchronize with current milestones.
              Your secure dashboard is optimized and ready for deployment.
            </p>
          </div>

          <div className="auth-feature-row">
            <div className="auth-feature">
              <span>
                <BarChart3 size={24} />
              </span>
              <p>
                Smart
                <br />
                Management
              </p>
            </div>
            <div className="auth-feature">
              <span>
                <ShieldCheck size={24} />
              </span>
              <p>
                Secure
                <br />
                Access
              </p>
            </div>
            <div className="auth-feature">
              <span>
                <Cloud size={24} />
              </span>
              <p>
                Ready for
                <br />
                Deployment
              </p>
            </div>
          </div>
        </div>

        <div className="auth-form-panel">
          <div className="auth-form-card">
            <h2 className="auth-form-title">Sign in</h2>
            <p className="auth-form-subtitle">
              Authenticated access required for system management
            </p>

            {error && (
              <div className="auth-error">
                <AlertCircle size={18} className="shrink-0" />
                {error}
              </div>
            )}

            <div className="mb-5">
              <label className="auth-label">Email</label>
              <div className="auth-input-wrap">
                <Mail size={20} className="auth-input-icon shrink-0" />
                <input
                  id="login-email"
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="auth-input"
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="auth-label mb-0">Password</label>
                <button
                  type="button"
                  onClick={() => navigate("/forgot-password")}
                  className="auth-link text-xs"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="auth-input-wrap">
                <Lock size={20} className="auth-input-icon shrink-0" />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="auth-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="auth-icon-button"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <button
              id="login-submit"
              onClick={handleLogin}
              disabled={loading}
              className="auth-submit"
            >
              <span>{loading ? "Signing In..." : "Sign In"}</span>
              {!loading && <ArrowRight size={22} />}
            </button>

            <p className="auth-switch">
              Don't have an account?{" "}
              <button
                type="button"
                onClick={() => navigate("/register")}
                className="auth-link"
              >
                Sign Up
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
