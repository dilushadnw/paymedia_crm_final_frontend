import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import PermissionGate from "../../components/PermissionGate";
import { MODULE_CREATE } from "../../config/routePermissions";
import { getProjects, type ProjectSummaryResponse } from "../../services/projectLifecycleService";

const ProjectListPage: React.FC = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectSummaryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadProjects = async (keyword = search) => {
    setLoading(true);
    try {
      const res = await getProjects(0, 20, keyword || undefined);
      setProjects(res.content || []);
    } catch {
      setMessage({ type: "error", text: "Unable to load projects." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadProjects(); }, []);

  return (
    <DashboardLayout pageTitle="Project Lifecycle Documentation">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Projects</h1>
            <p className="text-sm text-gray-400">Central workspace for project documentation and delivery artifacts.</p>
          </div>
          <PermissionGate anyOf={MODULE_CREATE.projects}>
          <button onClick={() => navigate("/projects/new")} className="rounded-xl bg-[#0d9488] px-4 py-2 text-sm font-semibold text-white">Create Project</button>
          </PermissionGate>
        </div>
        {message && <div className={`rounded-xl px-4 py-3 text-sm ${message.type === "success" ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"}`}>{message.text}</div>}
        <div className="rounded-2xl border border-white/5 bg-[#15171e] p-4">
          <div className="mb-4 flex items-center gap-3">
            <input value={search} onChange={(e) => setSearch(e.target.value)} className="flex-1 rounded-xl border border-white/5 bg-[#0f1117] px-4 py-2 text-sm text-white" placeholder="Search by project name or number" />
            <button onClick={() => void loadProjects()} className="rounded-xl bg-[#0d9488] px-4 py-2 text-sm font-semibold text-white">Search</button>
          </div>
          {loading ? <div className="py-10 text-center text-gray-400">Loading...</div> : projects.length === 0 ? <div className="py-10 text-center text-gray-400">No projects found.</div> : <div className="space-y-3">{projects.map((project) => <button key={project.id} onClick={() => navigate(`/projects/${project.id}`)} className="flex w-full items-center justify-between rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-left hover:bg-white/5"><div><p className="font-semibold text-white">{project.projectNumber} — {project.projectName}</p><p className="text-sm text-gray-400">{project.organizationName || "—"}</p></div><div className="text-sm text-gray-400">{project.status}</div></button>)}</div>}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ProjectListPage;
