import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";
import { register } from "../services/authService";
import { PasswordStrength } from "../components/PasswordStrength";
import { type PasswordStrengthLevel } from "../utils/passwordValidator";

interface InputFieldProps {
  id: string;
  label: string;
  type?: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  onKeyDown?: (e: React.KeyboardEvent) => void;
  icon: React.ReactNode;
  rightSlot?: React.ReactNode;
  error?: string;
}

const InputField = ({
  id,
  label,
  type = "text",
  placeholder,
  value,
  onChange,
  onKeyDown,
  icon,
  rightSlot,
  error,
}: InputFieldProps) => (
  <div>
    <label htmlFor={id} className="auth-label">
      {label}
    </label>
    <div className={`auth-input-wrap ${error ? "auth-input-wrap-error" : ""}`}>
      <span className="auth-input-icon shrink-0">{icon}</span>
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        className="auth-input"
      />
      {rightSlot}
    </div>
    {error && (
      <p className="auth-field-error">
        <AlertCircle size={11} />
        {error}
      </p>
    )}
  </div>
);

interface FormErrors {
  fullName?: string;
  mobileNumber?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const validate = (
  fullName: string,
  mobileNumber: string,
  email: string,
  password: string,
  confirmPassword: string,
  passwordStrength: PasswordStrengthLevel
): FormErrors => {
  const errors: FormErrors = {};

  if (!fullName.trim()) errors.fullName = "Full name is required.";

  if (!mobileNumber.trim()) {
    errors.mobileNumber = "Mobile number is required.";
  } else if (!/^\+?[\d\s\-()]{7,15}$/.test(mobileNumber)) {
    errors.mobileNumber = "Enter a valid mobile number.";
  }

  if (!email.trim()) {
    errors.email = "Email is required.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!password) {
    errors.password = "Password is required.";
  } else if (passwordStrength !== "Good" && passwordStrength !== "Strong") {
    errors.password = "Password must be at least 'Good' (meets 4 or more rules).";
  }

  if (!confirmPassword) {
    errors.confirmPassword = "Please confirm your password.";
  } else if (password !== confirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
};

const Register = () => {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordStrength, setPasswordStrength] =
    useState<PasswordStrengthLevel>("Weak");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loading, setLoading] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});

  const handleSubmit = async () => {
    setGlobalError(null);

    const errors = validate(
      fullName,
      mobileNumber,
      email,
      password,
      confirmPassword,
      passwordStrength
    );
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    try {
      setLoading(true);
      await register({ fullName, mobileNumber, email, password });
      navigate("/verify-otp", { state: { email } });
    } catch (err: any) {
      setGlobalError(
        err?.response?.data?.message ?? "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSubmit();
  };

  return (
    <div id="register-page-root" className="auth-page-root">
      <div className="auth-shell auth-shell-register">
        <div className="auth-brand-panel">
          <div className="auth-dot-grid auth-dot-grid-top" />
          <div className="auth-dot-grid auth-dot-grid-bottom" />

          <div className="auth-brand-content">
            <span className="auth-brand-title">PayMedia</span>
            <span className="auth-brand-line" />
            <h1 className="auth-brand-heading auth-brand-heading-register">
              Join the
              <br />
              PayMedia
              <br />
              Ecosystem
            </h1>
            <p className="auth-brand-copy">
              Create your account for unified CRM access across clients,
              opportunities, projects, billing, and delivery operations.
            </p>
            <ul className="auth-brand-list">
              {[
                "Role-based access control",
                "Real-time deal pipeline",
                "Secure account verification",
              ].map((feature) => (
                <li key={feature}>
                  <CheckCircle2 size={16} />
                  {feature}
                </li>
              ))}
            </ul>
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

        <div className="auth-form-panel auth-form-panel-register">
          <div className="auth-form-card auth-form-card-register">
            <h2 className="auth-form-title auth-form-title-register">
              Create Account
            </h2>
            <p className="auth-form-subtitle">Fill in your details to get started</p>

            {globalError && (
              <div className="auth-error">
                <AlertCircle size={17} className="shrink-0" />
                {globalError}
              </div>
            )}

            <div className="auth-register-grid">
              <InputField
                id="reg-fullname"
                label="Full Name"
                placeholder="John Doe"
                value={fullName}
                onChange={setFullName}
                onKeyDown={handleKeyDown}
                icon={<User size={18} />}
                error={fieldErrors.fullName}
              />

              <InputField
                id="reg-mobile"
                label="Mobile Number"
                type="tel"
                placeholder="+94 77 123 4567"
                value={mobileNumber}
                onChange={setMobileNumber}
                onKeyDown={handleKeyDown}
                icon={<Phone size={18} />}
                error={fieldErrors.mobileNumber}
              />

              <InputField
                id="reg-email"
                label="Email Address"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={setEmail}
                onKeyDown={handleKeyDown}
                icon={<Mail size={18} />}
                error={fieldErrors.email}
              />

              <InputField
                id="reg-password"
                label="Password"
                type={showPassword ? "text" : "password"}
                placeholder="Min. 8 characters"
                value={password}
                onChange={setPassword}
                onKeyDown={handleKeyDown}
                icon={<Lock size={18} />}
                error={fieldErrors.password}
                rightSlot={
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="auth-icon-button"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                }
              />
            </div>

            <PasswordStrength
              password={password}
              onStrengthChange={setPasswordStrength}
            />

            <InputField
              id="reg-confirm"
              label="Confirm Password"
              type={showConfirm ? "text" : "password"}
              placeholder="Re-enter password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              onKeyDown={handleKeyDown}
              icon={<Lock size={18} />}
              error={fieldErrors.confirmPassword}
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowConfirm((p) => !p)}
                  className="auth-icon-button"
                >
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              }
            />

            <button
              id="reg-submit"
              onClick={handleSubmit}
              disabled={loading}
              className="auth-submit auth-submit-register"
            >
              <span>{loading ? "Creating Account..." : "Create Account"}</span>
              {!loading && <ArrowRight size={20} />}
            </button>

            <p className="auth-switch">
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => navigate("/")}
                className="auth-link"
              >
                Sign In
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
