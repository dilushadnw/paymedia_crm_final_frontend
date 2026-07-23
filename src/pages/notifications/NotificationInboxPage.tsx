import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Archive,
  BellRing,
  Check,
  CheckCircle2,
  FileClock,
  Filter,
  Info,
  ShieldAlert,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import Toast from "../../components/Toast";
import {
  archiveNotification,
  getNotificationAuditLogs,
  getNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  type NotificationAuditLog,
  type NotificationCategory,
  type NotificationItem,
  type NotificationSeverity,
} from "../../services/notificationService";

const PAGE_SIZE = 10;

const categories: Array<{ label: string; value: "" | NotificationCategory }> = [
  { label: "All Notifications", value: "" },
  { label: "Finance", value: "FINANCE" },
  { label: "Legal", value: "LEGAL" },
  { label: "Support", value: "SUPPORT" },
  { label: "Project Lifecycle", value: "PROJECT_LIFECYCLE" },
];

const severities: Array<{ label: string; value: "" | NotificationSeverity; icon: typeof Info }> = [
  { label: "All Severities", value: "", icon: Filter },
  { label: "Critical", value: "CRITICAL", icon: ShieldAlert },
  { label: "Warning", value: "WARNING", icon: AlertTriangle },
  { label: "Info", value: "INFO", icon: Info },
  { label: "Success", value: "SUCCESS", icon: CheckCircle2 },
];

const severityStyle: Record<NotificationSeverity, string> = {
  SUCCESS: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
  INFO: "border-blue-500/20 bg-blue-500/10 text-blue-300",
  WARNING: "border-amber-500/20 bg-amber-500/10 text-amber-300",
  CRITICAL: "border-rose-500/20 bg-rose-500/10 text-rose-300",
};

const categoryStyle: Record<NotificationCategory, string> = {
  FINANCE: "bg-sky-500/10 text-sky-300",
  LEGAL: "bg-violet-500/10 text-violet-300",
  SUPPORT: "bg-amber-500/10 text-amber-300",
  PROJECT_LIFECYCLE: "bg-emerald-500/10 text-emerald-300",
  SYSTEM: "bg-rose-500/10 text-rose-300",
};

