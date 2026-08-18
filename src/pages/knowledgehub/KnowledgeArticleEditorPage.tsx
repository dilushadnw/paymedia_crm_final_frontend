import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";
import { knowledgeHubService } from "../../services/knowledgeHubService";
import type { KnowledgeCategory, ArticleVisibility, ArticleStatus } from "../../types/knowledgeHub";
import {
  ArrowLeft,
  Save,
  Send,
  BookOpen,
  Bold,
  Italic,
  List,
  Heading,
  Code,
} from "lucide-react";

export default function KnowledgeArticleEditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = !id || id === "new";

  const [title, setTitle] = useState("REST API Authentication & Security Protocols");
  const [summary, setSummary] = useState("OAuth 2.0 authorization requirements and header-based signature protocols.");
  const [content, setContent] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [visibility, setVisibility] = useState<ArticleVisibility>("INTERNAL");
  const [status, setStatus] = useState<ArticleStatus>("PUBLISHED");
  const [tags, setTags] = useState("security, api, oauth");
  const [categories, setCategories] = useState<KnowledgeCategory[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadCategories();
  }, []);

  async function loadCategories() {
    try {
      const catList = await knowledgeHubService.getArticleCategories();
      setCategories(catList);
      if (catList.length > 0) setCategoryId(catList[0].id);

      if (!isNew && id) {
        const art = await knowledgeHubService.getArticleById(id);
        setTitle(art.title);
        setSummary(art.summary || "");
        setContent(art.content || "");
        if (art.categoryId) setCategoryId(art.categoryId);
        setVisibility(art.visibility);
        setStatus(art.status);
        setTags(art.tags || "");
      } else {
        setContent(`
<h2>OAuth 2.0 Integration Architecture</h2>
<p>Our API uses OAuth 2.0 for secure authorization. To ensure maximum security across all financial transactions, we require header-based tokens with a short expiration TTL.</p>
<h3>Header Specification</h3>
<ul>
  <li><strong>X-PM-KEY</strong>: Registered API key ID</li>
  <li><strong>X-PM-SIG</strong>: HMAC-SHA256 signature calculated with client secret</li>
  <li><strong>X-PM-TS</strong>: Millisecond timestamp</li>
</ul>
        `.trim());
      }
    } catch (err) {
      console.error("Error loading categories:", err);
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      const payload = {
        title,
        summary,
        content,
        categoryId: categoryId || undefined,
        visibility,
        status,
        tags,
      };

      if (isNew) {
        const created = await knowledgeHubService.createArticle(payload);
        navigate(`/knowledge-hub/articles/${created.id}`);
      } else if (id) {
        await knowledgeHubService.updateArticle(id, payload);
        navigate(`/knowledge-hub/articles/${id}`);
      }
    } catch (err) {
      console.error("Error saving article:", err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex h-screen bg-[#0d0f16] text-white overflow-hidden">
      <Sidebar />

      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar />

        <div className="bg-[#13151f] border-b border-white/10 px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/knowledge-hub/articles")} className="text-gray-400 hover:text-white">
              <ArrowLeft size={16} />
            </button>
            <h1 className="text-lg font-bold text-white">{isNew ? "Create Knowledge Article" : "Edit Article"}</h1>
          </div>

          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-600 hover:to-emerald-600 text-xs font-bold text-white shadow-lg transition-all disabled:opacity-50"
          >
            <Send size={14} /> Publish Article
          </button>
        </div>

        <main className="flex-1 overflow-y-auto p-6 max-w-4xl mx-auto space-y-5 w-full">
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">Article Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-[#13151f] border border-white/10 rounded-xl px-4 py-2.5 text-base font-bold text-white focus:outline-none focus:border-teal-500/50"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full bg-[#13151f] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Visibility</label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as ArticleVisibility)}
                className="w-full bg-[#13151f] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              >
                <option value="INTERNAL">INTERNAL (Employees)</option>
                <option value="DEPARTMENT">DEPARTMENT</option>
                <option value="PUBLIC">PUBLIC</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Tags</label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="security, api, oauth"
                className="w-full bg-[#13151f] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">Executive Summary</label>
            <input
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full bg-[#13151f] border border-white/10 rounded-xl px-4 py-2 text-xs text-white focus:outline-none"
            />
          </div>

          <div className="bg-[#13151f] border border-white/10 rounded-2xl overflow-hidden">
            <div className="bg-[#161922] px-4 py-2 border-b border-white/10 flex items-center gap-2 text-xs text-gray-400">
              <span className="font-semibold text-teal-400">HTML Editor</span>
            </div>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={16}
              className="w-full p-4 bg-transparent text-sm font-mono text-gray-200 focus:outline-none leading-relaxed"
            />
          </div>
        </main>
      </div>
    </div>
  );
}
