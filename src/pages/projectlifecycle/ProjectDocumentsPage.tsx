import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import { getProjectDocuments, uploadProjectDocument, type ProjectDocumentResponse } from "../../services/projectLifecycleService";
import { CloudUpload, CheckCircle2, Loader2 } from "lucide-react";

const ProjectDocumentsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [documents, setDocuments] = useState<ProjectDocumentResponse[]>([]);
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    getProjectDocuments(id).then((res) => setDocuments(res.content || []));
  }, [id]);

  const handleUpload = async (docId: string, docType: string, file: File) => {
    if (!id) return;
    setUploadingId(docId);
    try {
      const updatedDoc = await uploadProjectDocument(id, docType, file);
      setDocuments((docs) =>
        docs.map((d) => (d.id === docId ? updatedDoc : d))
      );
    } catch (error) {
      console.error("Failed to upload document", error);
      alert("Failed to upload document");
    } finally {
      setUploadingId(null);
    }
  };

  return (
    <DashboardLayout pageTitle="Project Documents">
      <div className="rounded-2xl border border-white/5 bg-[#15171e] p-6">
        <h1 className="text-2xl font-bold text-white">Mandatory Documents</h1>
        <p className="text-sm text-gray-400 mt-1 mb-6">Upload required documents for this project phase.</p>
        
        <div className="space-y-3">
          {documents.map((doc) => (
            <div key={doc.id} className="rounded-xl border border-white/5 bg-[#0f1117] px-4 py-4 flex items-center justify-between transition hover:bg-white/[0.02]">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-white">{doc.title}</h3>
                  {doc.status !== "NOT_STARTED" && (
                    <span className="flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-medium text-emerald-400 uppercase tracking-wider">
                      <CheckCircle2 size={12} /> {doc.status}
                    </span>
                  )}
                  {doc.status === "NOT_STARTED" && (
                    <span className="rounded-full bg-gray-500/10 px-2.5 py-0.5 text-[10px] font-medium text-gray-400 uppercase tracking-wider">
                      {doc.status.replace("_", " ")}
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-1">{doc.documentType.replace(/_/g, " ")}</p>
              </div>
              
              <div className="flex items-center gap-3">
                <input 
                  type="file" 
                  className="hidden" 
                  id={`upload-${doc.id}`} 
                  disabled={uploadingId === doc.id}
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleUpload(doc.id, doc.documentType, e.target.files[0]);
                    }
                  }} 
                />
                <label 
                  htmlFor={`upload-${doc.id}`} 
                  className={`flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl transition ${
                    uploadingId === doc.id 
                      ? "bg-[#0d9488]/50 text-white/50 cursor-not-allowed" 
                      : "bg-[#0d9488] text-white hover:bg-[#0f766e] cursor-pointer"
                  }`}
                >
                  {uploadingId === doc.id ? <Loader2 size={14} className="animate-spin" /> : <CloudUpload size={14} />}
                  {uploadingId === doc.id ? "Uploading..." : "Upload File"}
                </label>
              </div>
            </div>
          ))}
          {documents.length === 0 && (
            <div className="text-center py-10 text-gray-500 text-sm">
              No mandatory documents found for this project.
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ProjectDocumentsPage;
