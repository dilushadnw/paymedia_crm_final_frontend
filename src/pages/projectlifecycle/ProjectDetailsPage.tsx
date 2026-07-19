import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CheckCircle2, CloudUpload, Download, FolderOpen, Loader2, X } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  archiveProject,
  getProjectById,
  getProjectDocuments,
  updateProjectDocument,
  type DocumentStatus,
  type ProjectDocumentResponse,
  type ProjectResponse,
} from "../../services/projectLifecycleService";

const DOC_STATUSES: { value: DocumentStatus; label: string }[] = [
  { value: "NOT_STARTED", label: "Not Started" },
  { value: "DRAFT", label: "Draft" },
  { value: "IN_REVIEW", label: "In Review" },
  { value: "APPROVED", label: "Approved" },
  { value: "SUPERSEDED", label: "Superseded" },
];

const STATUS_COLORS: Record<DocumentStatus, string> = {
  NOT_STARTED: "bg-gray-500/10 text-gray-400 border-gray-500/20",
  DRAFT: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  IN_REVIEW: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  APPROVED: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  SUPERSEDED: "bg-purple-500/10 text-purple-400 border-purple-500/20",
};

// ---- Document Management Modal ----
interface DocModalProps {
  projectId: string;
  doc: ProjectDocumentResponse;
  onClose: () => void;
  onSaved: (updated: ProjectDocumentResponse) => void;
}

const DocManageModal: React.FC<DocModalProps> = ({ projectId, doc, onClose, onSaved }) => {
  const [status, setStatus] = useState<DocumentStatus>(doc.status);
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const updated = await updateProjectDocument(
        projectId,
        doc.id,
        status,
        file ?? undefined,
        doc.documentType,
        doc.title
      );
      onSaved(updated);
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to update document.");
    } finally {
      setSaving(false);
    }
  };

  const fileName = doc.latestFilePath ? doc.latestFilePath.split("/").pop() : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="relative w-full max-w-lg rounded-2xl border border-white/10 bg-[#15171e] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">{doc.title}</h2>
            <p className="mt-0.5 text-xs text-gray-500">{doc.documentType.replace(/_/g, " ")}</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-gray-500 transition hover:bg-white/5 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-5">
          {/* Current file */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-400">CURRENT FILE</label>
            {fileName ? (
              <a
                href={`/uploads/project-documents/${fileName}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-[#0d9488] transition hover:border-[#0d9488]/30"
              >
                <Download size={14} />
                <span className="truncate">{fileName}</span>
                <span className="ml-auto shrink-0 rounded-full bg-[#0d9488]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0d9488] uppercase">
                  v{doc.currentVersion}
                </span>
              </a>
            ) : (
              <div className="rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-gray-500">
                No file uploaded yet
              </div>
            )}
          </div>

          {/* Upload new version */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-400">UPLOAD NEW VERSION (OPTIONAL)</label>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.png,.jpg,.zip"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            {file ? (
              <div className="flex items-center gap-3 rounded-xl border border-[#0d9488]/30 bg-[#0d9488]/5 px-4 py-3">
                <CheckCircle2 size={16} className="shrink-0 text-[#0d9488]" />
                <span className="truncate text-sm text-gray-300">{file.name}</span>
                <button
                  onClick={() => setFile(null)}
                  className="ml-auto shrink-0 text-gray-500 hover:text-rose-400"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center gap-2 rounded-xl border border-dashed border-white/10 px-4 py-3 text-sm text-gray-500 transition hover:border-[#0d9488]/40 hover:text-gray-300"
              >
                <CloudUpload size={16} />
                Click to select a file (PDF, Word, Excel…)
              </button>
            )}
          </div>

          {/* Status dropdown */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-400">DOCUMENT STATUS</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as DocumentStatus)}
              className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white outline-none transition focus:border-[#0d9488]"
            >
              {DOC_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          {error && <p className="rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-400">{error}</p>}

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-1">
            <button onClick={onClose} className="rounded-xl border border-white/10 px-5 py-2.5 text-sm text-gray-300 transition hover:bg-white/5">
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-[#0d9488] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f766e] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ---- Main Page ----
const ProjectDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [documents, setDocuments] = useState<ProjectDocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [modalDoc, setModalDoc] = useState<ProjectDocumentResponse | null>(null);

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

  const handleDocSaved = (updated: ProjectDocumentResponse) => {
    setDocuments((docs) => docs.map((d) => (d.id === updated.id ? updated : d)));
  };

  if (!project)
    return (
      <DashboardLayout pageTitle="Project Details">
        <div className="py-20 text-center text-gray-400">{loading ? "Loading..." : "Project not found."}</div>
      </DashboardLayout>
    );

  return (
    <DashboardLayout pageTitle={project.projectName}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">{project.projectName}</h1>
            <p className="text-sm text-gray-400">{project.projectNumber}</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => navigate(`/projects/${project.id}/edit`)}
              className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white transition hover:bg-white/5"
            >
              Edit
            </button>
            <button
              onClick={() => navigate(`/projects/${project.id}/workspace`)}
              className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white transition hover:bg-white/5"
            >
              Workspace
            </button>
            <button
              onClick={handleArchive}
              disabled={actionLoading}
              className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-2 text-sm text-rose-300 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {actionLoading ? "Archiving..." : "Archive"}
            </button>
          </div>
        </div>

        {message && (
          <div className={`rounded-xl px-4 py-3 text-sm ${message.type === "success" ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"}`}>
            {message.text}
          </div>
        )}

        {/* Project info */}
        <div className="rounded-2xl border border-white/5 bg-[#15171e] p-6">
          <p className="text-sm text-gray-400">Status: <span className="text-white font-medium">{project.status}</span></p>
          <p className="mt-2 text-sm text-gray-300">{project.description || "No description provided."}</p>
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
                  <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${STATUS_COLORS[doc.status]}`}>
                    {doc.status.replace("_", " ")}
                  </span>
                  <button
                    onClick={() => setModalDoc(doc)}
                    className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white transition hover:border-[#0d9488]/40 hover:bg-[#0d9488]/10 hover:text-[#0d9488]"
                  >
                    <CloudUpload size={12} />
                    Manage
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

      {/* Document Management Modal */}
      {modalDoc && id && (
        <DocManageModal
          projectId={id}
          doc={modalDoc}
          onClose={() => setModalDoc(null)}
          onSaved={handleDocSaved}
        />
      )}
    </DashboardLayout>
  );
};

export default ProjectDetailsPage;
