import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import { getProjectDocuments, type ProjectDocumentResponse } from "../../services/projectLifecycleService";

const ProjectDocumentsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [documents, setDocuments] = useState<ProjectDocumentResponse[]>([]);

  useEffect(() => {
    if (!id) return;
    getProjectDocuments(id).then((res) => setDocuments(res.content || []));
  }, [id]);

  return (
    <DashboardLayout pageTitle="Project Documents">
      <div className="rounded-2xl border border-white/5 bg-[#15171e] p-6">
        <h1 className="text-2xl font-bold text-white">Documents</h1>
        <div className="mt-4 space-y-2">{documents.map((doc) => <div key={doc.id} className="rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-gray-300">{doc.title} <span className="text-gray-500">({doc.documentType})</span></div>)}</div>
      </div>
    </DashboardLayout>
  );
};

export default ProjectDocumentsPage;
