import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";
import { FolderOpen, Eye, Plus, Search, Filter, ChevronRight, FileText, Loader2 } from "lucide-react";
import { knowledgeHubService } from "../../services/knowledgeHubService";
import type { KnowledgeLibraryDocument, LibraryDocumentStatus } from "../../types/knowledgeHub";

const CATEGORY_NAMES: Record<string, string> = {
  finance: "Finance",
  legal: "Legal & Contracts",
  srs: "Technical SRS",
  projects: "Project Documentation",
  hr: "HR & Onboarding",
  sales: "Sales Proposals",
  comms: "Customer Communications",
};

const STATUS_COLORS: Record<LibraryDocumentStatus, string> = {
  NOT_STARTED: "bg-slate-500/10 text-slate-300 border-slate-500/20",
  DRAFT:       "bg-blue-500/10 text-blue-300 border-blue-500/20",
  IN_REVIEW:   "bg-amber-500/10 text-amber-300 border-amber-500/20",
  APPROVED:    "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
  SUPERSEDED:  "bg-purple-500/10 text-purple-300 border-purple-500/20",
};

export default function TemplateLibraryPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialCategory = searchParams.get("category") || "";

  const [docs, setDocs] = useState<KnowledgeLibraryDocument[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [newDocName, setNewDocName] = useState("");

  useEffect(() => {
    loadDocuments();
  }, [selectedCategory]);

  async function loadDocuments() {
    setLoading(true);
    setError("");
    try {
      const data = await knowledgeHubService.getLibraryDocuments({
        category: selectedCategory || undefined,
        search: search.trim() || undefined,
      });
      setDocs(data);
    } catch (err) {
      console.error("Failed to load library documents:", err);
      setError("Failed to load documents from server. Please refresh or verify network connection.");
    } finally {
      setLoading(false);
    }
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadDocuments();
  };

  const handleAddDocument = () => {
    setNewDocName("");
    setShowAddModal(true);
  };

  const handleConfirmAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocName || !newDocName.trim()) return;

    setCreating(true);
    try {
      const created = await knowledgeHubService.createLibraryDocument(
        newDocName.trim(),
        selectedCategory || "general"
      );
      setShowAddModal(false);
      navigate(`/knowledge-hub/document-details/${created.id}`);
    } catch (err) {
      console.error("Failed to create document:", err);
      alert("Failed to create document on server. Please try again.");
    } finally {
      setCreating(false);
    }
  };

  // Client-side search filtering if already loaded
  const filteredDocs = docs.filter((d) => {
    const matchCategory = !selectedCategory || d.categoryId === selectedCategory;
    const matchSearch = !search || d.title.toLowerCase().includes(search.toLowerCase());
    return matchCategory && matchSearch;
  });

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
                <span className="text-xs text-blue-400 font-semibold uppercase tracking-wider">Knowledge Hub</span>
                <ChevronRight size={14} className="text-gray-600" />
                <h1 className="text-2xl font-bold tracking-tight text-white">
                  {selectedCategory ? `${CATEGORY_NAMES[selectedCategory] || "Category"} Library` : "Documents Library"}
                </h1>
              </div>
              <p className="text-sm text-gray-400 mt-1">
                Institutional documents for legal, technical, finance, and organizational compliance.
              </p>
            </div>

            <button
              onClick={handleAddDocument}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white text-sm font-semibold shadow-lg shadow-blue-500/20 transition-all"
            >
              <Plus size={16} /> Add Document
            </button>
          </div>

          {/* ── Search & Category Filter ── */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#13151f] border border-white/5 rounded-2xl p-4">
            <form onSubmit={handleSearchSubmit} className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search document name..."
                className="w-full bg-[#1a1d27] border border-white/10 rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500/50"
              />
            </form>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-xs text-gray-400">
                <Filter size={14} /> Category:
              </div>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-[#1a1d27] border border-white/10 rounded-xl px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-blue-500/50"
              >
                <option value="">All Categories</option>
                {Object.entries(CATEGORY_NAMES).map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* ── Documents List ── */}
          {error && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm">
              {error}
            </div>
          )}

          {loading ? (
            <div className="p-12 text-center text-gray-400 text-sm flex items-center justify-center gap-2">
              <Loader2 className="animate-spin" size={18} /> Loading documents from server...
            </div>
          ) : filteredDocs.length === 0 ? (
            <div className="p-12 text-center bg-[#13151f] border border-white/5 rounded-2xl">
              <FileText size={36} className="mx-auto text-gray-600 mb-3" />
              <h3 className="text-base font-semibold text-gray-300">No documents found</h3>
              <p className="text-xs text-gray-500 mt-1">Add a document to list under this category.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between rounded-xl border border-white/5 bg-[#15171e] px-4 py-3.5 transition hover:bg-white/[0.02]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 text-gray-500">
                      <FolderOpen size={14} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">{doc.title}</p>
                      <p className="text-xs text-gray-500">
                        v{doc.currentVersion}.0 {doc.fileName ? `· ${doc.fileName}` : "· No file uploaded yet"}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3 ml-4">
                    <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-wider ${STATUS_COLORS[doc.status] || STATUS_COLORS.NOT_STARTED}`}>
                      {doc.status.replace("_", " ")}
                    </span>
                    <button
                      onClick={() => navigate(`/knowledge-hub/document-details/${doc.id}`)}
                      className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white transition hover:border-[#2563eb]/40 hover:bg-[#2563eb]/10 hover:text-[#2563eb]"
                    >
                      <Eye size={12} />
                      Upload/View
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* ── Add Document Modal ── */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#13151f] border border-white/10 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <h3 className="text-lg font-bold text-white">Add New Document</h3>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-white text-sm">
                ✕
              </button>
            </div>

            <form onSubmit={handleConfirmAdd} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-300 mb-2">Document Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Finance Audit Checklist"
                  value={newDocName}
                  onChange={(e) => setNewDocName(e.target.value)}
                  className="w-full bg-[#1a1d27] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500/50"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-gray-300 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white transition disabled:opacity-50"
                >
                  {creating ? "Creating..." : "Create Document"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

