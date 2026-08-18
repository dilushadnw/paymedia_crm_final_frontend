import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";
import { knowledgeHubService } from "../../services/knowledgeHubService";
import type { DocumentTemplate, TemplateCategory, DocumentTemplateVersion } from "../../types/knowledgeHub";
import {
  FileText,
  Plus,
  Search,
  Filter,
  Copy,
  CheckCircle,
  Clock,
  Sparkles,
  History,
  Trash2,
  ExternalLink,
  ChevronRight,
} from "lucide-react";

export default function TemplateLibraryPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialCategory = searchParams.get("category");

  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
  const [categories, setCategories] = useState<TemplateCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || "");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // Version modal state
  const [showVersionModal, setShowVersionModal] = useState(false);
  const [selectedTemplateName, setSelectedTemplateName] = useState("");
  const [versions, setVersions] = useState<DocumentTemplateVersion[]>([]);

  useEffect(() => {
    loadData();
  }, [selectedCategory]);

  async function loadData() {
    setLoading(true);
    try {
      const [tmplRes, catRes] = await Promise.all([
        knowledgeHubService.getTemplates({
          categoryId: selectedCategory || undefined,
          search: search || undefined,
        }),
        knowledgeHubService.getTemplateCategories(),
      ]);
      setTemplates(tmplRes);
      setCategories(catRes);
    } catch (err) {
      console.error("Error loading templates:", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleDuplicate(id: string) {
    try {
      await knowledgeHubService.duplicateTemplate(id);
      loadData();
    } catch (err) {
      console.error("Error duplicating template:", err);
    }
  }

  async function handlePublish(id: string) {
    try {
      await knowledgeHubService.publishTemplate(id);
      loadData();
    } catch (err) {
      console.error("Error publishing template:", err);
    }
  }

  async function handleViewVersions(tmpl: DocumentTemplate) {
    setSelectedTemplateName(tmpl.name);
    try {
      const verList = await knowledgeHubService.getTemplateVersions(tmpl.id);
      setVersions(verList);
      setShowVersionModal(true);
    } catch (err) {
      console.error("Error loading versions:", err);
    }
  }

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
                <span className="text-xs text-teal-400 font-semibold uppercase tracking-wider">Knowledge Hub</span>
                <ChevronRight size={14} className="text-gray-600" />
                <h1 className="text-2xl font-bold tracking-tight text-white">Document Templates Library</h1>
              </div>
              <p className="text-sm text-gray-400 mt-1">
                Institutional templates for legal NDAs, proposals, statements of work, and contract generation.
              </p>
            </div>

            <button
              onClick={() => navigate("/knowledge-hub/templates/new")}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-600 hover:to-emerald-600 text-white text-sm font-semibold shadow-lg shadow-teal-500/20 transition-all"
            >
              <Plus size={16} /> Create Template
            </button>
          </div>

          {/* ── Search & Category Filter ── */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#13151f] border border-white/5 rounded-2xl p-4">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && loadData()}
                placeholder="Search template name, category, or tokens..."
                className="w-full bg-[#1a1d27] border border-white/10 rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-teal-500/50"
              />
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-xs text-gray-400">
                <Filter size={14} /> Category:
              </div>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-[#1a1d27] border border-white/10 rounded-xl px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-teal-500/50"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* ── Template Cards Grid ── */}
          {loading ? (
            <div className="p-12 text-center text-gray-400 text-sm">Loading templates...</div>
          ) : templates.length === 0 ? (
            <div className="p-12 text-center bg-[#13151f] border border-white/5 rounded-2xl">
              <FileText size={36} className="mx-auto text-gray-600 mb-3" />
              <h3 className="text-base font-semibold text-gray-300">No templates found</h3>
              <p className="text-xs text-gray-500 mt-1">Create a template to enable automated document auto-population.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {templates.map((tmpl) => (
                <div
                  key={tmpl.id}
                  className="bg-[#13151f] border border-white/5 hover:border-teal-500/40 rounded-2xl p-5 flex flex-col justify-between transition-all group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="px-2.5 py-1 rounded-lg bg-white/5 text-gray-300 text-[10px] font-semibold tracking-wide">
                        {tmpl.documentType}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                          tmpl.status === "PUBLISHED"
                            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                            : "bg-amber-500/10 border-amber-500/30 text-amber-400"
                        }`}
                      >
                        {tmpl.status} • {tmpl.currentVersion}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-white group-hover:text-teal-400 transition-colors">
                      {tmpl.name}
                    </h3>
                    <p className="text-xs text-gray-400 mt-1 line-clamp-2">
                      {tmpl.description || "Standard institutional document template with dynamic CRM token bindings."}
                    </p>

                    <div className="mt-4 flex items-center gap-3 text-[11px] text-gray-500">
                      <span>Category: {tmpl.categoryName || "General"}</span>
                      <span>•</span>
                      <span>Author: {tmpl.createdBy || "Admin"}</span>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => navigate(`/knowledge-hub/templates/${tmpl.id}/edit`)}
                        className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium text-gray-300 transition-colors"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => handleDuplicate(tmpl.id)}
                        title="Duplicate Template"
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                      >
                        <Copy size={14} />
                      </button>

                      <button
                        onClick={() => handleViewVersions(tmpl)}
                        title="Version History"
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                      >
                        <History size={14} />
                      </button>
                    </div>

                    <button
                      onClick={() => navigate(`/knowledge-hub/generate?templateId=${tmpl.id}`)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-500/10 hover:bg-teal-500/20 border border-teal-500/30 text-teal-400 text-xs font-semibold transition-all"
                    >
                      Auto-Populate <Sparkles size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* ── Version History Modal ── */}
      {showVersionModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#13151f] border border-white/10 rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="text-base font-bold text-white">Version History</h3>
                <p className="text-xs text-gray-400">{selectedTemplateName}</p>
              </div>
              <button onClick={() => setShowVersionModal(false)} className="text-gray-400 hover:text-white text-sm">
                ✕
              </button>
            </div>

            <div className="max-h-72 overflow-y-auto space-y-3">
              {versions.length === 0 ? (
                <p className="text-xs text-gray-500">No version history records found.</p>
              ) : (
                versions.map((ver) => (
                  <div key={ver.id} className="p-3 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-teal-500/20 text-teal-400 text-xs font-bold">
                          {ver.versionNumber}
                        </span>
                        <span className="text-xs text-gray-300">{ver.changeSummary || "Template edit"}</span>
                      </div>
                      <p className="text-[10px] text-gray-500 mt-1">
                        By {ver.createdBy} • {new Date(ver.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setShowVersionModal(false)}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs text-white font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
