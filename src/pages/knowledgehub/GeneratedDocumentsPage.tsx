import { useEffect, useState } from "react";
import KnowledgeAiSummary from "../../components/KnowledgeAiSummary";
import { useNavigate } from "react-router-dom";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";
import { knowledgeHubService } from "../../services/knowledgeHubService";
import type { GeneratedDocument } from "../../types/knowledgeHub";
import {
  FileText,
  Download,
  Eye,
  Plus,
  Search,
  CheckCircle2,
  Calendar,
  Building2,
  Users,
  ChevronRight,
  ArrowLeft,
} from "lucide-react";

export default function GeneratedDocumentsPage() {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState<GeneratedDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedDoc, setSelectedDoc] = useState<GeneratedDocument | null>(null);

  useEffect(() => {
    loadDocuments();
  }, []);

  async function loadDocuments() {
    setLoading(true);
    try {
      const list = await knowledgeHubService.getGeneratedDocuments();
      setDocuments(list);
    } catch (err) {
      console.error("Error loading generated documents:", err);
    } finally {
      setLoading(false);
    }
  }

  const filtered = documents.filter(
    (d) =>
      d.documentNumber.toLowerCase().includes(search.toLowerCase()) ||
      d.title.toLowerCase().includes(search.toLowerCase()) ||
      (d.organizationName && d.organizationName.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="flex h-screen bg-[#0d0f16] text-white overflow-hidden">
      <Sidebar />

      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar />

        <main className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* ── Header ── */}
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <button onClick={() => navigate("/knowledge-hub")} className="text-gray-400 hover:text-white">
                  <ArrowLeft size={16} />
                </button>
                <h1 className="text-2xl font-bold tracking-tight text-white">Generated Documents Ledger</h1>
              </div>
              <p className="text-sm text-gray-400 mt-1">
                Audit ledger of compliance agreements, MSAs, proposals, and project documents generated with frozen CRM data snapshots.
              </p>
            </div>

            <button
              onClick={() => navigate("/knowledge-hub/generate")}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-blue-500 hover:from-blue-600 hover:to-blue-600 text-white text-sm font-semibold shadow-lg shadow-blue-500/20 transition-all"
            >
              <Plus size={16} /> Generate New Document
            </button>
          </div>

          {/* ── Search Bar ── */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search document number, title, or client..."
              className="w-full bg-[#13151f] border border-white/10 rounded-2xl pl-11 pr-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500/50"
            />
          </div>

          {/* ── Documents Table ── */}
          <div className="bg-[#13151f] border border-white/5 rounded-2xl overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-200">Historical Generated Snapshot Records</h2>
              <span className="text-xs text-gray-400">{filtered.length} Documents</span>
            </div>

            {loading ? (
              <div className="p-12 text-center text-gray-400 text-sm">Loading documents ledger...</div>
            ) : filtered.length === 0 ? (
              <div className="p-12 text-center">
                <FileText size={36} className="mx-auto text-gray-600 mb-3" />
                <h3 className="text-base font-semibold text-gray-300">No generated documents</h3>
                <p className="text-xs text-gray-500 mt-1">Generate your first document from an approved template.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 text-[11px] font-bold text-gray-400 uppercase tracking-wider bg-white/[0.02]">
                      <th className="py-3.5 px-6">Document #</th>
                      <th className="py-3.5 px-6">Title & Template</th>
                      <th className="py-3.5 px-6">Client / Project</th>
                      <th className="py-3.5 px-6">Status</th>
                      <th className="py-3.5 px-6">Generated At</th>
                      <th className="py-3.5 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-xs text-gray-300">
                    {filtered.map((doc) => (
                      <tr key={doc.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-4 px-6 font-mono font-bold text-blue-400">{doc.documentNumber}</td>
                        <td className="py-4 px-6">
                          <p className="font-semibold text-white">{doc.title}</p>
                          <p className="text-[10px] text-gray-500">{doc.templateName}</p>
                        </td>
                        <td className="py-4 px-6">
                          <p className="font-medium text-gray-200">{doc.organizationName}</p>
                          {doc.projectName !== "N/A" && <p className="text-[10px] text-gray-500">{doc.projectName}</p>}
                        </td>
                        <td className="py-4 px-6">
                          <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-[10px] font-semibold">
                            {doc.status}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-gray-400">
                          {new Date(doc.generatedAt).toLocaleString()}
                          <p className="text-[10px] text-gray-500">By {doc.generatedBy}</p>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => setSelectedDoc(doc)}
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white transition-colors"
                              title="View Snapshot"
                            >
                              <Eye size={14} />
                            </button>
                            <a
                              href={`/api/v1/document-generation/documents/${doc.id}/download`}
                              download={`${doc.documentNumber}.html`}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-400 font-semibold text-xs transition-all"
                            >
                              <Download size={12} /> Download
                            </a>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* ── Snapshot Preview Modal ── */}
      {selectedDoc && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#13151f] border border-white/10 rounded-2xl max-w-3xl w-full p-6 space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="text-base font-bold text-white">{selectedDoc.title}</h3>
                <p className="text-xs text-gray-400 font-mono">{selectedDoc.documentNumber} • Generated {new Date(selectedDoc.generatedAt).toLocaleString()}</p>
              </div>
              <button onClick={() => setSelectedDoc(null)} className="text-gray-400 hover:text-white text-sm">
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4">
              <KnowledgeAiSummary key={selectedDoc.id} source={{ kind: "documents", id: selectedDoc.id }} />
              <div className="bg-white text-gray-900 p-6 rounded-xl text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: selectedDoc.resolvedContent }} />
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-white/10">
              <button
                onClick={() => setSelectedDoc(null)}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white"
              >
                Close
              </button>
              <a
                href={`/api/v1/document-generation/documents/${selectedDoc.id}/download`}
                download={`${selectedDoc.documentNumber}.html`}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-500 hover:bg-blue-600 text-xs font-bold text-white shadow-lg shadow-blue-500/20"
              >
                <Download size={14} /> Download Document File
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
