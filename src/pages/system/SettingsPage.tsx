import { Moon, Sun, Monitor, User, Palette, Mail, Shield } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";

// ─── Section card ─────────────────────────────────────────────────────────────

const Section = ({
  icon,
  title,
  description,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  children: React.ReactNode;
}) => (
  <div className="settings-card">
    <div className="settings-card-header">
      <div className="settings-card-icon">{icon}</div>
      <div>
        <h2 className="settings-card-title">{title}</h2>
        <p className="settings-card-desc">{description}</p>
      </div>
    </div>
    <div className="settings-card-body">{children}</div>
  </div>
);

// ─── Profile info row ─────────────────────────────────────────────────────────

const ProfileRow = ({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) => (
  <div className="settings-profile-row">
    <div className="settings-profile-icon">{icon}</div>
    <div className="settings-profile-info">
      <span className="settings-profile-label">{label}</span>
      <span className="settings-profile-value">{value}</span>
    </div>
  </div>
);

// ─── Page ─────────────────────────────────────────────────────────────────────

const SettingsPage = () => {
  const { theme, toggleTheme, isDark } = useTheme();
  const { userEmail, userRole } = useAuth();

  // Derive display name from email  e.g. john.doe@company.com → "John Doe"
  const displayName = userEmail
    ? userEmail
        .split("@")[0]
        .replace(/[._-]/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase())
    : "Guest";

  const emailDisplay = userEmail ?? "—";
  const roleDisplay  = userRole  ?? "—";

  // Avatar initials (up to 2 letters)
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <DashboardLayout pageTitle="Settings">
      <div className="settings-page">

        {/* ── Page header ── */}
        <div className="settings-header">
          <h1 className="settings-title">Settings</h1>
          <p className="settings-subtitle">
            Manage your account and appearance preferences.
          </p>
        </div>

        {/* ── Profile section ── */}
        <Section
          icon={<User size={18} />}
          title="Profile"
          description="Your current account information"
        >
          {/* Avatar + name banner */}
          <div className="settings-profile-banner">
            <div className="settings-profile-avatar">{initials}</div>
            <div>
              <p className="settings-profile-name">{displayName}</p>
              <span className="settings-profile-role-badge">{roleDisplay}</span>
            </div>
          </div>

          {/* Detail rows */}
          <ProfileRow
            icon={<Mail size={15} />}
            label="Email address"
            value={emailDisplay}
          />
          <ProfileRow
            icon={<Shield size={15} />}
            label="Role"
            value={roleDisplay}
          />
        </Section>

        {/* ── Appearance section ── */}
        <Section
          icon={<Palette size={18} />}
          title="Appearance"
          description="Customize the look and feel of the CRM"
        >
          {/* Theme selector cards */}
          <div className="settings-theme-row">
            {/* Dark theme card */}
            <button
              id="btn-select-dark"
              onClick={() => isDark || toggleTheme()}
              className={`settings-theme-card ${isDark ? "settings-theme-card--active" : ""}`}
            >
              <div className="settings-theme-preview settings-theme-preview--dark">
                <div className="stpp-sidebar" />
                <div className="stpp-content">
                  <div className="stpp-bar stpp-bar--dark" />
                  <div className="stpp-bar stpp-bar--dark stpp-bar--short" />
                </div>
              </div>
              <div className="settings-theme-card-footer">
                <Moon size={14} />
                <span>Dark</span>
                {isDark && <span className="settings-theme-badge">Active</span>}
              </div>
            </button>

            {/* Light theme card */}
            <button
              id="btn-select-light"
              onClick={() => !isDark || toggleTheme()}
              className={`settings-theme-card ${!isDark ? "settings-theme-card--active" : ""}`}
            >
              <div className="settings-theme-preview settings-theme-preview--light">
                <div className="stpp-sidebar stpp-sidebar--light" />
                <div className="stpp-content">
                  <div className="stpp-bar stpp-bar--light" />
                  <div className="stpp-bar stpp-bar--light stpp-bar--short" />
                </div>
              </div>
              <div className="settings-theme-card-footer">
                <Sun size={14} />
                <span>Light</span>
                {!isDark && <span className="settings-theme-badge">Active</span>}
              </div>
            </button>
          </div>

          {/* Dark mode toggle switch row */}
          <div className="settings-toggle-row">
            <div className="settings-theme-toggle-info">
              <Monitor size={16} className="settings-theme-toggle-icon" />
              <div>
                <p className="settings-toggle-label">Dark Mode</p>
                <p className="settings-toggle-sublabel">
                  Currently using{" "}
                  <strong>{theme === "dark" ? "Dark" : "Light"}</strong> theme
                </p>
              </div>
            </div>
            <button
              id="toggle-theme"
              role="switch"
              aria-checked={isDark}
              onClick={toggleTheme}
              className={`settings-toggle ${
                isDark ? "settings-toggle--on" : "settings-toggle--off"
              }`}
              aria-label="Toggle dark mode"
            >
              <span
                className={`settings-toggle-thumb ${
                  isDark
                    ? "settings-toggle-thumb--on"
                    : "settings-toggle-thumb--off"
                }`}
              />
            </button>
          </div>
        </Section>

      </div>
    </DashboardLayout>
  );
};

export default SettingsPage;
