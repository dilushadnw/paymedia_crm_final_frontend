import React, { useState, useEffect, useCallback } from "react";
import api from "../api/axiosConfig";
import { usePermissions } from "../hooks/usePermissions";
import { ShieldAlert, RefreshCw, DatabaseZap } from "lucide-react";

interface AuditLog {
  id: string;
  actionType: string;
  entityType: string;
  entityId: string | null;
  userId: string;
  userName: string;
  userFullName: string | null;
  ipAddress: string;
  changes: string;
  timestamp: string;
}

// ─── Badge colour map per BRD §5.2 ───────────────────────────────────────────
function getActionBadgeClass(actionType: string): string {
  switch (actionType) {
    case "CREATE":
    case "APPROVAL":
      return "bg-emerald-100 text-emerald-800 border border-emerald-200";
    case "UPDATE":
      return "bg-amber-100 text-amber-800 border border-amber-200";
    case "DELETE_ATTEMPT":
    case "DELETE":
      return "bg-rose-100 text-rose-800 border border-rose-200";
    case "VIEW":
    case "DOWNLOAD":
      return "bg-sky-100 text-sky-800 border border-sky-200";
    default:
      return "bg-gray-100 text-gray-700 border border-gray-200";
  }
}

const GlobalAuditTable: React.FC = () => {
  const { hasRole } = usePermissions();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [seeding, setSeeding] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // BRD §6 RBAC: Only ADMIN and EXECUTIVE
  const isAuthorized = hasRole("ADMIN") || hasRole("EXECUTIVE");

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // BRD §5.2 — Global Call: GET /api/audit-logs without any query params
      const response = await api.get<AuditLog[]>("/api/audit-logs");
      setLogs(response.data);
    } catch (err: any) {
      console.error("Failed to fetch global audit logs:", err);
      setError("Failed to load global audit trail. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthorized) {
      setLoading(false);
      return;
    }
    fetchLogs();
  }, [isAuthorized, fetchLogs]);

  // ─── Seed sample logs and then refresh ──────────────────────────────────────
  const handleSeedSample = async () => {
    setSeeding(true);
    try {
      await api.post("/api/audit-logs/seed-sample");
      await fetchLogs();
    } catch (err: any) {
      console.error("Failed to seed sample audit logs:", err);
      setError("Failed to generate sample logs. Please check your permissions.");
    } finally {
      setSeeding(false);
    }
  };

  // ─── Access denied ───────────────────────────────────────────────────────────
  if (!isAuthorized) {
    return (
      <div className="p-10 text-center flex flex-col items-center justify-center text-gray-500 bg-white rounded-2xl shadow-sm border border-gray-100">
        <ShieldAlert className="text-red-500 w-12 h-12 mb-3" />
        <h3 className="text-lg font-bold text-gray-800">Access Denied</h3>
        <p className="text-sm mt-1">
          You do not have the required permissions to view system audit logs.
        </p>
      </div>
    );
  }

  // ─── Loading skeleton ────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="p-8 bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col space-y-3">
        <div className="h-4 bg-gray-100 rounded w-1/4 animate-pulse" />
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-8 bg-gray-100 rounded w-full animate-pulse" />
        ))}
      </div>
    );
  }

  // ─── Error state ─────────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="p-6 text-center text-red-600 bg-red-50 rounded-2xl border border-red-100">
        <p className="font-semibold">{error}</p>
        <button
          onClick={fetchLogs}
          className="mt-3 inline-flex items-center gap-1.5 text-sm text-red-700 underline hover:no-underline"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Retry
        </button>
      </div>
    );
  }

  // ─── Main table ──────────────────────────────────────────────────────────────
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      {/* Toolbar */}
      <div className="px-6 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50">
        <span className="text-xs text-gray-500 font-medium">
          {logs.length} record{logs.length !== 1 ? "s" : ""} found
        </span>
        <button
          onClick={fetchLogs}
          className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-teal-600 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 font-semibold uppercase tracking-wider text-xs">
              <th className="px-6 py-4">Timestamp</th>
              <th className="px-6 py-4">Action</th>
              <th className="px-6 py-4">Entity Type</th>
              <th className="px-6 py-4">User</th>
              <th className="px-6 py-4">IP Address</th>
              <th className="px-6 py-4 w-1/3">Changes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {logs.length > 0 ? (
              logs.map((log) => {
                const displayName = log.userFullName || log.userName || "—";
                return (
                  <tr key={log.id} className="hover:bg-gray-50/60 transition-colors">
                    {/* TIMESTAMP */}
                    <td className="px-6 py-4 text-gray-600 font-medium text-xs tabular-nums">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>

                    {/* ACTION badge */}
                    <td className="px-6 py-4">
                      <span
                        className={`px-2.5 py-1 text-xs font-bold rounded-full ${getActionBadgeClass(log.actionType)}`}
                      >
                        {log.actionType}
                      </span>
                    </td>

                    {/* ENTITY TYPE */}
                    <td className="px-6 py-4 text-gray-800 font-medium">
                      {log.entityType || "—"}
                    </td>

                    {/* USER */}
                    <td className="px-6 py-4 text-gray-800">
                      <div className="font-semibold text-sm">{displayName}</div>
                      <div className="text-xs text-gray-400 font-mono truncate max-w-[160px]" title={log.userId}>
                        {log.userId}
                      </div>
                    </td>

                    {/* IP ADDRESS */}
                    <td className="px-6 py-4 text-gray-500 font-mono text-xs">
                      {log.ipAddress || "Unknown"}
                    </td>

                    {/* CHANGES — truncated with tooltip */}
                    <td className="px-6 py-4">
                      <div
                        title={log.changes || ""}
                        className="max-w-xs md:max-w-sm overflow-hidden text-ellipsis bg-gray-50 p-2 rounded border border-gray-200 font-mono text-xs text-gray-600 whitespace-pre cursor-help"
                      >
                        {log.changes || "No specific details."}
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              /* ─── Empty state ─── */
              <tr>
                <td colSpan={6} className="px-6 py-16 text-center">
                  <div className="flex flex-col items-center gap-4">
                    <DatabaseZap className="w-12 h-12 text-gray-300" />
                    <div>
                      <p className="text-gray-500 font-semibold">No system audit logs found.</p>
                      <p className="text-xs text-gray-400 mt-1">
                        The audit trail is empty. Generate sample entries to test the table.
                      </p>
                    </div>
                    <button
                      onClick={handleSeedSample}
                      disabled={seeding}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-500 text-white text-sm font-semibold hover:bg-teal-600 disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm"
                    >
                      {seeding ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          Generating…
                        </>
                      ) : (
                        <>
                          <DatabaseZap className="w-4 h-4" />
                          Generate Sample Audit Logs
                        </>
                      )}
                    </button>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default GlobalAuditTable;
