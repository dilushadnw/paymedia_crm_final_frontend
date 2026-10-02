import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FolderOpen, Eye, AlertTriangle, Link2, CheckCircle, Plus } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  getProjectById,
  getProjectDocuments,
  type DocumentStatus,
  type ProjectDocumentResponse,
  type ProjectResponse,
} from "../../services/projectLifecycleService";

const STATUS_COLORS: Record<DocumentStatus, string> = {
  NOT_STARTED: "bg-gray-500/10 text-gray-400 border-gray-500/20",
  DRAFT: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  IN_REVIEW: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  APPROVED: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  SUPERSEDED: "bg-purple-500/10 text-purple-400 border-purple-500/20",
};

const ProjectDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [documents, setDocuments] = useState<ProjectDocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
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

  if (loading) {
    return (
      <DashboardLayout pageTitle="Project Details">
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#2563eb] border-t-transparent" />
        </div>
      </DashboardLayout>
    );
  }

  if (!project) {
    return (
      <DashboardLayout pageTitle="Project Details">
        <div className="py-20 text-center">
          <AlertTriangle size={32} className="mx-auto mb-3 text-rose-400" />
          <p className="text-gray-400">Project not found.</p>
          <button
            onClick={() => navigate("/projects")}
            className="mt-4 text-sm text-[#60a5fa] hover:underline"
          >
            ← Back to Projects
          </button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout pageTitle={project.projectName}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">{project.projectName}</h1>
            <p className="text-sm text-gray-400">{project.projectNumber}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Agreement section */}
            {project.agreementId && (
              <button
                onClick={() => navigate(`/agreements/${project.agreementId}`)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/20 bg-blue-500/10 px-3.5 py-2 text-sm font-semibold text-blue-300 transition hover:bg-blue-500/20 shadow-sm"
                title="View linked Agreement"
              >
                <CheckCircle size={14} className="text-blue-400" />
                Agreement: {project.agreementCode || "View"}
              </button>
            )}
            <button
              onClick={() =>
                navigate("/agreements/new", {
                  state: { projectId: project.id, organizationId: project.organizationId },
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] px-3.5 py-2 text-sm font-semibold text-white transition shadow-sm"
            >
              <Plus size={14} />
              Create Agreement
            </button>

            {/* PO section - only 1 PO per project */}
            {project.purchaseOrderId ? (
              <button
                onClick={() => navigate(`/purchase-orders/${project.purchaseOrderId}`)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/20 bg-blue-500/10 px-3.5 py-2 text-sm font-semibold text-blue-300 transition hover:bg-blue-500/20 shadow-sm"
                title="View linked Purchase Order"
              >
                <CheckCircle size={14} className="text-blue-400" />
                PO: {project.purchaseOrderNumber || "View"}
              </button>
            ) : (
              <button
                onClick={() =>
                  navigate("/purchase-orders/new", {
                    state: { projectId: project.id, organizationId: project.organizationId },
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] px-3.5 py-2 text-sm font-semibold text-white transition shadow-sm"
              >
                <Plus size={14} />
                Create Purchase Order
              </button>
            )}
          </div>
        </div>

        {message && (
          <div className={`rounded-xl px-4 py-3 text-sm ${message.type === "success" ? "bg-blue-500/15 text-blue-300" : "bg-rose-500/15 text-rose-300"}`}>
            {message.text}
          </div>
        )}

        {/* Project info */}
        <div className="rounded-2xl border border-white/5 bg-[#15171e] p-6">
          <p className="text-sm text-gray-400">
            Status: <span className="text-white font-medium">{project.status}</span>
          </p>
          <p className="mt-2 text-sm text-gray-300">{project.description || "No description provided."}</p>

          {/* Current legal doc status */}
          <div className="mt-4 flex flex-wrap gap-4">
            <div className="flex items-center gap-2 text-xs">
              {project.agreementId ? (
                <CheckCircle size={14} className="text-blue-400" />
              ) : (
                <Link2 size={14} className="text-amber-400" />
              )}
              <span className={project.agreementId ? "text-blue-300" : "text-amber-300"}>
                Agreement: {project.agreementCode || (project.agreementId ? project.agreementId : "Not linked")}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              {project.purchaseOrderId ? (
                <CheckCircle size={14} className="text-blue-400" />
              ) : (
                <Link2 size={14} className="text-amber-400" />
              )}
              <span className={project.purchaseOrderId ? "text-blue-300" : "text-amber-300"}>
                Purchase Order: {project.purchaseOrderNumber || (project.purchaseOrderId ? project.purchaseOrderId : "Not linked")}
              </span>
            </div>
          </div>
        </div>

        {/* Documents */}
        <div className="rounded-2xl border border-white/5 bg-[#15171e] p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">Mandatory Documents</h2>
              <p className="text-xs text-gray-500 mt-0.5">Click Manage on any document to upload or update its status.</p>
            </div>
            <span className="rounded-full border border-white/5 bg-[#0f1117] px-3 py-1 text-xs text-gray-400">
              {documents.filter((d) => d.status !== "NOT_STARTED").length} / {documents.length} started
            </span>
          </div>

          <div className="space-y-2">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3.5 transition hover:bg-white/[0.02]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 text-gray-500">
                    <FolderOpen size={14} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">{doc.title}</p>
                    <p className="text-xs text-gray-500">{doc.documentType.replace(/_/g, " ")}</p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3 ml-4">
                  <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-wider ${STATUS_COLORS[doc.status]}`}>
                    {doc.status.replace("_", " ")}
                  </span>
                  <button
                    onClick={() => navigate(`/projects/${id}/documents/${doc.documentType}`)}
                    className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white transition hover:border-[#2563eb]/40 hover:bg-[#2563eb]/10 hover:text-[#2563eb]"
                  >
                    <Eye size={12} />
                    Upload/View
                  </button>
                </div>
              </div>
            ))}

            {documents.length === 0 && (
              <div className="py-10 text-center text-sm text-gray-500">No mandatory documents found.</div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ProjectDetailsPage;
