import React, { useState, useEffect, useCallback, useMemo } from "react";
import api from "../api/axiosConfig";
import { usePermissions } from "../hooks/usePermissions";
import { ShieldAlert, RefreshCw, DatabaseZap, Search, Filter, Calendar, User as UserIcon, X } from "lucide-react";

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
      return "bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/20";
    case "UPDATE":
      return "bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/20";
    case "DELETE_ATTEMPT":
    case "DELETE":
      return "bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/20";
    case "VIEW":
    case "DOWNLOAD":
      return "bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-500/20";
    default:
      return "bg-slate-100 dark:bg-slate-500/10 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-500/20";
  }
}

function formatChanges(changesStr: string): React.ReactNode {
  if (!changesStr) return <span className="text-gray-400 dark:text-gray-500">No specific details.</span>;

  try {
    // Attempt JSON parse first
    const changesObj = JSON.parse(changesStr);

    if (typeof changesObj !== "object" || changesObj === null) {
      return fallbackFormat(changesStr);
    }

    const keys = Object.keys(changesObj);
    if (keys.length === 0) {
      return <span className="text-gray-400 dark:text-gray-500">No changes.</span>;
    }

    return (
      <div className="space-y-1">
        {keys.map((key) => {
          const val = changesObj[key];

          if (val && typeof val === "object" && ("old" in val || "new" in val)) {
            const oldValue = val.old !== undefined && val.old !== null ? String(val.old) : "—";
            const newValue = val.new !== undefined && val.new !== null ? String(val.new) : "—";
            return (
              <div key={key} className="flex flex-wrap items-center gap-1.5 text-xs text-gray-700 dark:text-gray-300">
                <span className="font-semibold text-blue-600 dark:text-blue-400 font-mono">{key}:</span>
                <span className="text-rose-600 dark:text-rose-400 line-through truncate max-w-[150px]" title={oldValue}>{oldValue}</span>
                <span className="text-gray-400 dark:text-gray-500">➔</span>
                <span className="text-blue-600 dark:text-blue-400 font-semibold truncate max-w-[150px]" title={newValue}>{newValue}</span>
              </div>
            );
          }

          const stringVal = typeof val === "object" ? JSON.stringify(val) : String(val);
          return (
            <div key={key} className="text-xs text-gray-700 dark:text-gray-300">
              <span className="font-semibold text-blue-600 dark:text-blue-400 font-mono">{key}: </span>
              <span className="font-mono text-gray-600 dark:text-gray-400 truncate max-w-[200px]" title={stringVal}>{stringVal}</span>
            </div>
          );
        })}
      </div>
    );
  } catch (e) {
    // If not JSON, try to parse string patterns like "key: old -> new"
    return fallbackFormat(changesStr);
  }
}

