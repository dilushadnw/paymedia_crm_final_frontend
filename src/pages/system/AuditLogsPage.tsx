import React from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import AuditTrailTab from "../../components/AuditTrailTab";
import { ShieldAlert } from "lucide-react";

const AuditLogsPage: React.FC = () => {
  return (
    <DashboardLayout pageTitle="System Audit Logs">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <ShieldAlert className="text-teal-500" />
              System Audit Trail
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Immutable record of system activities across all modules.
            </p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          {/* Using the AuditTrailTab component without specific entityId to fetch all logs */}
          <AuditTrailTab />
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AuditLogsPage;
