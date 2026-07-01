import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import { getProjectDocumentHistory, type DocumentVersionResponse } from "../../services/projectLifecycleService";

const VersionHistoryPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [versions, setVersions] = useState<DocumentVersionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        setVersions(await getProjectDocumentHistory(id));
      } catch {
        setMessage({ type: "error", text: "Unable to load version history." });
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [id]);

  return (
    <DashboardLayout pageTitle="Version History">
      <div className="rounded-2xl border border-white/5 bg-[#15171e] p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Version History</h1>
            <p className="text-sm text-gray-400">Review every uploaded version for this document.</p>
          </div>
          <button onClick={() => navigate(`/projects/${id}`)} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-gray-300">Back</button>
        </div>
        {message && <div className={`mt-4 rounded-xl px-4 py-3 text-sm ${message.type === "success" ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"}`}>{message.text}</div>}
        {loading ? <div className="mt-4 text-center text-gray-400">Loading...</div> : <div className="mt-4 space-y-2">{versions.map((version) => <div key={version.id} className="rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-gray-300">Version {version.versionNumber} — {version.comments || "No comments"}</div>)}</div>}
      </div>
    </DashboardLayout>
  );
};

export default VersionHistoryPage;