const formatCategory = (value: string) => value.replace("_", " ").toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());
const formatDate = (value: string) => new Intl.DateTimeFormat("en-LK", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

const routeForNotification = (notification: NotificationItem) => {
  if (notification.linkUrl) return notification.linkUrl;
  const id = notification.relatedEntityId;
  if (!id || !notification.relatedEntityType) return "";
  switch (notification.relatedEntityType.toUpperCase()) {
    case "TICKET":
    case "SUPPORT_TICKET":
      return `/support-tickets/${id}`;
    case "AGREEMENT":
    case "CONTRACT":
      return `/agreements/${id}`;
    case "PROJECT":
    case "MILESTONE":
      return `/projects/${id}`;
    case "LEAD":
      return `/leads/${id}`;
    case "INVOICE":
    case "PAYMENT":
      return "/payment-tracking";
    default:
      return "";
  }
};

const NotificationInboxPage = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<NotificationAuditLog[]>([]);
  const [category, setCategory] = useState<"" | NotificationCategory>("");
  const [severity, setSeverity] = useState<"" | NotificationSeverity>("");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [notificationPage, auditPage] = await Promise.all([
        getNotifications(page, PAGE_SIZE, category || undefined, severity || undefined, unreadOnly),
        getNotificationAuditLogs(0, 8, category || undefined, severity || undefined),
      ]);
      setNotifications(notificationPage.content);
      setTotalPages(notificationPage.totalPages);
      setTotalElements(notificationPage.totalElements);
      setAuditLogs(auditPage.content);
    } catch {
      setToast({ message: "Unable to load notifications.", type: "error" });
    } finally {
      setLoading(false);
    }
  }, [category, page, severity, unreadOnly]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    setPage(0);
  }, [category, severity, unreadOnly]);

  const unreadCount = useMemo(() => notifications.filter((item) => !item.read).length, [notifications]);

  const handleOpen = async (notification: NotificationItem) => {
    if (!notification.read) {
      await markNotificationAsRead(notification.id);
    }
    const route = routeForNotification(notification);
    navigate(route || `/notifications`);
  };

  const handleMarkRead = async (id: string) => {
    try {
      await markNotificationAsRead(id);
      setToast({ message: "Notification marked as read.", type: "success" });
      fetchData();
    } catch {
      setToast({ message: "Could not update notification.", type: "error" });
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsAsRead();
      setToast({ message: "All notifications marked as read.", type: "success" });
      fetchData();
    } catch {
      setToast({ message: "Could not update notifications.", type: "error" });
    }
  };

  const handleArchive = async (id: string) => {
    try {
      await archiveNotification(id);
      setToast({ message: "Notification archived.", type: "success" });
      fetchData();
    } catch {
      setToast({ message: "Could not archive notification.", type: "error" });
    }
  };

  return (
    <DashboardLayout pageTitle="Alert Inbox & Audit Log">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Alert Inbox & Audit Log</h1>
            <p className="mt-1 text-sm text-gray-400">Centralized monitoring and system-wide activity tracking.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={handleMarkAll} className="btn-secondary">
              <Check size={15} />
              Mark all as read
            </button>
            <button onClick={() => navigate("/notification-settings")} className="btn-primary">
              Notification Settings
            </button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Metric icon={<BellRing size={18} />} label="Visible Notifications" value={String(totalElements)} />
          <Metric icon={<FileClock size={18} />} label="Unread In View" value={String(unreadCount)} accent="text-amber-300" />
          <Metric icon={<ShieldAlert size={18} />} label="Critical In View" value={String(notifications.filter((item) => item.severity === "CRITICAL").length)} accent="text-rose-300" />
        </div>

        <div className="grid gap-5 xl:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="space-y-4">
            <div className="rounded-xl border border-white/10 bg-[#15171e] p-4">
              <p className="mb-3 text-xs font-bold uppercase tracking-widest text-gray-500">View Category</p>
              <div className="space-y-2">
                {categories.map((item) => (
                  <button
                    key={item.label}
                    onClick={() => setCategory(item.value)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition ${
                      category === item.value ? "bg-teal-500 text-white" : "text-gray-400 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#15171e] p-4">
              <p className="mb-3 text-xs font-bold uppercase tracking-widest text-gray-500">Severity Filter</p>
              <div className="space-y-2">
                {severities.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      onClick={() => setSeverity(item.value)}
                      className={`flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition ${
                        severity === item.value ? "bg-white text-slate-950" : "text-gray-400 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <Icon size={15} />
                      {item.label}
                    </button>
                  );
                })}
              </div>
              <label className="mt-4 flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-gray-300">
                <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} className="h-4 w-4 accent-teal-500" />
                Unread only
              </label>
            </div>
          </aside>

          <section className="rounded-xl border border-white/10 bg-[#15171e]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left">
                <thead>
                  <tr className="border-b border-white/10 bg-white/[0.03] text-[11px] font-bold uppercase tracking-widest text-gray-500">
                    <th className="px-5 py-4">Date/Time</th>
                    <th className="px-5 py-4">Category</th>
                    <th className="px-5 py-4">Description</th>
                    <th className="px-5 py-4">Severity</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-16 text-center">
                        <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
                        <p className="mt-3 text-sm text-gray-500">Loading notifications...</p>
                      </td>
                    </tr>
                  ) : notifications.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-16 text-center text-sm text-gray-500">No notifications match these filters.</td>
                    </tr>
                  ) : (
                    notifications.map((notification) => (
                      <tr key={notification.id} className={`${notification.severity === "CRITICAL" ? "bg-rose-500/[0.035]" : ""} hover:bg-white/[0.03]`}>
                        <td className="px-5 py-4 text-sm text-gray-400">{formatDate(notification.createdAt)}</td>
                        <td className="px-5 py-4">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${categoryStyle[notification.category]}`}>
                            {formatCategory(notification.category)}
                          </span>
                        </td>
                        <td className="max-w-md px-5 py-4">
                          <button onClick={() => handleOpen(notification)} className="text-left">
                            <p className="font-semibold text-white hover:text-teal-300">{notification.title}</p>
                            <p className="mt-1 line-clamp-2 text-sm text-gray-400">{notification.message}</p>
                          </button>
                        </td>
                        <td className="px-5 py-4">
                          <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${severityStyle[notification.severity]}`}>
                            {notification.severity}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${notification.read ? "bg-slate-500/10 text-slate-300" : "bg-teal-500/10 text-teal-300"}`}>
                            {notification.read ? "Read" : "Unread"}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            {!notification.read && (
                              <button onClick={() => handleMarkRead(notification.id)} title="Mark as read" className="rounded-lg border border-white/10 p-2 text-gray-300 hover:bg-white/5 hover:text-white">
                                <Check size={15} />
                              </button>
                            )}
                            <button onClick={() => handleArchive(notification.id)} title="Archive" className="rounded-lg border border-white/10 p-2 text-gray-300 hover:bg-white/5 hover:text-white">
                              <Archive size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-white/10 px-5 py-4 text-xs text-gray-500 sm:flex-row sm:items-center sm:justify-between">
              <span>{totalElements ? `Showing ${page * PAGE_SIZE + 1}-${Math.min((page + 1) * PAGE_SIZE, totalElements)} of ${totalElements}` : "No records"}</span>
              <div className="flex items-center gap-2">
                <button onClick={() => setPage((current) => Math.max(0, current - 1))} disabled={page === 0} className="rounded-lg border border-white/10 px-3 py-1.5 text-gray-300 disabled:opacity-40">
                  Previous
                </button>
                <span className="px-2 text-gray-300">{page + 1} / {Math.max(1, totalPages)}</span>
                <button onClick={() => setPage((current) => Math.min(totalPages - 1, current + 1))} disabled={page >= totalPages - 1} className="rounded-lg border border-white/10 px-3 py-1.5 text-gray-300 disabled:opacity-40">
                  Next
                </button>
              </div>
            </div>
          </section>
        </div>

        <section className="rounded-xl border border-white/10 bg-[#15171e]">
          <div className="border-b border-white/10 px-5 py-4">
            <h2 className="text-lg font-bold text-white">Immutable Audit Log</h2>
            <p className="text-sm text-gray-500">Every notification event and delivery decision is retained here.</p>
          </div>
          <div className="divide-y divide-white/10">
            {auditLogs.map((log) => (
              <div key={log.id} className="grid gap-3 px-5 py-4 text-sm text-gray-300 md:grid-cols-[170px_140px_minmax(0,1fr)_120px]">
                <span className="text-gray-500">{formatDate(log.createdAt)}</span>
                <span>{formatCategory(log.category)}</span>
                <span>{log.description}</span>
                <span className={log.delivered ? "text-emerald-300" : "text-amber-300"}>{log.deliveryChannel}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
};

const Metric = ({ icon, label, value, accent = "text-white" }: { icon: React.ReactNode; label: string; value: string; accent?: string }) => (
  <div className="rounded-xl border border-white/10 bg-[#15171e] p-4">
    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
      <span className="text-teal-400">{icon}</span>
      {label}
    </div>
    <p className={`mt-2 text-2xl font-bold ${accent}`}>{value}</p>
  </div>
);

export default NotificationInboxPage;
