import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";
import KnowledgeAiSummary from "../../components/KnowledgeAiSummary";
import { knowledgeHubService } from "../../services/knowledgeHubService";
import type {
  DocumentTemplate,
  TemplateCategory,
  TokenDefinition,
  ValidateTokensResponse,
  DocumentType,
} from "../../types/knowledgeHub";
import {
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  List,
  Heading1,
  Save,
  Send,
  Eye,
  Search,
  ChevronDown,
  ChevronRight,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  FileCode,
  ArrowLeft,
  Building2,
  DollarSign,
  Calendar,
  Layers,
} from "lucide-react";

export default function TemplateEditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = !id || id === "new";

  const [name, setName] = useState("Untitled Agreement Template");
  const [description, setDescription] = useState("");
  const [documentType, setDocumentType] = useState<DocumentType>("MASTER_SERVICE_AGREEMENT");
  const [categoryId, setCategoryId] = useState("");
  const [content, setContent] = useState("");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED" | "ARCHIVED">("DRAFT");
  const [version, setVersion] = useState("v1.0.0");
  const [categories, setCategories] = useState<TemplateCategory[]>([]);
  const [tokens, setTokens] = useState<TokenDefinition[]>([]);
  const [tokenSearch, setTokenSearch] = useState("");
  const [openAccordion, setOpenAccordion] = useState<string>("Client Metadata");
  const [validation, setValidation] = useState<ValidateTokensResponse | null>(null);
  const [saving, setSaving] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  useEffect(() => {
    loadEditorData();
  }, [id]);

  async function loadEditorData() {
    try {
      const [cats, tokList] = await Promise.all([
        knowledgeHubService.getTemplateCategories(),
        knowledgeHubService.getTokens(),
      ]);
      setCategories(cats);
      setTokens(tokList);
      if (cats.length > 0) setCategoryId(cats[0].id);

      if (!isNew && id) {
        const tmpl = await knowledgeHubService.getTemplateById(id);
        setName(tmpl.name);
        setDescription(tmpl.description || "");
        setDocumentType(tmpl.documentType);
        if (tmpl.categoryId) setCategoryId(tmpl.categoryId);
        setContent(tmpl.content || "");
        setStatus(tmpl.status);
        setVersion(tmpl.currentVersion);
      } else {
        // Default template layout matching screenshot 2
        setContent(`
<h2 style="text-align: center;"><strong>MASTER SERVICES AGREEMENT</strong></h2>
<p>This Master Services Agreement ("Agreement") is entered into as of <strong>{{AGREEMENT_DATE}}</strong>, by and between <strong>PayMedia Solutions Inc.</strong>, and <strong>{{CLIENT_NAME}}</strong> (hereinafter referred to as the "Client"), with its principal place of business at <strong>{{CLIENT_ADDRESS}}</strong>.</p>
<h3>1. Scope of Work</h3>
<p>PayMedia shall provide professional services as detailed in the Statement of Work attached hereto. The initial project phase is estimated to have a total budget of <strong>{{PROJECT_BUDGET}}</strong>. Any modifications to the scope must be documented in a Change Order signed by both parties.</p>
<h3>2. Deliverables & Deadlines</h3>
<p>The parties agree that all deliverables specified in Exhibit A must be completed and delivered no later than <strong>{{PROJECT_END_DATE}}</strong>. Failure to meet this timeline may result in a <strong>{{LATE_FEE}}</strong> reduction in total fees as outlined in the Service Level Agreement.</p>
<div style="padding: 12px; border: 1px dashed #3b82f6; border-radius: 8px; background: rgba(59, 130, 246, 0.05); margin: 16px 0;">
  <p style="color: #3b82f6; font-size: 13px;">[ Drag or click dynamic tokens from the right panel to customize clauses ]</p>
</div>
<p style="margin-top: 40px;"><strong>PayMedia Authorized:</strong> ______________________ &nbsp;&nbsp;&nbsp;&nbsp; <strong>Client Authorized:</strong> ______________________</p>
        `.trim());
      }
    } catch (err) {
      console.error("Error loading editor data:", err);
    }
  }

  // Validate tokens whenever content changes
  useEffect(() => {
    if (content) {
      knowledgeHubService.validateTokens(content).then(setValidation);
    }
  }, [content]);

  function insertToken(tokenKey: string) {
    setContent((prev) => prev + ` ${tokenKey} `);
  }

  async function handleSaveDraft() {
    setSaving(true);
    try {
      const payload = {
        name,
        description,
        documentType,
        categoryId: categoryId || undefined,
        content,
        status: "DRAFT" as const,
      };
      if (isNew) {
        const created = await knowledgeHubService.createTemplate(payload);
        navigate(`/knowledge-hub/templates/${created.id}/edit`, { replace: true });
      } else if (id) {
        await knowledgeHubService.updateTemplate(id, payload);
      }
    } catch (err) {
      console.error("Error saving draft:", err);
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish() {
    setSaving(true);
    try {
      const payload = {
        name,
        description,
        documentType,
        categoryId: categoryId || undefined,
        content,
        status: "PUBLISHED" as const,
      };
      let targetId = id;
      if (isNew) {
        const created = await knowledgeHubService.createTemplate(payload);
        targetId = created.id;
      } else if (id) {
        await knowledgeHubService.updateTemplate(id, payload);
      }

      if (targetId) {
        const published = await knowledgeHubService.publishTemplate(targetId);
        setStatus(published.status);
        setVersion(published.currentVersion);
      }
    } catch (err) {
      console.error("Error publishing template:", err);
    } finally {
      setSaving(false);
    }
  }

  // Group tokens by category
  const tokenCategories = Array.from(new Set(tokens.map((t) => t.category)));
  const filteredTokens = tokens.filter(
    (t) =>
      t.displayName.toLowerCase().includes(tokenSearch.toLowerCase()) ||
      t.key.toLowerCase().includes(tokenSearch.toLowerCase())
  );

  return (
    <div className="flex h-screen bg-[#0d0f16] text-white overflow-hidden">
      <Sidebar />

      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar />

        {/* ── Editor Sub-Header (Matching Screenshot 2) ── */}
        <div className="bg-[#13151f] border-b border-white/10 px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/knowledge-hub/templates")}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
            >
              <ArrowLeft size={16} />
            </button>

            <div>
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="bg-transparent text-lg font-bold text-white border-b border-transparent hover:border-white/20 focus:border-blue-500 focus:outline-none px-1 py-0.5"
                />
                <span className="flex items-center gap-1.5 text-xs text-amber-400 font-medium">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span> Unsaved Changes
                </span>
              </div>
              <p className="text-xs text-gray-500">Version {version} • {status}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsPreviewMode(!isPreviewMode)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-gray-200 transition-all"
            >
              <Eye size={14} /> {isPreviewMode ? "Edit Mode" : "Preview"}
            </button>

            <button
              onClick={handleSaveDraft}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-all disabled:opacity-50"
            >
              <Save size={14} /> Save Draft
            </button>

            <button
              onClick={handlePublish}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-500 to-blue-500 hover:from-blue-600 hover:to-blue-600 text-xs font-semibold text-white shadow-lg shadow-blue-500/20 transition-all disabled:opacity-50"
            >
              <Send size={14} /> Publish Template
            </button>
          </div>
        </div>

        {/* ── Main Workspace ── */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left / Center Document Editor */}
          <div className="flex-1 flex flex-col overflow-hidden bg-[#0d0f16] p-6">
            {/* Formatting Toolbar */}
            <div className="bg-[#13151f] border border-white/10 rounded-t-2xl px-4 py-2.5 flex items-center gap-2 flex-wrap text-gray-300 text-xs border-b-0">
              <button onClick={() => insertToken("<strong>Text</strong>")} className="p-1.5 rounded hover:bg-white/10">
                <Bold size={14} />
              </button>
              <button onClick={() => insertToken("<em>Text</em>")} className="p-1.5 rounded hover:bg-white/10">
                <Italic size={14} />
              </button>
              <button onClick={() => insertToken("<u>Text</u>")} className="p-1.5 rounded hover:bg-white/10">
                <Underline size={14} />
              </button>
              <span className="w-px h-4 bg-white/10 mx-1"></span>
              <button onClick={() => insertToken("<h2>Clause Heading</h2>")} className="p-1.5 rounded hover:bg-white/10">
                <Heading1 size={14} />
              </button>
              <button onClick={() => insertToken("<ul><li>Item 1</li></ul>")} className="p-1.5 rounded hover:bg-white/10">
                <List size={14} />
              </button>
              <span className="w-px h-4 bg-white/10 mx-1"></span>
              <button onClick={() => insertToken('<div style="text-align:left">...</div>')} className="p-1.5 rounded hover:bg-white/10">
                <AlignLeft size={14} />
              </button>
              <button onClick={() => insertToken('<div style="text-align:center">...</div>')} className="p-1.5 rounded hover:bg-white/10">
                <AlignCenter size={14} />
              </button>
              <button onClick={() => insertToken('<div style="text-align:right">...</div>')} className="p-1.5 rounded hover:bg-white/10">
                <AlignRight size={14} />
              </button>

              <div className="ml-auto flex items-center gap-3 text-[11px] text-gray-400">
                <select
                  value={documentType}
                  onChange={(e) => setDocumentType(e.target.value as DocumentType)}
                  className="bg-[#1a1d27] border border-white/10 rounded-lg px-2.5 py-1 text-gray-200 text-xs"
                >
                  <option value="MASTER_SERVICE_AGREEMENT">Master Service Agreement</option>
                  <option value="NDA">Non-Disclosure Agreement (NDA)</option>
                  <option value="PROPOSAL">Sales Proposal</option>
                  <option value="STATEMENT_OF_WORK">Statement of Work (SOW)</option>
                  <option value="CONTRACT">Contract</option>
                  <option value="CUSTOM">Custom Document</option>
                </select>
              </div>
            </div>

            {/* Editor Textarea or Live Preview */}
            <div className="flex-1 bg-[#13151f] border border-white/10 rounded-b-2xl p-6 overflow-y-auto">
              {isPreviewMode ? (
                <div
                  className="prose prose-invert max-w-none text-gray-200 text-sm leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: content }}
                />
              ) : (
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Enter HTML template content with CRM dynamic tokens..."
                  className="w-full h-full bg-transparent text-gray-200 text-sm font-mono focus:outline-none resize-none leading-relaxed"
                />
              )}
            </div>

            {!isNew && id && <div className="mt-4">
              <p className="mb-2 text-xs text-gray-400">AI Summary uses the saved template. Save your edits before generating.</p>
              <KnowledgeAiSummary key={id} source={{ kind: "templates", id }} revision={saving ? "saving" : "saved"} />
            </div>}

            {/* Validation Banner */}
            {validation && (
              <div className="mt-3 p-3 rounded-xl bg-[#13151f] border border-white/10 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  {validation.valid ? (
                    <CheckCircle2 size={16} className="text-blue-400" />
                  ) : (
                    <AlertCircle size={16} className="text-rose-400" />
                  )}
                  <span className={validation.valid ? "text-blue-400 font-medium" : "text-rose-400 font-medium"}>
                    {validation.valid
                      ? `Token Validation Passed (${validation.validTokensFound.length} valid tokens detected)`
                      : `Unknown CRM tokens detected: ${validation.unknownTokensFound.join(", ")}`}
                  </span>
                </div>

                <button
                  onClick={() => navigate(`/knowledge-hub/generate?templateId=${id}`)}
                  className="text-blue-400 hover:underline flex items-center gap-1 font-semibold"
                >
                  Test Auto-Population <Sparkles size={12} />
                </button>
              </div>
            )}
          </div>

          {/* Right-Side CRM Dynamic Tokens Panel (Matching Screenshot 2) */}
          <div className="w-80 bg-[#13151f] border-l border-white/10 p-5 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles size={14} className="text-blue-400" /> CRM Dynamic Tokens
              </h3>
              <span className="text-[10px] text-blue-400 font-semibold px-2 py-0.5 bg-blue-500/10 rounded-full border border-blue-500/20">
                AUTO-SYNC
              </span>
            </div>

            <p className="text-xs text-gray-400 mb-4">
              Click any token variable to insert it into your document editor.
            </p>

            {/* Search Variables */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={14} />
              <input
                type="text"
                value={tokenSearch}
                onChange={(e) => setTokenSearch(e.target.value)}
                placeholder="Search variables..."
                className="w-full bg-[#161922] border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-blue-500/50"
              />
            </div>

            {/* Accordion List */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {tokenCategories.map((catName) => {
                const groupTokens = filteredTokens.filter((t) => t.category === catName);
                if (groupTokens.length === 0) return null;
                const isOpen = openAccordion === catName || tokenSearch.length > 0;

                return (
                  <div key={catName} className="border border-white/5 rounded-xl overflow-hidden bg-[#161922]">
                    <button
                      onClick={() => setOpenAccordion(isOpen ? "" : catName)}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-gray-200 hover:bg-white/5 transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        {catName === "Client Metadata" && <Building2 size={13} className="text-blue-400" />}
                        {catName === "Financial Variables" && <DollarSign size={13} className="text-blue-400" />}
                        {catName === "Project Timelines" && <Calendar size={13} className="text-blue-400" />}
                        {catName}
                      </span>
                      <ChevronDown size={14} className={`transition-transform ${isOpen ? "rotate-180" : ""}`} />
                    </button>

                    {isOpen && (
                      <div className="p-2 space-y-1.5 border-t border-white/5 bg-[#12141c]">
                        {groupTokens.map((tok) => (
                          <div
                            key={tok.key}
                            onClick={() => insertToken(tok.key)}
                            className="p-2 rounded-lg bg-white/5 hover:bg-blue-500/10 border border-white/5 hover:border-blue-500/30 cursor-pointer flex items-center justify-between transition-all group"
                          >
                            <div>
                              <p className="text-xs font-semibold text-gray-200 group-hover:text-blue-400 transition-colors">
                                {tok.displayName}
                              </p>
                              <p className="text-[10px] font-mono text-gray-500 mt-0.5">{tok.key}</p>
                            </div>
                            <span className="text-[10px] text-gray-500 group-hover:text-blue-400 font-medium">Insert</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Footer sync indicator */}
            <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[11px] text-gray-500">
              <span>Last auto-saved 2 mins ago</span>
              <span className="text-blue-400 flex items-center gap-1 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-ping"></span> Live Sync
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
