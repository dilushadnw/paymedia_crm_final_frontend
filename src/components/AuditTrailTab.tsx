import React, { useState, useEffect } from "react";
import { usePermissions } from "../hooks/usePermissions";
import api from "../api/axiosConfig";
import {
  FaPlusCircle,
  FaEdit,
  FaTrashAlt,
  FaEye,
  FaDownload,
} from "react-icons/fa";

interface AuditLog {
  id: string;
  actionType: "CREATE" | "UPDATE" | "DELETE" | "VIEW" | "DOWNLOAD";
  entityType: string;
  entityId: string;
  userId: string;
  userName: string;
  ipAddress: string;
  changes: string;
  timestamp: string;
}

interface AuditTrailTabProps {
  entityType?: string;
  entityId?: string;
}

const AuditTrailTab: React.FC<AuditTrailTabProps> = ({
  entityType,
  entityId,
}) => {
  const { hasRole } = usePermissions();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // RBAC: Check for ADMIN or EXECUTIVE
  const isAuthorized = hasRole("ADMIN") || hasRole("EXECUTIVE");

  useEffect(() => {
    if (!isAuthorized) {
      setLoading(false);
      return;
    }

    const fetchLogs = async () => {
      try {
        let url = "/api/audit-logs";
        if (entityType && entityId) {
          url += `?entityType=${entityType}&entityId=${entityId}`;
        }
        const response = await api.get<AuditLog[]>(url);
        setLogs(response.data);
      } catch (err) {
        console.error("Error fetching audit logs", err);
        setError("Failed to load audit trail.");
      } finally {
        setLoading(false);
      }
    };

    fetchLogs();
  }, [entityType, entityId, isAuthorized]);

  if (!isAuthorized) {
    return (
      <div className="p-6 text-center text-gray-500 bg-gray-50 rounded-lg">
        <p className="text-lg font-medium text-red-500">Access Denied</p>
        <p className="text-sm">
          You do not have permission to view the audit trail.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-6 text-center text-gray-500">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-200 rounded w-1/4 mx-auto"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2 mx-auto"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center text-red-500 bg-red-50 rounded-lg">
        <p>{error}</p>
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="p-6 text-center text-gray-500 bg-gray-50 rounded-lg border border-dashed border-gray-300">
        <p>No activity logs found for this item.</p>
      </div>
    );
  }

  const getActionIcon = (actionType: string) => {
    switch (actionType) {
      case "CREATE":
        return <FaPlusCircle className="text-green-500" />;
      case "UPDATE":
        return <FaEdit className="text-blue-500" />;
      case "DELETE":
        return <FaTrashAlt className="text-red-500" />;
      case "VIEW":
        return <FaEye className="text-purple-500" />;
      case "DOWNLOAD":
        return <FaDownload className="text-teal-500" />;
      default:
        return <FaEdit className="text-gray-500" />;
    }
  };

  const getActionColor = (actionType: string) => {
    switch (actionType) {
      case "CREATE":
        return "bg-green-100 text-green-800 border-green-200";
      case "UPDATE":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "DELETE":
        return "bg-red-100 text-red-800 border-red-200";
      case "VIEW":
        return "bg-purple-100 text-purple-800 border-purple-200";
      case "DOWNLOAD":
        return "bg-teal-100 text-teal-800 border-teal-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  return (
    <div className="w-full">
      <h3 className="text-lg font-semibold text-gray-800 mb-6">
        Activity Log / Audit Trail
      </h3>

      <div className="relative border-l-2 border-gray-200 ml-3 md:ml-4 space-y-8">
        {logs.map((log) => (
          <div key={log.id} className="relative pl-8">
            {/* Timeline dot */}
            <div className="absolute -left-3.5 top-1 bg-white p-1 rounded-full border border-gray-200">
              {getActionIcon(log.actionType)}
            </div>

            <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-4 hover:shadow-md transition-shadow">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-gray-800">
                    {log.userName}
                  </span>
                  <span
                    className={`px-2 py-0.5 text-xs font-medium rounded-full border ${getActionColor(
                      log.actionType
                    )}`}
                  >
                    {log.actionType}
                  </span>
                </div>
                <div className="text-xs text-gray-500 font-medium">
                  {new Date(log.timestamp).toLocaleString()}
                </div>
              </div>

              {/* IP Address */}
              <div className="text-xs text-gray-400 mb-3">
                IP: {log.ipAddress || "Unknown"}
              </div>

              {/* Changes */}
              {log.changes && (
                <div className="bg-gray-50 p-3 rounded text-sm text-gray-700 font-mono whitespace-pre-wrap overflow-x-auto border border-gray-200">
                  {log.changes}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AuditTrailTab;
