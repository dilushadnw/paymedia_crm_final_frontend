import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import { archiveProject, getProjectById, getProjectDocuments, type ProjectResponse, type ProjectDocumentResponse } from "../../services/projectLifecycleService";

const ProjectDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [documents, setDocuments] = useState<ProjectDocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [projectData, documentData] = await Promise.all([getProjectById(id), getProjectDocuments(id)]);
        setProject(projectData);
        setDocuments(documentData.content || []);
      } catch {
        setMessage({ type: "error", text: "Unable to load project details." });
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [id]);

  const handleArchive = async () => {
    if (!id) return;
    setActionLoading(true);
    try {
      await archiveProject(id);
      setMessage({ type: "success", text: "Project archived successfully." });
      navigate("/projects");
    } catch (error: any) {
      setMessage({ type: "error", text: error?.response?.data?.message || "Unable to archive project." });
    } finally {
      setActionLoading(false);
    }
  };

  if (!project) return <DashboardLayout pageTitle="Project Details"><div className="py-20 text-center text-gray-400">{loading ? "Loading..." : "Project not found."}</div></DashboardLayout>;

  return (
    <DashboardLayout pageTitle={project.projectName}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">{project.projectName}</h1>
            <p className="text-sm text-gray-400">{project.projectNumber}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => navigate(`/projects/${project.id}/edit`)} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white">Edit</button>
            <button onClick={() => navigate(`/projects/${project.id}/workspace`)} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white">Workspace</button>
            <button onClick={handleArchive} disabled={actionLoading} className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-2 text-sm text-rose-300 disabled:cursor-not-allowed disabled:opacity-60">{actionLoading ? "Archiving..." : "Archive"}</button>
          </div>
        </div>
        {message && <div className={`rounded-xl px-4 py-3 text-sm ${message.type === "success" ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"}`}>{message.text}</div>}
        <div className="rounded-2xl border border-white/5 bg-[#15171e] p-6">
          <p className="text-sm text-gray-400">Status: {project.status}</p>
          <p className="mt-2 text-sm text-gray-300">{project.description || "No description provided."}</p>
        </div>
        <div className="rounded-2xl border border-white/5 bg-[#15171e] p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Documents</h2>
            <button onClick={() => navigate(`/projects/${project.id}/upload`)} className="rounded-xl bg-[#0d9488] px-4 py-2 text-sm font-semibold text-white">Upload Document</button>
          </div>
          <div className="mt-4 space-y-2">{documents.map((doc) => <div key={doc.id} className="rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-gray-300">{doc.title} — {doc.status}</div>)}</div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ProjectDetailsPage;
