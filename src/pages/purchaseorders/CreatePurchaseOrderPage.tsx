import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { AlertCircle, CloudUpload, FileText, X } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  createPurchaseOrder,
  uploadPurchaseOrderFile,
  type PurchaseOrderCreateRequest,
} from "../../services/purchaseOrderService";
import { getOrganizations, type OrganizationResponse } from "../../services/organizationService";
import { getProjects, type ProjectSummaryResponse } from "../../services/projectLifecycleService";
import { getProposalById, type ProposalResponse } from "../../services/proposalService";

const MAX_FILE_SIZE_MB = 25;

const CreatePurchaseOrderPage: React.FC = () => {
  const navigate    = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const proposalId        = searchParams.get("proposalId") || "";
  const searchProjectId = searchParams.get("projectId") || "";
  const stateProjectId = location.state?.projectId || "";
  const initialProjectId = stateProjectId || searchProjectId;
  const organizationIdParam = searchParams.get("organizationId") || "";

  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile]         = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError]       = useState<string | null>(null);

  const [proposal, setProposal]           = useState<ProposalResponse | null>(null);
  const [projects, setProjects]           = useState<ProjectSummaryResponse[]>([]);
  const [organizations, setOrganizations] = useState<OrganizationResponse[]>([]);

  const [form, setForm] = useState({
    title: location.state?.title || searchParams.get("title") || "",
    description: location.state?.description || searchParams.get("description") || "",
    amount: location.state?.amount || searchParams.get("amount") || "",
    currency: location.state?.currency || searchParams.get("currency") || "LKR",
    issueDate: "",
    expiryDate: "",
    receivedDate: "",
    projectId: initialProjectId,
    organizationId: organizationIdParam,
    customerRemarks: "",
    internalRemarks: "",
  });

  useEffect(() => {
    getProjects(0, 200, undefined, undefined, undefined, undefined, true)
      .then((res) => {
        if (res && Array.isArray(res.content)) {
          setProjects(res.content);
          if (initialProjectId) {
            const matchedProj = res.content.find((p: ProjectSummaryResponse) => p.id === initialProjectId);
            if (matchedProj) {
              setForm((current) => ({
                ...current,
                organizationId: matchedProj.organizationId || current.organizationId,
              }));
            }
          }
        }
      })
      .catch(() => undefined);
    getOrganizations(0, 200).then((res) => setOrganizations(res.content)).catch(() => undefined);
  }, [initialProjectId]);

  useEffect(() => {
    if (!proposalId) return;
    getProposalById(proposalId)
      .then((data) => {
        setProposal(data);
        setForm((f) => ({
          ...f,
          title: f.title || `PO for ${data.proposalName}`,
        }));
      })
      .catch(() => setError("Failed to load linked proposal details."));
  }, [proposalId]);

  const handleFileSelect = (selected: File) => {
    if (!selected.type.includes("pdf")) {
      setError("Only PDF files are accepted.");
      return;
    }
    if (selected.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setError(`File must be smaller than ${MAX_FILE_SIZE_MB}MB.`);
      return;
    }
    setError(null);
    setFile(selected);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) handleFileSelect(dropped);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.title.trim()) {
      setError("Title is required.");
      return;
    }
    if (!form.amount || Number(form.amount) <= 0) {
      setError("Amount must be greater than zero.");
      return;
    }
    if (form.issueDate && form.expiryDate && form.expiryDate < form.issueDate) {
      setError("Expiry date cannot be before issue date.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const payload: PurchaseOrderCreateRequest = {
        title:            form.title.trim(),
        description:      form.description.trim() || undefined,
        amount:           Number(form.amount),
        currency:         form.currency,
        issueDate:        form.issueDate || undefined,
        expiryDate:       form.expiryDate || undefined,
        receivedDate:     form.receivedDate || undefined,
        proposalId:       proposalId || undefined,
        projectId:        form.projectId || undefined,
        organizationId:   form.organizationId || undefined,
        customerRemarks:  form.customerRemarks.trim() || undefined,
        internalRemarks:  form.internalRemarks.trim() || undefined,
      };

      const created = await createPurchaseOrder(payload);

      // Upload PDF file if selected
      if (file) {
        await uploadPurchaseOrderFile(created.id, file);
      }

      navigate(`/purchase-orders/${created.id}`);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to create purchase order.");
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout pageTitle="New Purchase Order">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#2dd4bf]">New Purchase Order</p>
          <h1 className="mt-2 text-2xl font-bold text-white">Register Purchase Order</h1>
          <p className="mt-1 text-sm text-gray-400">
            Record the customer's official purchase order and attach the signed PDF.
          </p>
        </div>

        {proposal && (
          <div className="mb-5 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-200">
            Linked to proposal{" "}
            <span className="font-bold">{proposal.proposalCode}</span>
            {proposal.organizationName ? ` · ${proposal.organizationName}` : ""}.
          </div>
        )}

        {error && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        <form
          id="form-create-po"
          onSubmit={handleSubmit}
          className="rounded-2xl border border-white/5 bg-[#15171e] p-6 shadow-2xl shadow-black/20"
        >
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

            {/* Title */}
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-gray-300">
                PO Title <span className="text-rose-400">*</span>
              </label>
              <input
                id="input-po-title"
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Purchase Order for Proposal PR-2026-001"
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white placeholder-gray-600 outline-none transition focus:border-[#0d9488]"
              />
            </div>

            {/* Amount */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">
                Amount <span className="text-rose-400">*</span>
              </label>
              <input
                id="input-po-amount"
                type="number"
                min="0.01"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="0.00"
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white placeholder-gray-600 outline-none transition focus:border-[#0d9488]"
              />
            </div>

            {/* Currency */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">Currency</label>
              <select
                id="select-po-currency"
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white outline-none transition focus:border-[#0d9488]"
              >
                {["USD", "EUR", "GBP", "AUD", "CAD", "SGD", "AED", "LKR"].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Issue Date */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">Issue Date</label>
              <input
                id="input-po-issue-date"
                type="date"
                value={form.issueDate}
                onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white outline-none transition focus:border-[#0d9488]"
              />
            </div>

            {/* Expiry Date */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">Expiry Date</label>
              <input
                id="input-po-expiry-date"
                type="date"
                value={form.expiryDate}
                onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white outline-none transition focus:border-[#0d9488]"
              />
            </div>

            {/* Project */}
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-gray-300">Link to Project</label>
              <select
                id="select-po-project"
                value={form.projectId}
                onChange={(e) => {
                  const project = projects.find((item) => item.id === e.target.value);
                  setForm({
                    ...form,
                    projectId: e.target.value,
                    organizationId: project?.organizationId || form.organizationId,
                  });
                }}
                disabled={!!proposalId || !!initialProjectId}
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white outline-none transition focus:border-[#0d9488] disabled:cursor-not-allowed disabled:opacity-70"
              >
                <option value="">
                  {projects.length === 0 ? "No active projects available" : "Select a project"}
                </option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.projectName}{p.projectNumber ? ` (${p.projectNumber})` : ""}
                  </option>
                ))}
              </select>
            </div>

            {/* Organization */}
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-gray-300">
                Or Link Directly to Organisation
              </label>
              <select
                id="select-po-organization"
                value={form.organizationId}
                onChange={(e) => setForm({ ...form, organizationId: e.target.value })}
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white outline-none transition focus:border-[#0d9488]"
              >
                <option value="">Select an organisation</option>
                {organizations.map((o) => (
                  <option key={o.id} value={o.id}>{o.organizationName}</option>
                ))}
              </select>
            </div>

            {/* Description */}
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-gray-300">Description</label>
              <textarea
                id="textarea-po-description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={3}
                placeholder="Brief description of this purchase order..."
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white placeholder-gray-600 outline-none transition focus:border-[#0d9488] resize-none"
              />
            </div>

            {/* Customer Remarks */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">Customer Remarks</label>
              <textarea
                id="textarea-po-customer-remarks"
                value={form.customerRemarks}
                onChange={(e) => setForm({ ...form, customerRemarks: e.target.value })}
                rows={2}
                placeholder="Notes from the customer..."
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white placeholder-gray-600 outline-none transition focus:border-[#0d9488] resize-none"
              />
            </div>

            {/* Internal Remarks */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">Internal Remarks</label>
              <textarea
                id="textarea-po-internal-remarks"
                value={form.internalRemarks}
                onChange={(e) => setForm({ ...form, internalRemarks: e.target.value })}
                rows={2}
                placeholder="Internal team notes..."
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white placeholder-gray-600 outline-none transition focus:border-[#0d9488] resize-none"
              />
            </div>

            {/* PDF File Upload */}
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-gray-300">
                Attach PO Document (PDF, max {MAX_FILE_SIZE_MB}MB)
              </label>

              {file ? (
                <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3">
                  <FileText size={18} className="shrink-0 text-emerald-400" />
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-semibold text-emerald-300">{file.name}</p>
                    <p className="text-xs text-emerald-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    className="rounded-lg p-1 text-emerald-400 hover:text-white transition"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <div
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => inputRef.current?.click()}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-8 py-10 transition ${
                    dragging
                      ? "border-[#0d9488] bg-[#0d9488]/10"
                      : "border-white/10 hover:border-[#0d9488]/50 hover:bg-white/[0.02]"
                  }`}
                >
                  <CloudUpload size={32} className="mb-3 text-gray-500" />
                  <p className="text-sm font-semibold text-white">Drop your PDF here or click to browse</p>
                  <p className="mt-1 text-xs text-gray-500">Only PDF files · max {MAX_FILE_SIZE_MB}MB</p>
                  <input
                    ref={inputRef}
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileSelect(f); }}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Submit */}
          <div className="mt-8 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate("/purchase-orders")}
              className="rounded-xl border border-white/10 px-5 py-2.5 text-sm font-semibold text-gray-300 transition hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              id="btn-submit-po"
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#0d9488] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f766e] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Creating..." : "Create Purchase Order"}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default CreatePurchaseOrderPage;
