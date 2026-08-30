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
      return "bg-emerald-500/10 text-emerald-300 border border-emerald-500/20";
    case "UPDATE":
      return "bg-amber-500/10 text-amber-300 border border-amber-500/20";
    case "DELETE_ATTEMPT":
    case "DELETE":
      return "bg-rose-500/10 text-rose-300 border border-rose-500/20";
    case "VIEW":
    case "DOWNLOAD":
      return "bg-sky-500/10 text-sky-300 border border-sky-500/20";
    default:
      return "bg-slate-500/10 text-slate-300 border border-slate-500/20";
  }
}

function formatChanges(changesStr: string): React.ReactNode {
  if (!changesStr) return <span className="text-gray-500">No specific details.</span>;
  
  try {
    const changesObj = JSON.parse(changesStr);
    
    if (typeof changesObj !== "object" || changesObj === null) {
      return <span className="font-mono text-gray-300">{changesStr}</span>;
    }
    
    const keys = Object.keys(changesObj);
    if (keys.length === 0) {
      return <span className="text-gray-500">No changes.</span>;
    }
    
    return (
      <div className="space-y-1">
        {keys.map((key) => {
          const val = changesObj[key];
          
          if (val && typeof val === "object" && ("old" in val || "new" in val)) {
            const oldValue = val.old !== undefined && val.old !== null ? String(val.old) : "—";
            const newValue = val.new !== undefined && val.new !== null ? String(val.new) : "—";
            return (
              <div key={key} className="flex flex-wrap items-center gap-1.5 text-xs text-gray-300">
                <span className="font-semibold text-teal-400 font-mono">{key}:</span>
                <span className="text-rose-400 line-through truncate max-w-[150px]" title={oldValue}>{oldValue}</span>
                <span className="text-gray-500">➔</span>
                <span className="text-emerald-400 font-semibold truncate max-w-[150px]" title={newValue}>{newValue}</span>
              </div>
            );
          }
          
          const stringVal = typeof val === "object" ? JSON.stringify(val) : String(val);
          return (
            <div key={key} className="text-xs text-gray-300">
              <span className="font-semibold text-teal-400 font-mono">{key}: </span>
              <span className="font-mono text-gray-400 truncate max-w-[200px]" title={stringVal}>{stringVal}</span>
            </div>
          );
        })}
      </div>
    );
  } catch (e) {
    return <span className="font-mono text-gray-300">{changesStr}</span>;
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
      <div className="p-10 text-center flex flex-col items-center justify-center text-gray-400 bg-[#15171e] rounded-2xl border border-white/5 shadow-sm">
        <ShieldAlert className="text-red-400 w-12 h-12 mb-3" />
        <h3 className="text-lg font-bold text-white">Access Denied</h3>
        <p className="text-sm mt-1">
          You do not have the required permissions to view system audit logs.
        </p>
      </div>
    );
  }

  // ─── Loading skeleton ────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="p-8 bg-[#15171e] rounded-2xl border border-white/5 flex flex-col space-y-3">
        <div className="h-4 bg-white/5 rounded w-1/4 animate-pulse" />
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-8 bg-white/5 rounded w-full animate-pulse" />
        ))}
      </div>
    );
  }

  // ─── Error state ─────────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="p-6 text-center text-rose-300 bg-rose-500/10 rounded-2xl border border-rose-500/20">
        <p className="font-semibold">{error}</p>
        <button
          onClick={fetchLogs}
          className="mt-3 inline-flex items-center gap-1.5 text-sm text-rose-400 underline hover:no-underline"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Retry
        </button>
      </div>
    );
  }

  // ─── Main table ──────────────────────────────────────────────────────────────
  return (
    <div className="bg-[#15171e] rounded-2xl border border-white/5 shadow-sm overflow-hidden">
      {/* Toolbar */}
      <div className="px-6 py-3 border-b border-white/5 flex items-center justify-between bg-[#1e2028]">
        <span className="text-xs text-gray-400 font-medium">
          {logs.length} record{logs.length !== 1 ? "s" : ""} found
        </span>
        <button
          onClick={fetchLogs}
          className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-[#2dd4bf] transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead>
            <tr className="bg-[#1e2028] border-b border-white/5 text-gray-400 font-semibold uppercase tracking-wider text-xs">
              <th className="px-6 py-4">Timestamp</th>
              <th className="px-6 py-4">Action</th>
              <th className="px-6 py-4">Entity Type</th>
              <th className="px-6 py-4">User</th>
              <th className="px-6 py-4 w-1/3">Changes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {logs.length > 0 ? (
              logs.map((log) => {
                const displayName = log.userFullName || log.userName || "—";
                return (
                  <tr key={log.id} className="hover:bg-white/[0.02] transition-colors">
                    {/* TIMESTAMP */}
                    <td className="px-6 py-4 text-gray-400 font-medium text-xs tabular-nums">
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
                    <td className="px-6 py-4 text-white font-medium">
                      {log.entityType || "—"}
                    </td>

                    {/* USER */}
                    <td className="px-6 py-4 text-white">
                      <div className="font-semibold text-sm">{displayName}</div>
                      <div className="text-xs text-gray-500 font-mono truncate max-w-[160px]" title={log.userId}>
                        {log.userId}
                      </div>
                    </td>

                    {/* CHANGES — properly formatted */}
                    <td className="px-6 py-4">
                      <div className="max-w-xs md:max-w-md overflow-hidden text-ellipsis bg-[#0f1117] p-3 rounded-xl border border-white/5 text-xs text-gray-300">
                        {formatChanges(log.changes)}
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              /* ─── Empty state ─── */
              <tr>
                <td colSpan={5} className="px-6 py-16 text-center">
                  <div className="flex flex-col items-center gap-4">
                    <DatabaseZap className="w-12 h-12 text-gray-600" />
                    <div>
                      <p className="text-gray-300 font-semibold">No system audit logs found.</p>
                      <p className="text-xs text-gray-500 mt-1">
                        The audit trail is empty. Generate sample entries to test the table.
                      </p>
                    </div>
                    <button
                      onClick={handleSeedSample}
                      disabled={seeding}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm"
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
