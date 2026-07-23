import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Bell, CheckCircle2, Circle, Info, Settings, XCircle } from "lucide-react";
import {
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  type NotificationItem,
  type NotificationSeverity,
} from "../services/notificationService";

const severityIcon: Record<NotificationSeverity, typeof Info> = {
  SUCCESS: CheckCircle2,
  INFO: Info,
  WARNING: AlertTriangle,
  CRITICAL: XCircle,
};

const severityStyle: Record<NotificationSeverity, string> = {
  SUCCESS: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
  INFO: "bg-blue-500/10 text-blue-300 border-blue-500/20",
  WARNING: "bg-amber-500/10 text-amber-300 border-amber-500/20",
  CRITICAL: "bg-rose-500/10 text-rose-300 border-rose-500/20",
};

const categoryLabel = (value: string) => value.replace("_", " ").toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());

const timeAgo = (value: string) => {
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.max(0, Math.floor(diff / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
};

const routeForNotification = (notification: NotificationItem) => {
  if (notification.linkUrl) return notification.linkUrl;
  if (!notification.relatedEntityType || !notification.relatedEntityId) return "";

  const id = notification.relatedEntityId;
  switch (notification.relatedEntityType.toUpperCase()) {
    case "INVOICE":
    case "PAYMENT":
    case "BILLING":
      return "/payment-tracking";
    case "TICKET":
    case "SUPPORT_TICKET":
      return `/support-tickets/${id}`;
    case "AGREEMENT":
    case "CONTRACT":
      return `/agreements/${id}`;
    case "MILESTONE":
    case "PROJECT":
      return `/projects/${id}`;
    case "LEAD":
      return `/leads/${id}`;
    default:
      return "";
  }
};

const NotificationBell = () => {
  const navigate = useNavigate();
  const flyoutRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const refresh = useCallback(async () => {
    try {
      const [count, page] = await Promise.all([
        getUnreadNotificationCount(),
        getNotifications(0, 5),
      ]);
      setUnreadCount(count);
      setNotifications(page.content);
    } catch {
      setNotifications([]);
    }
  }, []);

  useEffect(() => {
    refresh();
    const interval = window.setInterval(refresh, 60000);
    return () => window.clearInterval(interval);
  }, [refresh]);

  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (flyoutRef.current && !flyoutRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleToggle = async () => {
    setOpen((current) => !current);
    if (!open) {
      setLoading(true);
      await refresh();
      setLoading(false);
    }
  };

  const handleNotificationClick = async (notification: NotificationItem) => {
    if (!notification.read) {
      await markNotificationAsRead(notification.id);
      setUnreadCount((current) => Math.max(0, current - 1));
    }
    setOpen(false);
    const route = routeForNotification(notification);
    navigate(route || "/notifications");
  };

  const handleMarkAll = async () => {
    await markAllNotificationsAsRead();
    setUnreadCount(0);
    setNotifications((items) => items.map((item) => ({ ...item, read: true })));
  };

  return (
    <div ref={flyoutRef} className="relative">
      <button
        onClick={handleToggle}
        className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/8 bg-white/5 text-gray-400 transition-all hover:bg-white/10 hover:text-white"
        aria-label="Notifications"
      >
        <Bell size={16} />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white ring-2 ring-[#15171e]">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-3 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-white/10 bg-[#1b1e27] shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <div>
              <h2 className="text-sm font-bold text-white">Notifications</h2>
              <p className="text-[11px] text-gray-500">{unreadCount} unread</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => navigate("/notification-settings")} title="Notification settings" className="rounded-lg p-1.5 text-gray-400 hover:bg-white/5 hover:text-white">
                <Settings size={15} />
              </button>
              <button onClick={handleMarkAll} className="text-xs font-semibold text-teal-300 hover:text-teal-200">
                Mark all as read
              </button>
            </div>
          </div>

          <div className="max-h-[24rem] overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
              </div>
            ) : notifications.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-gray-500">No notifications yet.</p>
            ) : (
              notifications.map((notification) => {
                const Icon = severityIcon[notification.severity];
                return (
                  <button
                    key={notification.id}
                    onClick={() => handleNotificationClick(notification)}
                    className={`flex w-full gap-3 border-b border-white/5 px-4 py-3 text-left transition hover:bg-white/[0.04] ${
                      notification.severity === "CRITICAL" ? "bg-rose-500/[0.04]" : ""
                    }`}
                  >
                    <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${severityStyle[notification.severity]}`}>
                      <Icon size={15} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-bold text-white">{notification.title}</span>
                        {!notification.read && <Circle size={8} className="shrink-0 fill-teal-400 text-teal-400" />}
                      </span>
                      <span className="mt-1 line-clamp-2 text-xs text-gray-400">{notification.message}</span>
                      <span className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-gray-500">
                        <span>{categoryLabel(notification.category)}</span>
                        <span className="h-1 w-1 rounded-full bg-gray-600" />
                        <span>{notification.severity}</span>
                        <span className="h-1 w-1 rounded-full bg-gray-600" />
                        <span>{timeAgo(notification.createdAt)}</span>
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <button
            onClick={() => {
              setOpen(false);
              navigate("/notifications");
            }}
            className="w-full border-t border-white/10 px-4 py-3 text-center text-xs font-bold uppercase tracking-wide text-teal-300 transition hover:bg-white/[0.04]"
          >
            View all notifications
          </button>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
