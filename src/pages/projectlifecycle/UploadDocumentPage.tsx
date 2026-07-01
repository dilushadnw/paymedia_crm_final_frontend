import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import { uploadProjectDocumentVersion } from "../../services/projectLifecycleService";

const UploadDocumentPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [documentId, setDocumentId] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleUpload = async () => {
    if (!documentId.trim() || !file) {
      setMessage({ type: "error", text: "Enter a document ID and choose a file before uploading." });
      return;
    }
    setLoading(true);
    setMessage(null);
    try {
      await uploadProjectDocumentVersion(documentId, file);
      setMessage({ type: "success", text: "Document version uploaded successfully." });
      setFile(null);
    } catch (error: any) {
      setMessage({ type: "error", text: error?.response?.data?.message || "Unable to upload document version." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout pageTitle="Upload Document">
      <div className="mx-auto max-w-2xl rounded-2xl border border-white/5 bg-[#15171e] p-6">
        <h1 className="text-2xl font-bold text-white">Upload Document Version</h1>
        {message && <div className={`mt-4 rounded-xl px-4 py-3 text-sm ${message.type === "success" ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"}`}>{message.text}</div>}
        <input value={documentId} onChange={(e) => setDocumentId(e.target.value)} className="mt-4 w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white" placeholder="Document ID" />
        <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} className="mt-4 w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white" />
        <div className="mt-4 flex gap-2">
          <button onClick={handleUpload} disabled={loading} className="rounded-xl bg-[#0d9488] px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">{loading ? "Uploading..." : "Upload"}</button>
          <button onClick={() => navigate(`/projects/${id}`)} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-gray-300">Back</button>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default UploadDocumentPage;
