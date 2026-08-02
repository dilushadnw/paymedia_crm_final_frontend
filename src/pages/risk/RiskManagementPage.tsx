import { useState } from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import RiskRegisterTab from "./tabs/RiskRegisterTab";
import RiskDashboardTab from "./tabs/RiskDashboardTab";
import MitigationPlansTab from "./tabs/MitigationPlansTab";
import RiskReviewsTab from "./tabs/RiskReviewsTab";
import { ShieldAlert, Activity, CheckCircle2, Clock } from "lucide-react";

type ActiveTab = "register" | "dashboard" | "mitigations" | "reviews";

export default function RiskManagementPage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("register");

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6 bg-[#0f1117] min-h-screen text-gray-100">
        {/* Page Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <ShieldAlert className="text-teal-400" size={24} /> Risk Management & Governance
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Enterprise Risk Register (RSK-001 to RSK-010): Assessment matrix, mitigation tracking, and review logs.
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-white/10 space-x-1">
          <button
            onClick={() => setActiveTab("register")}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-all ${
              activeTab === "register"
                ? "border-teal-400 text-teal-400 bg-teal-500/10 rounded-t-xl"
                : "border-transparent text-gray-400 hover:text-white hover:bg-white/5 rounded-t-xl"
            }`}
          >
            <ShieldAlert size={16} /> Risk Register & Heatmap
          </button>

          <button
            onClick={() => setActiveTab("dashboard")}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-all ${
              activeTab === "dashboard"
                ? "border-teal-400 text-teal-400 bg-teal-500/10 rounded-t-xl"
                : "border-transparent text-gray-400 hover:text-white hover:bg-white/5 rounded-t-xl"
            }`}
          >
            <Activity size={16} /> Risk Dashboard
          </button>

          <button
            onClick={() => setActiveTab("mitigations")}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-all ${
              activeTab === "mitigations"
                ? "border-teal-400 text-teal-400 bg-teal-500/10 rounded-t-xl"
                : "border-transparent text-gray-400 hover:text-white hover:bg-white/5 rounded-t-xl"
            }`}
          >
            <CheckCircle2 size={16} /> Mitigation Plans
          </button>

          <button
            onClick={() => setActiveTab("reviews")}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-all ${
              activeTab === "reviews"
                ? "border-teal-400 text-teal-400 bg-teal-500/10 rounded-t-xl"
                : "border-transparent text-gray-400 hover:text-white hover:bg-white/5 rounded-t-xl"
            }`}
          >
            <Clock size={16} /> Review Schedule
          </button>
        </div>

        {/* Tab Content Container */}
        <div className="pt-2">
          {activeTab === "register" && <RiskRegisterTab />}
          {activeTab === "dashboard" && <RiskDashboardTab />}
          {activeTab === "mitigations" && <MitigationPlansTab />}
          {activeTab === "reviews" && <RiskReviewsTab />}
        </div>
      </div>
    </DashboardLayout>
  );
}
