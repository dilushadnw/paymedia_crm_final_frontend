import React from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import GlobalAuditTable from "../../components/GlobalAuditTable";
import { ShieldAlert } from "lucide-react";

const AuditLogsPage: React.FC = () => {
  return (
    <DashboardLayout pageTitle="System Audit Logs">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="bg-white dark:bg-[#15171e] p-6 rounded-2xl border border-gray-200 dark:border-white/5 flex items-center justify-between shadow-xs">
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <ShieldAlert className="text-blue-600 dark:text-[#60a5fa]" />
              System Audit Trail
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Immutable record of system activities across all modules.
            </p>
          </div>
        </div>

        <div>
          {/* Isolated Global Audit Table component */}
          <GlobalAuditTable />
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AuditLogsPage;
