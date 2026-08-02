import { useState } from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import ResourceProfilesTab from "./tabs/ResourceProfilesTab";
import CapacityPlannerTab from "./tabs/CapacityPlannerTab";
import SkillsMatrixTab from "./tabs/SkillsMatrixTab";
import { UserCheck, Calendar, Cpu, Layers } from "lucide-react";

type ActiveTab = "profiles" | "capacity" | "skills";

export default function ResourceManagementPage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("profiles");

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6 bg-[#0f1117] min-h-screen text-gray-100">
        {/* Page Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Layers className="text-teal-400" size={24} /> Resource Management
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Enterprise PSA hub for resource profiles, capacity planning, and skills matrix.
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-white/10 space-x-1">
          <button
            onClick={() => setActiveTab("profiles")}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-all ${
              activeTab === "profiles"
                ? "border-teal-400 text-teal-400 bg-teal-500/10 rounded-t-xl"
                : "border-transparent text-gray-400 hover:text-white hover:bg-white/5 rounded-t-xl"
            }`}
          >
            <UserCheck size={16} /> Resource Profiles
          </button>

          <button
            onClick={() => setActiveTab("capacity")}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-all ${
              activeTab === "capacity"
                ? "border-teal-400 text-teal-400 bg-teal-500/10 rounded-t-xl"
                : "border-transparent text-gray-400 hover:text-white hover:bg-white/5 rounded-t-xl"
            }`}
          >
            <Calendar size={16} /> Capacity Planner
          </button>

          <button
            onClick={() => setActiveTab("skills")}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-all ${
              activeTab === "skills"
                ? "border-teal-400 text-teal-400 bg-teal-500/10 rounded-t-xl"
                : "border-transparent text-gray-400 hover:text-white hover:bg-white/5 rounded-t-xl"
            }`}
          >
            <Cpu size={16} /> Skills Matrix
          </button>
        </div>

        {/* Tab Content Container */}
        <div className="pt-2">
          {activeTab === "profiles" && <ResourceProfilesTab />}
          {activeTab === "capacity" && <CapacityPlannerTab />}
          {activeTab === "skills" && <SkillsMatrixTab />}
        </div>
      </div>
    </DashboardLayout>
  );
}
