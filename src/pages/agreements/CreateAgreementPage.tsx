import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, CheckCircle2, CloudUpload, FileText, X } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { createAgreement, type AgreementCreateRequest, type AgreementStatus, type AgreementType } from "../../services/agreementService";
import { getOrganizations, type OrganizationResponse } from "../../services/organizationService";
import { getOpportunities, type OpportunityResponse } from "../../services/opportunityService";
import { getProposalById, type ProposalResponse } from "../../services/proposalService";

const MAX_FILE_SIZE_MB = 25;

const AGREEMENT_TYPES: Array<{ value: AgreementType; label: string }> = [
  { value: "MSA", label: "MSA" },
  { value: "NDA", label: "NDA" },
  { value: "SLA", label: "SLA" },
  { value: "PARTNER", label: "Partner" },
  { value: "OTHER", label: "Other" },
];

const AGREEMENT_STATUSES: Array<{ value: AgreementStatus; label: string }> = [
  { value: "DRAFT", label: "Draft" },
  { value: "UNDER_LEGAL_REVIEW", label: "Under Review" },
  { value: "ACTIVE", label: "Accepted" },
];

const CreateAgreementPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const proposalId = searchParams.get("proposalId") || "";
  const opportunityIdParam = searchParams.get("opportunityId") || "";

  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proposal, setProposal] = useState<ProposalResponse | null>(null);
  const [opportunities, setOpportunities] = useState<OpportunityResponse[]>([]);
  const [organizations, setOrganizations] = useState<OrganizationResponse[]>([]);

  const [form, setForm] = useState({
    agreementTitle: "",
    agreementType: "MSA" as AgreementType,
    status: "DRAFT" as AgreementStatus,
    opportunityId: opportunityIdParam,
    organizationId: "",
    effectiveDate: "",
    expirationDate: "",
    autoRenewal: false,
    amendmentNotes: "",
  });

  useEffect(() => {
    getOpportunities(0, 200)
      .then((res) => setOpportunities(res.content))
      .catch(() => undefined);

    getOrganizations(0, 200)
      .then((res) => setOrganizations(res.content))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!proposalId) return;

    getProposalById(proposalId)
      .then((data) => {
        setProposal(data);
        setForm((current) => ({
          ...current,
          agreementTitle: current.agreementTitle || `${data.proposalName} Agreement`,
          opportunityId: data.opportunityId || current.opportunityId,
        }));
      })
      .catch(() => setError("Failed to load proposal details for conversion."));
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

  const handleDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    setDragging(false);
    const dropped = event.dataTransfer.files[0];
    if (dropped) handleFileSelect(dropped);
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!form.agreementTitle.trim()) {
      setError("Agreement title is required.");
      return;
    }
    if (!form.effectiveDate) {
      setError("Effective date is required.");
      return;
    }
    if (!form.opportunityId && !form.organizationId && !proposalId) {
      setError("Link the agreement to an opportunity, organization, or won proposal.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const payload: AgreementCreateRequest = {
        agreementTitle: form.agreementTitle.trim(),
        agreementType: form.agreementType,
        opportunityId: form.opportunityId || undefined,
        organizationId: form.organizationId || undefined,
        proposalId: proposalId || undefined,
        effectiveDate: form.effectiveDate,
        expirationDate: form.expirationDate || undefined,
        autoRenewal: form.autoRenewal,
        amendmentNotes: form.amendmentNotes.trim() || undefined,
        status: form.status,
      };

      const created = await createAgreement(payload, file || undefined);
      navigate(`/agreements/${created.id}`);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to create agreement.");
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout pageTitle={proposalId ? "Convert Proposal to Agreement" : "New Agreement"}>
      <div className="mx-auto max-w-3xl">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#2dd4bf]">New Agreement</p>
          <h1 className="mt-2 text-2xl font-bold text-white">Execute New Agreement</h1>
          <p className="mt-1 text-sm text-gray-400">Register a legal agreement and attach the signed PDF.</p>
        </div>

        {proposal && (
          <div className="mb-5 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-200">
            Converting won proposal <span className="font-bold">{proposal.proposalCode}</span>
            {proposal.organizationName ? ` for ${proposal.organizationName}` : ""}.
          </div>
        )}

        {error && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="rounded-2xl border border-white/5 bg-[#15171e] p-6 shadow-2xl shadow-black/20">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="md:col-span-1">
              <label className="mb-2 block text-sm font-semibold text-gray-300">Agreement Title</label>
              <input
                type="text"
                value={form.agreementTitle}
                onChange={(event) => setForm({ ...form, agreementTitle: event.target.value })}
                placeholder="e.g. Master Services Agreement 2026"
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white placeholder-gray-600 outline-none transition focus:border-[#0d9488]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">Agreement Type</label>
              <select
                value={form.agreementType}
                onChange={(event) => setForm({ ...form, agreementType: event.target.value as AgreementType })}
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white outline-none transition focus:border-[#0d9488]"
              >
                {AGREEMENT_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-gray-300">Agreement Status</label>
              <select
                value={form.status}
                onChange={(event) => setForm({ ...form, status: event.target.value as AgreementStatus })}
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white outline-none transition focus:border-[#0d9488]"
              >
                {AGREEMENT_STATUSES.map((status) => (
                  <option key={status.value} value={status.value}>{status.label}</option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-gray-300">Link to Opportunity</label>
              <select
                value={form.opportunityId}
                onChange={(event) => {
                  const opportunity = opportunities.find((item) => item.id === event.target.value);
                  setForm({
                    ...form,
                    opportunityId: event.target.value,
                    organizationId: opportunity?.organizationId || form.organizationId,
                  });
                }}
                disabled={!!proposalId || !!opportunityIdParam}
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white outline-none transition focus:border-[#0d9488] disabled:cursor-not-allowed disabled:opacity-70"
              >
                <option value="">Select an opportunity</option>
                {opportunities.map((opportunity) => (
                  <option key={opportunity.id} value={opportunity.id}>
                    {opportunity.opportunityName}
                    {opportunity.organizationName ? ` - ${opportunity.organizationName}` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-gray-300">Or Link Directly to Organisation</label>
              <select
                value={form.organizationId}
                onChange={(event) => setForm({ ...form, organizationId: event.target.value })}
                disabled={!!proposalId}
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white outline-none transition focus:border-[#0d9488] disabled:cursor-not-allowed disabled:opacity-70"
              >
                <option value="">Select an organisation</option>
                {organizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>{organization.organizationName}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">Effective Date</label>
              <input
                type="date"
                value={form.effectiveDate}
                onChange={(event) => setForm({ ...form, effectiveDate: event.target.value })}
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white outline-none transition focus:border-[#0d9488]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">Expiration Date</label>
              <input
                type="date"
                value={form.expirationDate}
                onChange={(event) => setForm({ ...form, expirationDate: event.target.value })}
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white outline-none transition focus:border-[#0d9488]"
              />
            </div>
          </div>

          <label className="mt-5 flex items-center justify-between rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3">
            <span>
              <span className="block text-sm font-semibold text-white">Auto-Renewal</span>
              <span className="text-xs text-gray-500">Enable automatic extension upon expiration</span>
            </span>
            <input
              type="checkbox"
              checked={form.autoRenewal}
              onChange={(event) => setForm({ ...form, autoRenewal: event.target.checked })}
              className="h-5 w-5 accent-[#0d9488]"
            />
          </label>

          <div className="mt-5">
            <label className="mb-2 block text-sm font-semibold text-gray-300">Signed PDF Attachments</label>
            <div
              onClick={() => !file && inputRef.current?.click()}
              onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition ${
                dragging ? "border-[#0d9488] bg-[#0d9488]/10" : "border-white/10 bg-[#0f1117] hover:border-white/20"
              } ${file ? "border-[#0d9488]/50 bg-[#0d9488]/5" : ""}`}
            >
              <input
                ref={inputRef}
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(event) => event.target.files?.[0] && handleFileSelect(event.target.files[0])}
              />
              {file ? (
                <div className="mx-auto flex max-w-md items-center gap-4 text-left">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0d9488]/10 text-[#2dd4bf]">
                    <FileText size={24} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">{file.name}</p>
                    <p className="text-xs text-gray-500">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
                  </div>
                  <button
                    type="button"
                    onClick={(event) => { event.stopPropagation(); setFile(null); }}
                    className="rounded-lg bg-white/5 p-2 text-gray-400 transition hover:text-rose-400"
                    aria-label="Remove selected PDF"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <>
                  <CloudUpload size={34} className="mx-auto mb-3 text-gray-500" />
                  <p className="text-sm font-semibold text-white">Drag and drop files here</p>
                  <p className="mt-1 text-xs text-gray-500">Or click to browse from your device (Max {MAX_FILE_SIZE_MB}MB)</p>
                </>
              )}
            </div>
          </div>

          <div className="mt-5">
            <label className="mb-2 block text-sm font-semibold text-gray-300">Amendment / Change Notes</label>
            <textarea
              value={form.amendmentNotes}
              onChange={(event) => setForm({ ...form, amendmentNotes: event.target.value })}
              rows={4}
              placeholder="Required for all modifications..."
              className="w-full resize-none rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white placeholder-gray-600 outline-none transition focus:border-[#0d9488]"
            />
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="rounded-xl border border-white/10 px-5 py-2.5 text-sm font-semibold text-gray-300 transition hover:bg-white/5 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0d9488] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-teal-900/20 transition hover:bg-[#0f766e] disabled:opacity-50"
            >
              <CheckCircle2 size={16} />
              {submitting ? "Saving..." : "Save & Execute Contract"}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default CreateAgreementPage;