function fallbackFormat(changesStr: string): React.ReactNode {
  let parts = [changesStr];
  if (changesStr.includes('\n')) {
    parts = changesStr.split('\n');
  } else if (!changesStr.includes('{')) {
    parts = changesStr.split(', ');
  }
  
  const regexArrow = /^([^:]+):\s*(.*)\s*->\s*(.*)$/;
  const regexColon = /^([^:]+):\s*(.*)$/;

  const elements = parts.map((part, index) => {
    const p = part.trim();
    if (!p) return null;

    let match = p.match(regexArrow);
    if (match) {
      const key = match[1].trim();
      const oldVal = match[2].trim() || "—";
      const newVal = match[3].trim() || "—";
      return (
        <div key={index} className="flex flex-wrap items-center gap-1.5 text-xs text-gray-700 dark:text-gray-300 mt-1 first:mt-0">
          <span className="font-semibold text-blue-600 dark:text-blue-400 font-mono">{key}:</span>
          <span className="text-rose-600 dark:text-rose-400 line-through truncate max-w-[150px]" title={oldVal}>{oldVal}</span>
          <span className="text-gray-400 dark:text-gray-500">➔</span>
          <span className="text-blue-600 dark:text-blue-400 font-semibold truncate max-w-[150px]" title={newVal}>{newVal}</span>
        </div>
      );
    }

    match = p.match(regexColon);
    if (match) {
      const key = match[1].trim();
      let val = match[2].trim();

      try {
        if (val.startsWith('{') || val.startsWith('[')) {
          const obj = JSON.parse(val);
          const prettyJson = JSON.stringify(obj, null, 2);
          return (
            <div key={index} className="flex flex-col gap-1 text-xs text-gray-700 dark:text-gray-300 mt-1 first:mt-0">
              <span className="font-semibold text-blue-600 dark:text-blue-400 font-mono">{key}:</span>
              <pre className="bg-gray-100 dark:bg-[#1e2028] p-2 rounded-lg border border-gray-200 dark:border-white/5 overflow-x-auto text-[10px] text-gray-800 dark:text-gray-400">
                {prettyJson}
              </pre>
            </div>
          );
        }
      } catch (e) {
        // ignore JSON parse error, treat as string
      }

      return (
        <div key={index} className="flex flex-wrap items-center gap-1.5 text-xs text-gray-700 dark:text-gray-300 mt-1 first:mt-0">
          <span className="font-semibold text-blue-600 dark:text-blue-400 font-mono">{key}:</span>
          <span className="font-mono text-gray-600 dark:text-gray-400 truncate max-w-[300px]" title={val}>{val}</span>
        </div>
      );
    }

    // Just plain text
    return (
      <div key={index} className="font-mono text-gray-700 dark:text-gray-300 mt-1 first:mt-0 break-all text-xs">
        {p}
      </div>
    );
  });

  return <div className="space-y-1">{elements}</div>;
}

