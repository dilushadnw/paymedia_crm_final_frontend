import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import { addProjectDocumentComment, approveProjectDocument, createProjectDocument, getProjectDocumentComments, getProjectDocumentHistory, getProjectDocuments, rejectProjectDocument, uploadProjectDocumentVersion, type DocumentCommentResponse, type DocumentVersionResponse, type ProjectDocumentRequest, type ProjectDocumentResponse } from "../../services/projectLifecycleService";

const ProjectWorkspacePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [documents, setDocuments] = useState<ProjectDocumentResponse[]>([]);
  const [selectedDocumentId, setSelectedDocumentId] = useState<string>("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [commentLoading, setCommentLoading] = useState(false);
  const [creatingDocument, setCreatingDocument] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [commentText, setCommentText] = useState("");
  const [versions, setVersions] = useState<DocumentVersionResponse[]>([]);
  const [comments, setComments] = useState<DocumentCommentResponse[]>([]);
  const [newDocument, setNewDocument] = useState<ProjectDocumentRequest>({ projectId: id || "", documentType: "PROJECT_PLAN", title: "", description: "" });

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const res = await getProjectDocuments(id);
        const docs = res.content || [];
        setDocuments(docs);
        if (docs.length) {
          setSelectedDocumentId(docs[0].id);
          const [history, commentsData] = await Promise.all([getProjectDocumentHistory(docs[0].id), getProjectDocumentComments(docs[0].id)]);
          setVersions(history);
          setComments(commentsData);
        }
      } catch {
        setMessage({ type: "error", text: "Unable to load project workspace data." });
      }
    };
    void load();
  }, [id]);

  const refreshDocumentState = async (documentId: string) => {
    const [history, commentsData] = await Promise.all([getProjectDocumentHistory(documentId), getProjectDocumentComments(documentId)]);
    setVersions(history);
    setComments(commentsData);
  };

  const handleUpload = async () => {
    if (!selectedDocumentId || !file) {
      setMessage({ type: "error", text: "Select a document and choose a file before uploading." });
      return;
    }
    setUploading(true);
    setMessage(null);
    try {
      await uploadProjectDocumentVersion(selectedDocumentId, file);
      setMessage({ type: "success", text: "Document version uploaded successfully." });
      await refreshDocumentState(selectedDocumentId);
      setFile(null);
    } catch (error: any) {
      setMessage({ type: "error", text: error?.response?.data?.message || "Unable to upload document version." });
    } finally {
      setUploading(false);
    }
  };

  const handleApprove = async () => {
    if (!selectedDocumentId) return;
    setActionLoading(true);
    try {
      await approveProjectDocument(selectedDocumentId);
      setMessage({ type: "success", text: "Document approved successfully." });
      const docs = await getProjectDocuments(id);
      setDocuments(docs.content || []);
    } catch (error: any) {
      setMessage({ type: "error", text: error?.response?.data?.message || "Unable to approve document." });
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selectedDocumentId) return;
    setActionLoading(true);
    try {
      await rejectProjectDocument(selectedDocumentId);
      setMessage({ type: "success", text: "Document rejected." });
      const docs = await getProjectDocuments(id);
      setDocuments(docs.content || []);
    } catch (error: any) {
      setMessage({ type: "error", text: error?.response?.data?.message || "Unable to reject document." });
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateDocument = async () => {
    if (!id || !newDocument.title.trim()) {
      setMessage({ type: "error", text: "Document title is required." });
      return;
    }
    setCreatingDocument(true);
    setMessage(null);
    try {
      const created = await createProjectDocument({ ...newDocument, projectId: id });
      const docs = await getProjectDocuments(id);
      setDocuments(docs.content || []);
      setSelectedDocumentId(created.id);
      setNewDocument({ projectId: id, documentType: "PROJECT_PLAN", title: "", description: "" });
      setMessage({ type: "success", text: "Document created successfully." });
    } catch (error: any) {
      setMessage({ type: "error", text: error?.response?.data?.message || "Unable to create document." });
    } finally {
      setCreatingDocument(false);
    }
  };

  const handleCommentSubmit = async () => {
    if (!selectedDocumentId || !commentText.trim()) {
      setMessage({ type: "error", text: "Comment text is required." });
      return;
    }
    setCommentLoading(true);
    setMessage(null);
    try {
      await addProjectDocumentComment(selectedDocumentId, commentText.trim());
      await refreshDocumentState(selectedDocumentId);
      setCommentText("");
      setMessage({ type: "success", text: "Comment added." });
    } catch (error: any) {
      setMessage({ type: "error", text: error?.response?.data?.message || "Unable to add comment." });
    } finally {
      setCommentLoading(false);
    }
  };

  return (
    <DashboardLayout pageTitle="Project Workspace">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Project Workspace</h1>
            <p className="text-sm text-gray-400">Upload versions, review approvals, and track document status.</p>
          </div>
          <button onClick={() => navigate(`/projects/${id}`)} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white">Back</button>
        </div>
        {message && <div className={`rounded-xl px-4 py-3 text-sm ${message.type === "success" ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"}`}>{message.text}</div>}
        <div className="rounded-2xl border border-white/5 bg-[#15171e] p-6">
          <h2 className="text-lg font-semibold text-white">Create Document</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <input value={newDocument.title} onChange={(e) => setNewDocument((current) => ({ ...current, title: e.target.value }))} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white" placeholder="Document title" />
            <select value={newDocument.documentType} onChange={(e) => setNewDocument((current) => ({ ...current, documentType: e.target.value as any }))} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white">
              <option value="PROJECT_PLAN">Project Plan</option>
              <option value="KICKOFF_DOCUMENT">Kickoff Document</option>
              <option value="PAYMENT_PLAN">Payment Plan</option>
              <option value="SOFTWARE_REQUIREMENTS_SPECIFICATION">Software Requirements Specification</option>
              <option value="TECHNICAL_ARCHITECTURE">Technical Architecture</option>
              <option value="UAT_PLAN">UAT Plan</option>
              <option value="UAT_SIGN_OFF">UAT Sign Off</option>
              <option value="GO_LIVE_DOCUMENT">Go Live Document</option>
              <option value="HANDOVER_DOCUMENT">Handover Document</option>
              <option value="PROJECT_COMPLETION_REPORT">Project Completion Report</option>
            </select>
          </div>
          <textarea value={newDocument.description || ""} onChange={(e) => setNewDocument((current) => ({ ...current, description: e.target.value }))} className="mt-3 w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white" rows={3} placeholder="Description" />
          <button onClick={handleCreateDocument} disabled={creatingDocument} className="mt-3 rounded-xl bg-[#0d9488] px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">{creatingDocument ? "Creating..." : "Create Document"}</button>
        </div>

        <div className="rounded-2xl border border-white/5 bg-[#15171e] p-6">
          <select value={selectedDocumentId} onChange={(e) => { const nextId = e.target.value; setSelectedDocumentId(nextId); void refreshDocumentState(nextId); }} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white">
            {documents.map((doc) => <option key={doc.id} value={doc.id}>{doc.title}</option>)}
          </select>
          <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} className="mt-4 w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white" />
          <div className="mt-4 flex gap-2">
            <button onClick={handleUpload} disabled={uploading} className="rounded-xl bg-[#0d9488] px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">{uploading ? "Uploading..." : "Upload Version"}</button>
            <button onClick={handleApprove} disabled={actionLoading} className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-300 disabled:cursor-not-allowed disabled:opacity-60">{actionLoading ? "Working..." : "Approve"}</button>
            <button onClick={handleReject} disabled={actionLoading} className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-2 text-sm text-rose-300 disabled:cursor-not-allowed disabled:opacity-60">{actionLoading ? "Working..." : "Reject"}</button>
          </div>
        </div>

        <div className="rounded-2xl border border-white/5 bg-[#15171e] p-6">
          <h2 className="text-lg font-semibold text-white">Version History</h2>
          <div className="mt-4 space-y-2">{versions.length === 0 ? <p className="text-sm text-gray-400">No versions uploaded yet.</p> : versions.map((version) => <div key={version.id} className="rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-gray-300">Version {version.versionNumber} — {version.changeSummary || version.comments || "Uploaded"}</div>)}</div>
        </div>

        <div className="rounded-2xl border border-white/5 bg-[#15171e] p-6">
          <h2 className="text-lg font-semibold text-white">Comments</h2>
          <textarea value={commentText} onChange={(e) => setCommentText(e.target.value)} className="mt-4 w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white" rows={3} placeholder="Add a comment" />
          <button onClick={handleCommentSubmit} disabled={commentLoading} className="mt-3 rounded-xl bg-[#0d9488] px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">{commentLoading ? "Adding..." : "Add Comment"}</button>
          <div className="mt-4 space-y-2">{comments.length === 0 ? <p className="text-sm text-gray-400">No comments yet.</p> : comments.map((comment) => <div key={comment.id} className="rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-gray-300">{comment.comment}</div>)}</div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ProjectWorkspacePage;
