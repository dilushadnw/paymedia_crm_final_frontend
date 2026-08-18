import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";
import { knowledgeHubService } from "../../services/knowledgeHubService";
import type { DashboardSummary, TemplateCategory, DocumentTemplate, KnowledgeArticle } from "../../types/knowledgeHub";
import {
  FileText,
  BookOpen,
  Star,
  Download,
  Plus,
  Search,
  Folder,
  Code,
  Users,
  DollarSign,
  Rocket,
  MessageSquare,
  ChevronRight,
  TrendingUp,
  Shield,
  Layers,
  ArrowUpRight,
  Clock,
  Sparkles,
} from "lucide-react";

export default function KnowledgeHubDashboardPage() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<"templates" | "articles">("templates");
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [categories, setCategories] = useState<TemplateCategory[]>([]);
  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    loadDashboardData();
  }, []);

  async function loadDashboardData() {
    setLoading(true);
    try {
      const [sumRes, catRes, tmplRes, artRes] = await Promise.all([
        knowledgeHubService.getDashboardSummary(),
        knowledgeHubService.getTemplateCategories(),
        knowledgeHubService.getTemplates(),
        knowledgeHubService.getArticles(),
      ]);
      setSummary(sumRes);
      setCategories(catRes);
      setTemplates(tmplRes);
      setArticles(artRes);
    } catch (err) {
      console.error("Error loading knowledge hub dashboard:", err);
    } finally {
      setLoading(false);
    }
  }

  function handleSearch(q: string) {
    setSearchQuery(q);
    if (!q.trim()) {
      loadDashboardData();
      return;
    }
    knowledgeHubService.search(q).then((res) => {
      setTemplates(res.templates);
      setArticles(res.articles);
    });
  }

  function getCategoryIcon(name: string) {
    if (name.includes("Legal")) return <FileText size={20} className="text-indigo-400" />;
    if (name.includes("Sales")) return <TrendingUp size={20} className="text-emerald-400" />;
    if (name.includes("Technical")) return <Code size={20} className="text-blue-400" />;
    if (name.includes("HR")) return <Users size={20} className="text-purple-400" />;
    if (name.includes("Finance")) return <DollarSign size={20} className="text-amber-400" />;
    if (name.includes("Project")) return <Rocket size={20} className="text-teal-400" />;
    if (name.includes("Communication")) return <MessageSquare size={20} className="text-rose-400" />;
    return <Folder size={20} className="text-teal-400" />;
  }

  return (
    <div className="flex h-screen bg-[#0d0f16] text-white overflow-hidden">
      <Sidebar />

      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar />

        <main className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* ── Header ── */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-white">Knowledge Hub</h1>
                <span className="px-2.5 py-0.5 rounded-full bg-teal-500/10 border border-teal-500/20 text-teal-400 text-xs font-semibold">
                  Institutional Intelligence
                </span>
              </div>
              <p className="text-sm text-gray-400 mt-1">
                Centralized repository for institutional intelligence, reusable contract templates, and CRM data resolution.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate("/knowledge-hub/generate")}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-medium text-gray-200 transition-all shadow-sm"
              >
                <Sparkles size={16} className="text-teal-400" /> Auto-Populate Document
              </button>

              <button
                onClick={() => navigate("/knowledge-hub/templates/new")}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-600 hover:to-emerald-600 text-white text-sm font-semibold shadow-lg shadow-teal-500/20 transition-all"
              >
                <Plus size={16} /> Create Template
              </button>
            </div>
          </div>

          {/* ── Search Bar ── */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search templates, clauses, or KB articles by title, description, or CRM dynamic tokens..."
              className="w-full bg-[#161922] border border-white/10 rounded-2xl pl-12 pr-4 py-3.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-teal-500/50 transition-all shadow-inner"
            />
          </div>

          {/* ── 4 Real Persisted Stats Cards ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#13151f] border border-white/5 rounded-2xl p-5 relative overflow-hidden group hover:border-teal-500/30 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Templates</span>
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <FileText size={20} />
                </div>
              </div>
              <p className="text-3xl font-extrabold text-white mt-3 tracking-tight">
                {summary?.totalTemplates ?? 0}
              </p>
              <p className="text-xs text-gray-500 mt-1">Persisted in database</p>
            </div>

            <div className="bg-[#13151f] border border-white/5 rounded-2xl p-5 relative overflow-hidden group hover:border-teal-500/30 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Active KB Articles</span>
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                  <BookOpen size={20} />
                </div>
              </div>
              <p className="text-3xl font-extrabold text-white mt-3 tracking-tight">
                {summary?.activeArticles ?? 0}
              </p>
              <p className="text-xs text-gray-500 mt-1">Published institutional guides</p>
            </div>

            <div className="bg-[#13151f] border border-white/5 rounded-2xl p-5 relative overflow-hidden group hover:border-teal-500/30 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Most Used</span>
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                  <Star size={20} />
                </div>
              </div>
              <p className="text-base font-bold text-white mt-3 truncate">
                {summary?.mostUsedTemplate?.name ?? "Standard NDA"}
              </p>
              <p className="text-xs text-purple-400 mt-1 font-medium">
                {summary?.mostUsedTemplate?.usageCount ?? 0} document generations
              </p>
            </div>

            <div className="bg-[#13151f] border border-white/5 rounded-2xl p-5 relative overflow-hidden group hover:border-teal-500/30 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Downloads This Month</span>
                <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
                  <Download size={20} />
                </div>
              </div>
              <p className="text-3xl font-extrabold text-white mt-3 tracking-tight">
                {summary?.downloadsThisMonth ?? 0}
              </p>
              <p className="text-xs text-gray-500 mt-1">Audit-tracked downloads</p>
            </div>
          </div>

          {/* ── Tabs (Document Templates Library vs Knowledge Base Articles) ── */}
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <div className="flex items-center gap-6">
              <button
                onClick={() => setActiveTab("templates")}
                className={`text-sm font-semibold pb-2 border-b-2 transition-all ${
                  activeTab === "templates"
                    ? "border-teal-400 text-teal-400"
                    : "border-transparent text-gray-400 hover:text-gray-200"
                }`}
              >
                Document Templates Library ({templates.length})
              </button>
              <button
                onClick={() => setActiveTab("articles")}
                className={`text-sm font-semibold pb-2 border-b-2 transition-all ${
                  activeTab === "articles"
                    ? "border-teal-400 text-teal-400"
                    : "border-transparent text-gray-400 hover:text-gray-200"
                }`}
              >
                Knowledge Base Articles ({articles.length})
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate("/knowledge-hub/documents")}
                className="text-xs font-medium text-gray-400 hover:text-white flex items-center gap-1 transition-colors"
              >
                Generated Documents Ledger <ChevronRight size={14} />
              </button>
            </div>
          </div>

          {/* ── Tab Content ── */}
          {activeTab === "templates" ? (
            <div className="space-y-6">
              {/* Category Folders Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {categories.map((cat) => {
                  const count = templates.filter((t) => t.categoryId === cat.id).length;
                  return (
                    <div
                      key={cat.id}
                      onClick={() => navigate(`/knowledge-hub/templates?category=${cat.id}`)}
                      className="bg-[#13151f] border border-white/5 hover:border-teal-500/40 rounded-2xl p-5 cursor-pointer transition-all duration-200 hover:translate-y-[-2px] group"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="p-3 rounded-xl bg-white/5 group-hover:bg-teal-500/10 transition-colors">
                          {getCategoryIcon(cat.name)}
                        </div>
                        {cat.frequent && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-semibold border border-emerald-500/20">
                            FREQUENT
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-bold text-white group-hover:text-teal-400 transition-colors">
                        {cat.name}
                      </h3>
                      <p className="text-xs text-gray-400 mt-1 line-clamp-2">{cat.description}</p>

                      <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-gray-500">
                        <span>{count} Templates</span>
                        <ArrowUpRight size={14} className="group-hover:text-teal-400 transition-colors" />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Template Cards Grid */}
              {templates.length === 0 ? (
                <div className="p-12 text-center bg-[#13151f] border border-white/5 rounded-2xl">
                  <FileText size={36} className="mx-auto text-gray-600 mb-3" />
                  <h3 className="text-base font-semibold text-gray-300">No document templates available</h3>
                  <p className="text-xs text-gray-500 mt-1">Create your first template to enable automated CRM document generation.</p>
                  <button
                    onClick={() => navigate("/knowledge-hub/templates/new")}
                    className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-600 text-white text-xs font-semibold transition-all"
                  >
                    <Plus size={14} /> Create First Template
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {templates.slice(0, 6).map((tmpl) => (
                    <div
                      key={tmpl.id}
                      className="bg-[#13151f] border border-white/5 hover:border-white/20 rounded-2xl p-5 flex flex-col justify-between transition-all"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="px-2.5 py-1 rounded-lg bg-white/5 text-gray-300 text-[10px] font-semibold">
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

                        <h4 className="text-base font-bold text-white mt-1">{tmpl.name}</h4>
                        <p className="text-xs text-gray-400 mt-1 line-clamp-2">
                          {tmpl.description || "Standard document template with dynamic CRM token mappings."}
                        </p>
                      </div>

                      <div className="mt-5 pt-3 border-t border-white/5 flex items-center justify-between">
                        <button
                          onClick={() => navigate(`/knowledge-hub/templates/${tmpl.id}/edit`)}
                          className="text-xs text-gray-400 hover:text-white transition-colors"
                        >
                          Edit Template
                        </button>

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
            </div>
          ) : (
            <div className="space-y-4">
              {articles.length === 0 ? (
                <div className="p-12 text-center bg-[#13151f] border border-white/5 rounded-2xl">
                  <BookOpen size={36} className="mx-auto text-gray-600 mb-3" />
                  <h3 className="text-base font-semibold text-gray-300">No knowledge articles available</h3>
                  <p className="text-xs text-gray-500 mt-1">Publish operational guides, security protocols, and integration SOPs.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {articles.map((art) => (
                    <div
                      key={art.id}
                      onClick={() => navigate(`/knowledge-hub/articles/${art.id}`)}
                      className="bg-[#13151f] border border-white/5 hover:border-teal-500/40 rounded-2xl p-5 cursor-pointer transition-all group"
                    >
                      <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 font-semibold border border-blue-500/20">
                          {art.categoryName || "General Guide"}
                        </span>
                        <div className="flex items-center gap-1 text-gray-500">
                          <Clock size={12} /> {art.publishedAt ? new Date(art.publishedAt).toLocaleDateString() : "Draft"}
                        </div>
                      </div>

                      <h3 className="text-base font-bold text-white group-hover:text-teal-400 transition-colors">
                        {art.title}
                      </h3>
                      <p className="text-xs text-gray-400 mt-1.5 line-clamp-2">{art.summary}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