const GlobalAuditTable: React.FC = () => {
  const { hasRole } = usePermissions();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filter States
  const [selectedAction, setSelectedAction] = useState<string>("ALL");
  const [selectedEntityType, setSelectedEntityType] = useState<string>("ALL");
  const [userSearch, setUserSearch] = useState<string>("");
  const [dateFilter, setDateFilter] = useState<string>("");

  // BRD §6 RBAC: Only ADMIN and EXECUTIVE
  const isAuthorized = hasRole("ADMIN") || hasRole("EXECUTIVE");

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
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

  // Extract unique options for dropdowns
  const availableActions = useMemo(() => {
    const actions = new Set<string>();
    logs.forEach(log => {
      if (log.actionType) actions.add(log.actionType);
    });
    return Array.from(actions).sort();
  }, [logs]);

  const availableEntityTypes = useMemo(() => {
    const types = new Set<string>();
    logs.forEach(log => {
      if (log.entityType && log.entityType !== "ACCOUNTHEALTHSCORE") {
        types.add(log.entityType);
      }
    });
    return Array.from(types).sort();
  }, [logs]);

  // Apply all filters
  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      if (log.entityType === "ACCOUNTHEALTHSCORE") return false;

      if (selectedAction !== "ALL" && log.actionType !== selectedAction) {
        return false;
      }

      if (selectedEntityType !== "ALL" && log.entityType !== selectedEntityType) {
        return false;
      }

      if (userSearch.trim()) {
        const query = userSearch.toLowerCase();
        const userNameMatch = log.userName?.toLowerCase().includes(query);
        const userFullNameMatch = log.userFullName?.toLowerCase().includes(query);
        const userIdMatch = log.userId?.toLowerCase().includes(query);
        if (!userNameMatch && !userFullNameMatch && !userIdMatch) return false;
      }

      if (dateFilter.trim()) {
        const logDate = new Date(log.timestamp).toISOString().slice(0, 10);
        const formattedLogDate = new Date(log.timestamp).toLocaleString().toLowerCase();
        if (logDate !== dateFilter && !formattedLogDate.includes(dateFilter.toLowerCase())) {
          return false;
        }
      }

      return true;
    });
  }, [logs, selectedAction, selectedEntityType, userSearch, dateFilter]);

  const resetFilters = () => {
    setSelectedAction("ALL");
    setSelectedEntityType("ALL");
    setUserSearch("");
    setDateFilter("");
  };

  if (!isAuthorized) {
    return (
      <div className="p-10 text-center flex flex-col items-center justify-center text-gray-500 dark:text-gray-400 bg-white dark:bg-[#15171e] rounded-2xl border border-gray-200 dark:border-white/5 shadow-xs">
        <ShieldAlert className="text-red-500 w-12 h-12 mb-3" />
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">Access Denied</h3>
        <p className="text-sm mt-1">
          You do not have the required permissions to view system audit logs.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-8 bg-white dark:bg-[#15171e] rounded-2xl border border-gray-200 dark:border-white/5 flex flex-col space-y-3">
        <div className="h-4 bg-gray-200 dark:bg-white/5 rounded w-1/4 animate-pulse" />
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-8 bg-gray-200 dark:bg-white/5 rounded w-full animate-pulse" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/10 rounded-2xl border border-rose-200 dark:border-rose-500/20">
        <p className="font-semibold">{error}</p>
        <button
          onClick={fetchLogs}
          className="mt-3 inline-flex items-center gap-1.5 text-sm text-rose-600 dark:text-rose-400 underline hover:no-underline"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Retry
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#15171e] rounded-2xl border border-gray-200 dark:border-white/5 shadow-xs overflow-hidden space-y-0">
      {/* Filters Toolbar */}
      <div className="p-4 bg-gray-50 dark:bg-[#1a1c24] border-b border-gray-200 dark:border-white/5 flex flex-wrap items-center gap-3">
        {/* Date Filter */}
        <div className="flex items-center gap-1.5 bg-white dark:bg-[#12141a] border border-gray-300 dark:border-white/10 rounded-xl px-3 py-1.5 text-xs text-gray-800 dark:text-gray-300 focus-within:border-blue-500 transition">
          <Calendar className="w-3.5 h-3.5 text-gray-400 dark:text-gray-400" />
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="bg-transparent border-none outline-none text-xs text-gray-800 dark:text-gray-200 cursor-pointer"
            placeholder="Timestamp"
          />
        </div>

        {/* Action Filter */}
        <div className="flex items-center gap-1.5 bg-white dark:bg-[#12141a] border border-gray-300 dark:border-white/10 rounded-xl px-3 py-1.5 text-xs text-gray-800 dark:text-gray-300 focus-within:border-blue-500 transition">
          <Filter className="w-3.5 h-3.5 text-gray-400 dark:text-gray-400" />
          <select
            value={selectedAction}
            onChange={(e) => setSelectedAction(e.target.value)}
            className="bg-transparent border-none outline-none text-xs text-gray-800 dark:text-gray-200 cursor-pointer"
          >
            <option value="ALL" className="bg-white dark:bg-[#1a1c24] text-gray-800 dark:text-gray-200">All Actions</option>
            {availableActions.map(action => (
              <option key={action} value={action} className="bg-white dark:bg-[#1a1c24] text-gray-800 dark:text-gray-200">
                {action}
              </option>
            ))}
          </select>
        </div>

        {/* Entity Type Filter */}
        <div className="flex items-center gap-1.5 bg-white dark:bg-[#12141a] border border-gray-300 dark:border-white/10 rounded-xl px-3 py-1.5 text-xs text-gray-800 dark:text-gray-300 focus-within:border-blue-500 transition">
          <Filter className="w-3.5 h-3.5 text-gray-400 dark:text-gray-400" />
          <select
            value={selectedEntityType}
            onChange={(e) => setSelectedEntityType(e.target.value)}
            className="bg-transparent border-none outline-none text-xs text-gray-800 dark:text-gray-200 cursor-pointer"
          >
            <option value="ALL" className="bg-white dark:bg-[#1a1c24] text-gray-800 dark:text-gray-200">All Entity Types</option>
            {availableEntityTypes.map(type => (
              <option key={type} value={type} className="bg-white dark:bg-[#1a1c24] text-gray-800 dark:text-gray-200">
                {type}
              </option>
            ))}
          </select>
        </div>

        {/* User Search */}
        <div className="flex items-center gap-1.5 bg-white dark:bg-[#12141a] border border-gray-300 dark:border-white/10 rounded-xl px-3 py-1.5 text-xs text-gray-800 dark:text-gray-300 focus-within:border-blue-500 transition flex-1 min-w-[180px]">
          <UserIcon className="w-3.5 h-3.5 text-gray-400 dark:text-gray-400" />
          <input
            type="text"
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            placeholder="Search User..."
            className="bg-transparent border-none outline-none text-xs text-gray-800 dark:text-gray-200 w-full placeholder:text-gray-400"
          />
        </div>

        {/* Reset Filters */}
        {(selectedAction !== "ALL" || selectedEntityType !== "ALL" || userSearch || dateFilter) && (
          <button
            onClick={resetFilters}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gray-200 dark:bg-gray-800 hover:bg-gray-300 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs transition font-medium"
          >
            <X className="w-3.5 h-3.5" /> Clear Filters
          </button>
        )}
      </div>

      {/* Header Info */}
      <div className="px-6 py-3 border-b border-gray-200 dark:border-white/5 flex items-center justify-between bg-gray-50/70 dark:bg-[#1e2028]">
        <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
          Showing {filteredLogs.length} of {logs.filter(l => l.entityType !== "ACCOUNTHEALTHSCORE").length} record(s)
        </span>
        <button
          onClick={fetchLogs}
          className="inline-flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-[#60a5fa] transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead>
            <tr className="bg-gray-50 dark:bg-[#1e2028] border-b border-gray-200 dark:border-white/5 text-gray-500 dark:text-gray-400 font-semibold uppercase tracking-wider text-xs">
              <th className="px-6 py-4">Timestamp</th>
              <th className="px-6 py-4">Action</th>
              <th className="px-6 py-4">Entity Type</th>
              <th className="px-6 py-4">User</th>
              <th className="px-6 py-4 w-1/3">Changes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-white/5">
            {filteredLogs.length > 0 ? (
              filteredLogs.map((log) => {
                const displayName = log.userFullName || log.userName || "—";
                return (
                  <tr key={log.id} className="hover:bg-gray-50/50 dark:hover:bg-white/[0.02] transition-colors">
                    {/* TIMESTAMP */}
                    <td className="px-6 py-4 text-gray-600 dark:text-gray-400 font-medium text-xs tabular-nums">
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
                    <td className="px-6 py-4 text-gray-900 dark:text-white font-medium">
                      {log.entityType || "—"}
                    </td>

                    {/* USER */}
                    <td className="px-6 py-4 text-gray-900 dark:text-white">
                      <div className="font-semibold text-sm">{displayName}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 font-mono truncate max-w-[160px]" title={log.userId}>
                        {log.userId}
                      </div>
                    </td>

                    {/* CHANGES — properly formatted */}
                    <td className="px-6 py-4">
                      <div className="max-w-xs md:max-w-md overflow-hidden text-ellipsis bg-gray-50 dark:bg-[#0f1117] p-3 rounded-xl border border-gray-200 dark:border-white/5 text-xs text-gray-800 dark:text-gray-300">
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
                  <div className="flex flex-col items-center gap-3">
                    <DatabaseZap className="w-10 h-10 text-gray-400 dark:text-gray-600" />
                    <div>
                      <p className="text-gray-800 dark:text-gray-200 font-semibold text-sm">No matching audit logs found.</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Try adjusting your search filters to find the audit entries you are looking for.
                      </p>
                    </div>
                    {(selectedAction !== "ALL" || selectedEntityType !== "ALL" || userSearch || dateFilter) && (
                      <button
                        onClick={resetFilters}
                        className="mt-1 text-xs text-blue-600 dark:text-blue-400 font-medium hover:underline flex items-center gap-1"
                      >
                        <X className="w-3 h-3" /> Reset all filters
                      </button>
                    )}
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
