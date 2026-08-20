import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";
import { knowledgeHubService } from "../../services/knowledgeHubService";
import type { TemplateCategory } from "../../types/knowledgeHub";
import {
  FileText,
  Folder,
  Code,
  Users,
  DollarSign,
  Rocket,
  MessageSquare,
  TrendingUp,
  ArrowUpRight,
} from "lucide-react";

export default function KnowledgeHubDashboardPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<TemplateCategory[]>([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  async function loadDashboardData() {
    try {
      const catRes = await knowledgeHubService.getTemplateCategories();
      setCategories(catRes);
    } catch (err) {
      console.error("Error loading knowledge hub dashboard:", err);
    }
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
          </div>

          {/* ── Document Categories Section ── */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <h2 className="text-lg font-bold text-white">Document Categories</h2>
            </div>

            {/* Category Folders Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {categories.map((cat) => {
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

                    <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-end text-xs text-gray-500">
                      <ArrowUpRight size={14} className="group-hover:text-teal-400 transition-colors" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
