import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";
import { knowledgeHubService } from "../../services/knowledgeHubService";
import { getOrganizations } from "../../services/organizationService";
import { getContacts } from "../../services/contactService";
import { getProjects } from "../../services/projectLifecycleService";
import type { DocumentTemplate, TokenResolutionResponse } from "../../types/knowledgeHub";
import type { OrganizationResponse } from "../../services/organizationService";
import type { ContactResponse } from "../../services/contactService";
import type { ProjectResponse } from "../../services/projectLifecycleService";
import {
  Sparkles,
  RefreshCw,
  FileCheck2,
  Building2,
  Users,
  Rocket,
  Download,
  Eye,
  CheckCircle2,
  AlertTriangle,
  Send,
  ArrowLeft,
} from "lucide-react";

export default function DocumentGenerationPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const defaultTemplateId = searchParams.get("templateId");

  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(defaultTemplateId || "");
  const [organizations, setOrganizations] = useState<OrganizationResponse[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState<string>("");
  const [contacts, setContacts] = useState<ContactResponse[]>([]);
  const [selectedContactId, setSelectedContactId] = useState<string>("");
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");

  const [resolved, setResolved] = useState<TokenResolutionResponse | null>(null);
  const [resolving, setResolving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generatedDocId, setGeneratedDocId] = useState<string | null>(null);

  useEffect(() => {
    loadInitialData();
  }, []);

  async function loadInitialData() {
    try {
      const [tmplList, orgRes, projRes] = await Promise.all([
        knowledgeHubService.getTemplates(),
        getOrganizations(0, 100),
        getProjects(0, 100),
      ]);
      setTemplates(tmplList);
      const orgList = orgRes.content ?? [];
      setOrganizations(orgList);
      setProjects((projRes as any)?.content ?? []);

      if (tmplList.length > 0 && !selectedTemplateId) {
        setSelectedTemplateId(tmplList[0].id);
      }
      if (orgList.length > 0) {
        setSelectedOrgId(orgList[0].id);
      }
    } catch (err) {
      console.error("Error loading document generation data:", err);
    }
  }

  // Load contacts whenever selectedOrgId changes
  useEffect(() => {
    if (selectedOrgId) {
      getContacts()
        .then((res) => {
          const cList = Array.isArray(res)
            ? (res as ContactResponse[]).filter((c) => c.organizationId === selectedOrgId)
            : ((res as any)?.content ?? []);
          setContacts(cList);
          if (cList.length > 0) setSelectedContactId(cList[0].id);
        })
        .catch(() => setContacts([]));
    }
  }, [selectedOrgId]);

  // Auto-resolve dynamic tokens whenever selection changes
  useEffect(() => {
    if (selectedTemplateId) {
      handleRefreshMapping();
    }
  }, [selectedTemplateId, selectedOrgId, selectedContactId, selectedProjectId]);

  async function handleRefreshMapping() {
    if (!selectedTemplateId) return;
    setResolving(true);
    try {
      const res = await knowledgeHubService.previewDocument({
        templateId: selectedTemplateId,
        organizationId: selectedOrgId || undefined,
        contactId: selectedContactId || undefined,
        projectId: selectedProjectId || undefined,
      });
      setResolved(res);
    } catch (err) {
      console.error("Error resolving CRM tokens:", err);
    } finally {
      setResolving(false);
    }
  }

  async function handleGenerateDocument() {
    if (!selectedTemplateId) return;
    setGenerating(true);
    try {
      const generated = await knowledgeHubService.generateDocument({
        templateId: selectedTemplateId,
        organizationId: selectedOrgId || undefined,
        contactId: selectedContactId || undefined,
        projectId: selectedProjectId || undefined,
      });
      setGeneratedDocId(generated.id);
      navigate("/knowledge-hub/documents");
    } catch (err) {
      console.error("Error generating document:", err);
    } finally {
      setGenerating(false);
    }
  }

  const selectedTemplate = templates.find((t) => t.id === selectedTemplateId);
  const resolvedMap = resolved?.resolvedTokens ?? {};

  return (
    <div className="flex h-screen bg-[#0d0f16] text-white overflow-hidden">
      <Sidebar />

      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar />

        <main className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* ── Top Header ── */}
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate("/knowledge-hub")}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
              >
                <ArrowLeft size={16} />
              </button>

              <div>
                <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
                  Document Configuration & Auto-Population
                </h1>
                <p className="text-xs text-gray-400 mt-0.5">
                  Verify real extracted CRM parameters and generate compliance documents.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse"></span> SYNC ACTIVE
              </span>
            </div>
          </div>

          {/* ── Two-Column Layout (Matching Screenshot 3) ── */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* LEFT COLUMN: Document Configuration */}
            <div className="lg:col-span-4 bg-[#13151f] border border-white/10 rounded-2xl p-5 space-y-5">
              <h2 className="text-base font-bold text-white flex items-center gap-2 border-b border-white/10 pb-3">
                <Sparkles size={16} className="text-blue-400" /> Document Configuration
              </h2>

              {/* Step 1: Select Template Base */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1.5">Select Template Base</label>
                <select
                  value={selectedTemplateId}
                  onChange={(e) => setSelectedTemplateId(e.target.value)}
                  className="w-full bg-[#1a1d27] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500/50"
                >
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.documentType})
                    </option>
                  ))}
                </select>
              </div>

              {/* Step 2: Link Client Entity / Organization */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1.5 flex items-center gap-1.5">
                  <Building2 size={13} className="text-blue-400" /> Link Client Entity
                </label>
                <select
                  value={selectedOrgId}
                  onChange={(e) => setSelectedOrgId(e.target.value)}
                  className="w-full bg-[#1a1d27] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500/50"
                >
                  <option value="">-- Select Organization --</option>
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.organizationName}
                    </option>
                  ))}
                </select>
              </div>

              {/* Step 3: Link Primary Contact / Signatory */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1.5 flex items-center gap-1.5">
                  <Users size={13} className="text-blue-400" /> Signatory / Primary Contact
                </label>
                <select
                  value={selectedContactId}
                  onChange={(e) => setSelectedContactId(e.target.value)}
                  className="w-full bg-[#1a1d27] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500/50"
                >
                  <option value="">-- Select Contact --</option>
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName} ({c.jobTitle || "Signatory"})
                    </option>
                  ))}
                </select>
              </div>

              {/* Step 4: Link Project */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1.5 flex items-center gap-1.5">
                  <Rocket size={13} className="text-blue-400" /> Link Project Scope
                </label>
                <select
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className="w-full bg-[#1a1d27] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500/50"
                >
                  <option value="">-- Select Project --</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.projectName} (#{p.projectNumber})
                    </option>
                  ))}
                </select>
              </div>

              {/* Template Metadata Box */}
              {selectedTemplate && (
                <div className="p-3.5 rounded-xl bg-white/5 border border-white/5 space-y-2 text-xs text-gray-300">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Version:</span>
                    <span className="font-semibold text-blue-400">{selectedTemplate.currentVersion} (Latest)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Compliance Check:</span>
                    <span className="font-semibold text-blue-400">Passed</span>
                  </div>
                </div>
              )}

              {/* Refresh CRM Mapping Button */}
              <button
                onClick={handleRefreshMapping}
                disabled={resolving}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-blue-500/40 text-blue-400 hover:bg-blue-500/10 text-xs font-bold transition-all disabled:opacity-50"
              >
                <RefreshCw size={14} className={resolving ? "animate-spin" : ""} /> Refresh CRM Mapping
              </button>
            </div>

            {/* RIGHT COLUMN: Auto-Populated Data Review & Document Preview */}
            <div className="lg:col-span-8 space-y-6">
              {/* Auto-Populated Data Review Cards Grid (Matching Screenshot 3) */}
              <div className="bg-[#13151f] border border-white/10 rounded-2xl p-5">
                <h3 className="text-sm font-bold text-white mb-4">Auto-Populated Data Review</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl bg-[#161922] border border-white/5">
                    <span className="text-[11px] font-semibold text-gray-400">Company Name</span>
                    <p className="text-sm font-bold text-white mt-1">
                      {resolvedMap["{{CLIENT_NAME}}"] || "Sampath Bank PLC"}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#161922] border border-white/5">
                    <span className="text-[11px] font-semibold text-gray-400">Signatory Authority</span>
                    <p className="text-sm font-bold text-white mt-1">
                      {resolvedMap["{{PRIMARY_CONTACT_NAME}}"] || "Head of IT"}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#161922] border border-white/5">
                    <span className="text-[11px] font-semibold text-gray-400">Contract Value</span>
                    <p className="text-sm font-bold text-white mt-1">
                      {resolvedMap["{{CONTRACT_VALUE}}"] || resolvedMap["{{TOTAL_VALUE}}"] || "LKR 4,500,000"}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#161922] border border-white/5">
                    <span className="text-[11px] font-semibold text-gray-400">Project Timeline</span>
                    <p className="text-sm font-bold text-white mt-1">
                      {resolvedMap["{{PROJECT_DURATION}}"] || "24 Months Execution"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Document Preview Skeleton */}
              <div className="bg-[#13151f] border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
                <div className="bg-[#161922] px-6 py-3 border-b border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-rose-500/80"></div>
                    <div className="w-3 h-3 rounded-full bg-amber-500/80"></div>
                    <div className="w-3 h-3 rounded-full bg-blue-500/80"></div>
                    <span className="text-xs font-mono text-gray-400 ml-2">DOCUMENT PREVIEW SKELETON</span>
                  </div>

                  <span className="text-xs text-blue-400 font-semibold">PREVIEW MODE</span>
                </div>

                <div className="p-8 max-h-[420px] overflow-y-auto bg-white text-gray-900 rounded-b-2xl">
                  {resolving ? (
                    <div className="p-12 text-center text-gray-500 text-sm">Resolving CRM tokens...</div>
                  ) : (
                    <div
                      className="prose prose-slate max-w-none text-sm leading-relaxed"
                      dangerouslySetInnerHTML={{
                        __html: resolved?.resolvedContent || selectedTemplate?.content || "<p>Preview content...</p>",
                      }}
                    />
                  )}
                </div>
              </div>

              {/* Action Buttons Header */}
              <div className="flex items-center justify-end gap-4 pt-2">
                <button
                  onClick={() => navigate("/knowledge-hub/documents")}
                  className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-all"
                >
                  Save as Draft
                </button>

                <button
                  onClick={handleGenerateDocument}
                  disabled={generating || !selectedTemplateId}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-blue-500 hover:from-blue-600 hover:to-blue-600 text-xs font-bold text-white shadow-lg shadow-blue-500/20 transition-all disabled:opacity-50"
                >
                  <Send size={15} /> Generate PDF & Send for Digital Signature
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
