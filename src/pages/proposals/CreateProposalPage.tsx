import React, { useCallback, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CloudUpload, Upload, FileText, X, AlertCircle } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { createProposal, type ProposalCreateRequest } from "../../services/proposalService";
import { getOpportunities, type OpportunityResponse } from "../../services/opportunityService";

const MAX_FILE_SIZE_MB = 25;

const CreateProposalPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const opportunityIdParam = searchParams.get("opportunityId") || "";
  const reviseId = searchParams.get("revise");
  const isRevision = !!reviseId;

  const [opportunities, setOpportunities] = useState<OpportunityResponse[]>([]);
  const [loadingOpps, setLoadingOpps] = useState(true);

  React.useEffect(() => {
    getOpportunities(0, 200)
      .then((res) => setOpportunities(res.content))
      .catch(() => console.error("Failed to fetch opportunities"))
      .finally(() => setLoadingOpps(false));
  }, []);

  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    opportunityId: opportunityIdParam,
    proposalName: "",
    totalValue: "",
    expiryDate: "",
    amendmentNotes: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) handleFileSelect(dropped);
  }, []);

  const handleFileSelect = (f: File) => {
    if (!f.type.includes("pdf")) {
      setError("Only PDF files are accepted.");
      return;
    }
    if (f.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setError(`File must be smaller than ${MAX_FILE_SIZE_MB}MB.`);
      return;
    }
    setError(null);
    setFile(f);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.opportunityId) {
      setError("Opportunity ID is required.");
      return;
    }
    if (!form.proposalName && !isRevision) {
      // Allow revision without a new name if we're just uploading a new PDF, 
      // but for simplicity, we require it or could fetch existing.
      setError("Proposal Name is required.");
      return;
    }
    if (isRevision && !form.amendmentNotes.trim()) {
      setError("Amendment notes are required for revisions.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const data: ProposalCreateRequest = {
        opportunityId: form.opportunityId,
        proposalName: form.proposalName || "Revised Proposal",
        totalValue: form.totalValue ? Number(form.totalValue) : undefined,
        expiryDate: form.expiryDate ? `${form.expiryDate}T00:00:00` : undefined,
        amendmentNotes: form.amendmentNotes,
      };

      const created = await createProposal(data, file || undefined);
      navigate(`/proposals/${created.id}`);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to create proposal.");
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout pageTitle="Create Proposal">
      <div className="flex flex-col h-full max-w-4xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="border-b border-white/5 pb-4">
          <h1 className="text-xl font-bold text-white tracking-tight">Proposal Builder</h1>
          <p className="text-sm text-gray-400 mt-1">
            {isRevision ? "Submit a revised proposal" : "Upload and create a new proposal"}
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col space-y-8 flex-1">
          
          {/* File Upload Zone */}
          <div>
            <label className="block text-sm font-semibold text-gray-300 mb-3">
              Signed PDF Attachments
            </label>
            <div
              className={`relative border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center transition-colors cursor-pointer text-center
                ${dragging ? "border-[#0d9488] bg-[#0d9488]/10" : "border-white/10 bg-[#15171e] hover:border-white/20"}
                ${file ? "border-[#0d9488]/50 bg-[#0d9488]/5" : ""}
              `}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => !file && inputRef.current?.click()}
            >
              <input
                ref={inputRef}
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
              />
              
              {file ? (
                <div className="flex items-center gap-4 w-full max-w-md mx-auto text-left">
                  <div className="w-12 h-12 rounded-xl bg-[#0d9488]/10 flex items-center justify-center shrink-0">
                    <FileText size={24} className="text-[#0d9488]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-semibold truncate">{file.name}</p>
                    <p className="text-xs text-gray-500">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setFile(null); }}
                    className="p-2 text-gray-400 hover:text-rose-400 transition bg-white/5 rounded-lg"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <>
                  <CloudUpload size={32} className="text-gray-500 mb-3" />
                  <p className="text-white font-semibold mb-1">Drag and drop files here</p>
                  <p className="text-xs text-gray-500">Or click to browse from your device (Max {MAX_FILE_SIZE_MB}MB)</p>
                </>
              )}
            </div>
          </div>

          {/* Form Fields (only shown clearly if NOT revision, or if we want to update them) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {!isRevision && (
              <>
                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2">Proposal Name</label>
                  <input
                    type="text"
                    required
                    value={form.proposalName}
                    onChange={(e) => setForm({ ...form, proposalName: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-[#15171e] border border-white/5 text-white placeholder-gray-600 focus:outline-none focus:border-[#0d9488] transition"
                    placeholder="e.g. Q3 Cloud Expansion"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2">Opportunity</label>
                  <select
                    required
                    value={form.opportunityId}
                    onChange={(e) => setForm({ ...form, opportunityId: e.target.value })}
                    disabled={!!opportunityIdParam}
                    className={`w-full px-4 py-3 rounded-xl bg-[#15171e] border border-white/5 text-white focus:outline-none focus:border-[#0d9488] transition cursor-pointer ${!!opportunityIdParam ? 'opacity-70 cursor-not-allowed' : ''}`}
                  >
                    <option value="" disabled className="text-gray-500">
                      {loadingOpps ? "Loading opportunities..." : "Select an opportunity"}
                    </option>
                    {opportunities.map((opp) => (
                      <option key={opp.id} value={opp.id} className="bg-[#1e2028]">
                        {opp.opportunityName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2">Total Value (LKR)</label>
                  <input
                    type="number"
                    value={form.totalValue}
                    onChange={(e) => setForm({ ...form, totalValue: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-[#15171e] border border-white/5 text-white placeholder-gray-600 focus:outline-none focus:border-[#0d9488] transition"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2">Expiry Date</label>
                  <input
                    type="date"
                    value={form.expiryDate}
                    onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-[#15171e] border border-white/5 text-white focus:outline-none focus:border-[#0d9488] transition"
                  />
                </div>
              </>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-300 mb-2">
              Amendment / Change Notes {isRevision && <span className="text-amber-400">*</span>}
            </label>
            <textarea
              required={isRevision}
              value={form.amendmentNotes}
              onChange={(e) => setForm({ ...form, amendmentNotes: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-[#15171e] border border-white/5 text-white placeholder-gray-600 focus:outline-none focus:border-[#0d9488] transition resize-none"
              rows={4}
              placeholder="Required for all modifications..."
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-6 mt-auto">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="px-6 py-2.5 rounded-xl border border-white/10 text-gray-400 hover:text-white hover:bg-white/5 text-sm font-semibold transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] text-white text-sm font-bold shadow-lg shadow-teal-900/20 transition disabled:opacity-50"
            >
              <Upload size={16} />
              {submitting ? "Uploading..." : "Create Proposal"}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default CreateProposalPage;
