import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Mail,
  MessageSquare,
  Save,
  Settings,
  ShieldAlert,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import Toast from "../../components/Toast";
import {
  getNotificationPreferences,
  updateNotificationPreferences,
  type NotificationPreference,
  type NotificationSeverity,
} from "../../services/notificationService";

const severityIcon: Record<NotificationSeverity, typeof CheckCircle2> = {
  SUCCESS: CheckCircle2,
  INFO: Settings,
  WARNING: AlertTriangle,
  CRITICAL: ShieldAlert,
};

const severityStyle: Record<NotificationSeverity, string> = {
  SUCCESS: "bg-emerald-500/10 text-emerald-300",
  INFO: "bg-blue-500/10 text-blue-300",
  WARNING: "bg-amber-500/10 text-amber-300",
  CRITICAL: "bg-rose-500/10 text-rose-300",
};

const categoryLabel = (value: string) => value.replace("_", " ").toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());

const NotificationSettingsPage = () => {
  const [preferences, setPreferences] = useState<NotificationPreference[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  useEffect(() => {
    const fetchPreferences = async () => {
      setLoading(true);
      try {
        setPreferences(await getNotificationPreferences());
      } catch {
        setToast({ message: "Unable to load notification preferences.", type: "error" });
      } finally {
        setLoading(false);
      }
    };
    fetchPreferences();
  }, []);

  const changedPayload = useMemo(
    () => preferences.map((item) => ({
      eventTypeId: item.eventTypeId,
      inAppEnabled: item.inAppEnabled,
      emailEnabled: item.emailEnabled,
      smsEnabled: item.smsEnabled,
    })),
    [preferences]
  );

  const updatePreference = (eventTypeId: string, field: "inAppEnabled" | "emailEnabled" | "smsEnabled", value: boolean) => {
    setPreferences((items) => items.map((item) => {
      if (item.eventTypeId !== eventTypeId) return item;
      if (field === "inAppEnabled" && item.severity === "CRITICAL" && !value) {
        setToast({ message: "Critical triggers must keep in-app alerts enabled.", type: "info" });
        return item;
      }
      return { ...item, [field]: value };
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      setPreferences(await updateNotificationPreferences(changedPayload));
      setToast({ message: "Notification preferences saved.", type: "success" });
    } catch {
      setToast({ message: "Could not save notification preferences.", type: "error" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout pageTitle="Notification Settings">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Notification Settings</h1>
            <p className="mt-1 max-w-2xl text-sm text-gray-400">
              Configure how alerts are routed across CRM events. Critical events always retain an in-app route.
            </p>
          </div>
          <button onClick={handleSave} disabled={saving || loading} className="btn-primary">
            <Save size={16} />
            {saving ? "Saving..." : "Save Preferences"}
          </button>
        </div>

        <section className="rounded-xl border border-white/10 bg-[#15171e]">
          <div className="border-b border-white/10 p-5">
            <h2 className="text-lg font-bold text-white">Routing Matrix</h2>
            <p className="mt-1 text-sm text-gray-500">Map system triggers to preferred delivery channels.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.03] text-[11px] font-bold uppercase tracking-widest text-gray-500">
                  <th className="px-5 py-4">Event Trigger</th>
                  <th className="px-5 py-4">Category</th>
                  <th className="px-5 py-4 text-center"><BellRing size={15} className="mx-auto mb-1" />In-App Push</th>
                  <th className="px-5 py-4 text-center"><Mail size={15} className="mx-auto mb-1" />Email Digest</th>
                  <th className="px-5 py-4 text-center"><MessageSquare size={15} className="mx-auto mb-1" />SMS/Mobile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-16 text-center">
                      <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
                      <p className="mt-3 text-sm text-gray-500">Loading preferences...</p>
                    </td>
                  </tr>
                ) : preferences.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-16 text-center text-sm text-gray-500">No notification triggers are configured.</td>
                  </tr>
                ) : (
                  preferences.map((preference) => {
                    const Icon = severityIcon[preference.severity];
                    return (
                      <tr key={preference.eventTypeId} className={preference.severity === "CRITICAL" ? "bg-rose-500/[0.035]" : ""}>
                        <td className="px-5 py-4">
                          <div className="flex items-start gap-3">
                            <span className={`mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg ${severityStyle[preference.severity]}`}>
                              <Icon size={16} />
                            </span>
                            <div>
                              <p className="font-bold text-white">{preference.eventTypeName}</p>
                              <p className="mt-1 max-w-md text-sm text-gray-500">{preference.description}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-sm font-semibold text-gray-300">{categoryLabel(preference.category)}</td>
                        <td className="px-5 py-4 text-center">
                          <Toggle checked={preference.inAppEnabled} onChange={(value) => updatePreference(preference.eventTypeId, "inAppEnabled", value)} />
                        </td>
                        <td className="px-5 py-4 text-center">
                          <Toggle checked={preference.emailEnabled} onChange={(value) => updatePreference(preference.eventTypeId, "emailEnabled", value)} />
                        </td>
                        <td className="px-5 py-4 text-center">
                          <Toggle checked={preference.smsEnabled} onChange={(value) => updatePreference(preference.eventTypeId, "smsEnabled", value)} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-2 border-t border-white/10 px-5 py-4 text-sm text-gray-500 sm:flex-row sm:items-center sm:justify-between">
            <span>Showing {preferences.length} notification triggers.</span>
            <span className="text-teal-300">In-app alerts remain the fallback when Email or SMS is disabled.</span>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
};

const Toggle = ({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${checked ? "bg-teal-500" : "bg-white/10"}`}
    aria-pressed={checked}
  >
    <span className={`inline-block h-4 w-4 rounded-full bg-white transition ${checked ? "translate-x-6" : "translate-x-1"}`} />
  </button>
);

export default NotificationSettingsPage;
