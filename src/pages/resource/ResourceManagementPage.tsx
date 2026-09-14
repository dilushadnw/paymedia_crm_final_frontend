import { useState } from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import ResourceProfilesTab from "./tabs/ResourceProfilesTab";
import ProjectAllocationsTab from "./tabs/ProjectAllocationsTab";
import { UserCheck, Layers } from "lucide-react";

type ActiveTab = "profiles" | "allocations";

export default function ResourceManagementPage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("profiles");

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6 bg-[#0f1117] min-h-screen text-gray-100">
        {/* Page Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Layers className="text-blue-400" size={24} /> Resource Management
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Enterprise PSA hub for resource profiles and project allocations.
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-white/10 space-x-1">
          <button
            onClick={() => setActiveTab("profiles")}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-all ${
              activeTab === "profiles"
                ? "border-blue-400 text-blue-400 bg-blue-500/10 rounded-t-xl"
                : "border-transparent text-gray-400 hover:text-white hover:bg-white/5 rounded-t-xl"
            }`}
          >
            <UserCheck size={16} /> Resource Profiles
          </button>

          <button
            onClick={() => setActiveTab("allocations")}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-all ${
              activeTab === "allocations"
                ? "border-blue-400 text-blue-400 bg-blue-500/10 rounded-t-xl"
                : "border-transparent text-gray-400 hover:text-white hover:bg-white/5 rounded-t-xl"
            }`}
          >
            <Layers size={16} /> Project Allocations
          </button>
        </div>

        {/* Tab Content Container */}
        <div className="pt-2">
          {activeTab === "profiles" && <ResourceProfilesTab />}
          {activeTab === "allocations" && <ProjectAllocationsTab />}
        </div>
      </div>
    </DashboardLayout>
  );
}
