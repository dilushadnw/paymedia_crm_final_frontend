import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";
import KnowledgeAiSummary from "../../components/KnowledgeAiSummary";
import { knowledgeHubService } from "../../services/knowledgeHubService";
import type { KnowledgeArticle, KnowledgeCategory } from "../../types/knowledgeHub";
import {
  BookOpen,
  Search,
  Copy,
  Check,
  Send,
  Plus,
  ArrowLeft,
  ChevronRight,
  Shield,
  Layers,
  FileCode,
  Clock,
  Sparkles,
} from "lucide-react";

export default function KnowledgeArticlePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [categories, setCategories] = useState<KnowledgeCategory[]>([]);
  const [selectedArticle, setSelectedArticle] = useState<KnowledgeArticle | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadArticles();
  }, [id]);

  async function loadArticles() {
    setLoading(true);
    try {
      const [artList, catList] = await Promise.all([
        knowledgeHubService.getArticles(),
        knowledgeHubService.getArticleCategories(),
      ]);
      setArticles(artList);
      setCategories(catList);

      if (id) {
        const found = artList.find((a) => a.id === id);
        if (found) setSelectedArticle(found);
      } else if (artList.length > 0) {
        setSelectedArticle(artList[0]);
      }
    } catch (err) {
      console.error("Error loading articles:", err);
    } finally {
      setLoading(false);
    }
  }

  function handleCopyCode(code: string) {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const sampleCodeSnippet = `
# Initializing Auth Header for PayMedia Gateway
def authenticate_request(api_key, secret):
    timestamp = get_current_ms()
    signature = generate_hmac(secret, timestamp)

    return {
        'X-PM-KEY': api_key,
        'X-PM-SIG': signature,
        'X-PM-TS': timestamp
    }
  `.trim();

  return (
    <div className="flex h-screen bg-[#0d0f16] text-white overflow-hidden">
      <Sidebar />

      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar />

        {/* ── Sub Header matching Screenshot 4 ── */}
        <div className="bg-[#13151f] border-b border-white/10 px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/knowledge-hub")} className="text-gray-400 hover:text-white">
              <ArrowLeft size={16} />
            </button>

            <div className="flex items-center gap-2 text-xs text-gray-400">
              <span>Internal Docs</span>
              <ChevronRight size={12} />
              <span className="text-blue-400 font-semibold">{selectedArticle?.categoryName || "API Integration Guide"}</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={14} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Knowledge..."
                className="w-full bg-[#1a1d27] border border-white/10 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none"
              />
            </div>

            <button
              onClick={() => navigate("/knowledge-hub/articles/new")}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-blue-500 to-blue-500 hover:from-blue-600 hover:to-blue-600 text-xs font-semibold text-white shadow-lg shadow-blue-500/20"
            >
              <Plus size={14} /> Publish Article
            </button>
          </div>
        </div>

        {/* ── Main Knowledge Base Layout ── */}
        <div className="flex-1 flex overflow-hidden">
          {/* Article List Sidebar */}
          <div className="w-80 bg-[#13151f] border-r border-white/10 p-4 overflow-y-auto space-y-3">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider px-2">Knowledge Base Articles</h3>

            {articles.map((art) => (
              <div
                key={art.id}
                onClick={() => {
                  setSelectedArticle(art);
                  navigate(`/knowledge-hub/articles/${art.id}`, { replace: true });
                }}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                  selectedArticle?.id === art.id
                    ? "bg-blue-500/10 border-blue-500/40 text-white shadow-lg"
                    : "bg-[#161922] border-white/5 text-gray-300 hover:bg-white/5"
                }`}
              >
                <div className="flex items-center justify-between text-[10px] text-gray-500 mb-1">
                  <span className="font-semibold text-blue-400">{art.categoryName || "Guide"}</span>
                  <span>{art.visibility}</span>
                </div>
                <h4 className="text-sm font-bold truncate">{art.title}</h4>
                <p className="text-xs text-gray-400 mt-1 line-clamp-2">{art.summary}</p>
              </div>
            ))}
          </div>

          {/* Article Reader Body (Matching Screenshot 4) */}
          <div className="flex-1 overflow-y-auto p-8 max-w-4xl mx-auto space-y-6">
            {selectedArticle ? (
              <>
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 text-xs font-semibold border border-blue-500/20">
                      Internal Only (Employees)
                    </span>
                    <span className="text-xs text-gray-500">Updated {new Date(selectedArticle.createdAt).toLocaleDateString()}</span>
                  </div>

                  <h1 className="text-3xl font-extrabold tracking-tight text-white">{selectedArticle.title}</h1>
                  <p className="text-base text-gray-300 mt-3 leading-relaxed">
                    {selectedArticle.summary || "Our API uses OAuth 2.0 for secure authorization. To ensure maximum security across all financial transactions, we require header-based tokens with a short expiration TTL. All requests must originate from allow-listed IP addresses as defined in the infrastructure dashboard."}
                  </p>
                </div>

                {/* Dark Code Block Box (Matching Screenshot 4) */}
                <div className="bg-[#0a0c10] border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
                  <div className="bg-[#141720] px-4 py-2.5 border-b border-white/10 flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-blue-400 flex items-center gap-2">
                      <FileCode size={14} /> security_auth.py
                    </span>

                    <button
                      onClick={() => handleCopyCode(sampleCodeSnippet)}
                      className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition-colors"
                    >
                      {copied ? <Check size={14} className="text-blue-400" /> : <Copy size={14} />}
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>

                  <pre className="p-5 text-xs font-mono text-blue-400/90 leading-relaxed overflow-x-auto">
                    <code>{sampleCodeSnippet}</code>
                  </pre>
                </div>

                <div className="p-4 rounded-xl bg-white/5 border border-white/5 text-xs text-gray-300 leading-relaxed">
                  If the signature validation fails, the gateway will return a <code className="text-rose-400">403 Forbidden</code> response. Ensure your system clock is synchronized with UTC time to avoid timestamp drift errors (max tolerance: 5000ms).
                </div>

                <KnowledgeAiSummary key={selectedArticle.id} source={{ kind: "articles", id: selectedArticle.id }} revision={selectedArticle.updatedAt ?? selectedArticle.createdAt} />

                {/* Article Content Render */}
                <div
                  className="prose prose-invert max-w-none text-gray-300 text-sm leading-relaxed border-t border-white/10 pt-6"
                  dangerouslySetInnerHTML={{ __html: selectedArticle.content }}
                />
              </>
            ) : (
              <div className="p-12 text-center text-gray-400">Select an article to read</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
