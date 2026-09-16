import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Save, X, Building2, Briefcase, Star, ChevronDown } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  createLead,
  type LeadCreateRequest,
  type LeadScore,
  type LeadSource,
  type LeadStage,
} from "../../services/leadService";
import { getOrganizations, type OrganizationResponse } from "../../services/organizationService";
import { getContactsByOrganization, type ContactResponse } from "../../services/contactService";

// ── Section wrapper ──────────────────────────────────────────────────────────

const Section: React.FC<{
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}> = ({ icon, label, children }) => (
  <div className="bg-[#15171e] border border-white/5 rounded-2xl overflow-hidden">
    <div className="flex items-center gap-2 px-6 py-4 border-b border-white/5 bg-white/[0.01]">
      <span className="text-blue-400">{icon}</span>
      <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{label}</span>
    </div>
    <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
      {children}
    </div>
  </div>
);

// ── Field ────────────────────────────────────────────────────────────────────

const Field: React.FC<{
  label: string;
  required?: boolean;
  children: React.ReactNode;
  fullWidth?: boolean;
  error?: string;
}> = ({ label, required, children, fullWidth, error }) => (
  <div className={fullWidth ? "sm:col-span-2" : ""}>
    <label className="block text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wide">
      {label}
      {required && <span className="text-rose-400 ml-1">*</span>}
    </label>
    {children}
    {error && <p className="mt-1.5 text-xs text-rose-400">{error}</p>}
  </div>
);

const inputCls =
  "w-full px-4 py-3 bg-[#1e2028] border border-white/8 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm text-white placeholder-gray-600";

const selectCls = inputCls + " appearance-none cursor-pointer";

// ── Component ─────────────────────────────────────────────────────────────────

const LeadCreate: React.FC = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState<LeadCreateRequest>({
    fullName: "",
    email: "",
    phoneNumber: "",
    leadStage: "NEW",
    notes: "",
  });
  const [errors, setErrors]       = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError]    = useState<string | null>(null);

  const [organizations, setOrganizations] = useState<OrganizationResponse[]>([]);
  const [orgContacts, setOrgContacts] = useState<ContactResponse[]>([]);

  useEffect(() => {
    getOrganizations(0, 100)
      .then((r) => setOrganizations(r.content))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (form.organizationId) {
      getContactsByOrganization(form.organizationId)
        .then(setOrgContacts)
        .catch(() => setOrgContacts([]));
    } else {
      setOrgContacts([]);
    }
  }, [form.organizationId]);

  // ── Validation ─────────────────────────────────────────────────────────
  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!form.fullName?.trim()) errs.fullName = "Full name is required";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      errs.email = "Enter a valid email address";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // ── Submit ─────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setApiError(null);
    try {
      const payload: LeadCreateRequest = {
        ...form,
        fullName: form.fullName.trim(),
        email:       form.email?.trim()       || undefined,
        phoneNumber: form.phoneNumber?.trim() || undefined,
        notes:       form.notes?.trim()       || undefined,
        estimatedValue: form.estimatedValue
          ? Number(form.estimatedValue)
          : undefined,
      };
      await createLead(payload);
      navigate("/leads");
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setApiError(
        axiosErr.response?.data?.message ?? "Failed to create lead. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const set = <K extends keyof LeadCreateRequest>(
    key: K,
    value: LeadCreateRequest[K]
  ) => setForm((f) => ({ ...f, [key]: value }));

  // ── Score toggle ────────────────────────────────────────────────────────
  const SCORES: LeadScore[] = ["HOT", "WARM", "COLD"];
  const SCORE_ACTIVE: Record<LeadScore, string> = {
    HOT:  "bg-rose-500/20 text-rose-300 border-rose-500/50",
    WARM: "bg-amber-500/20 text-amber-300 border-amber-500/50",
    COLD: "bg-sky-500/20 text-sky-300 border-sky-500/50",
  };

  return (
    <DashboardLayout pageTitle="Create Lead">
      <div className="max-w-3xl mx-auto">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Create New / Edit Lead</h1>
          <p className="text-gray-500 mt-1 text-sm">
            Initialize a new business opportunity in the enterprise pipeline.
          </p>
        </div>

        {apiError && (
          <div className="mb-6 bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-2xl text-sm font-semibold">
            {apiError}
          </div>
        )}

        <form id="lead-create-form" onSubmit={handleSubmit} noValidate className="space-y-5">

          {/* ── COMPANY IDENTITY ─────────────────────────────────────── */}
          <Section icon={<Building2 size={15} />} label="Company Identity">
            <Field label="Organisation Name">
              <div className="relative">
                <select
                  id="lead-org-select"
                  value={form.organizationId ?? ""}
                  onChange={(e) => set("organizationId", e.target.value || undefined)}
                  className={selectCls}
                >
                  <option value="">— Select Organisation —</option>
                  {organizations.map((o) => (
                    <option key={o.id} value={o.id}>{o.organizationName}</option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
              </div>
            </Field>

            <Field label="Full Name / Lead Name" required error={errors.fullName}>
              <input
                id="lead-fullname-input"
                type="text"
                placeholder="e.g. Sarah Jenkins"
                value={form.fullName}
                onChange={(e) => set("fullName", e.target.value)}
                className={inputCls}
              />
            </Field>
          </Section>

          {/* ── CONTACT INFO ─────────────────────────────────────────── */}
          <Section icon={<Star size={15} />} label="Contact Information">
            <Field label="Contact Person Name">
              <div className="relative">
                <select
                  value={form.contactPersonName ?? ""}
                  onChange={(e) => {
                    const selectedName = e.target.value;
                    set("contactPersonName", selectedName);
                    const contact = orgContacts.find(c => c.fullName === selectedName);
                    if (contact) {
                      set("email", contact.businessEmail || "");
                      set("phoneNumber", contact.mobileNumber || "");
                    }
                  }}
                  className={selectCls}
                >
                  <option value="">— Select Contact Person —</option>
                  {orgContacts.map((c) => (
                    <option key={c.id} value={c.fullName}>{c.fullName}</option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
              </div>
            </Field>

            <Field label="Email Address" error={errors.email}>
              <input
                id="lead-email-input"
                type="email"
                placeholder="contact@company.com"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                className={inputCls}
              />
            </Field>

            <Field label="Phone Number">
              <input
                id="lead-phone-input"
                type="tel"
                placeholder="+1 (555) 000-0000"
                value={form.phoneNumber}
                onChange={(e) => set("phoneNumber", e.target.value)}
                className={inputCls}
              />
            </Field>
          </Section>

          {/* ── PROJECT IDENTITY ─────────────────────────────────────── */}
          <Section icon={<Briefcase size={15} />} label="Project Identity">
            <Field label="Lead Stage">
              <div className="relative">
                <select
                  id="lead-stage-select"
                  value={form.leadStage ?? "NEW"}
                  onChange={(e) => set("leadStage", e.target.value as LeadStage)}
                  className={selectCls}
                >
                  <option value="NEW">New</option>
                  <option value="QUALIFIED">Qualified</option>
                  <option value="IN_DISCUSSION">In Discussion</option>
                  <option value="PROPOSAL_SENT">Proposal Sent</option>
                  <option value="DORMANT">Dormant</option>
                </select>
                <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
              </div>
            </Field>

            <Field label="Lead Source">
              <div className="relative">
                <select
                  id="lead-source-select"
                  value={form.source ?? ""}
                  onChange={(e) => set("source", e.target.value as LeadSource || undefined)}
                  className={selectCls}
                >
                  <option value="">— Select Source —</option>
                  <option value="INBOUND">Inbound</option>
                  <option value="REFERRAL">Referral</option>
                  <option value="EVENT">Event</option>
                  <option value="OUTBOUND">Outbound</option>
                  <option value="TENDER">Tender</option>
                  <option value="PARTNERSHIP">Partnership</option>
                </select>
                <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
              </div>
            </Field>
          </Section>

          {/* ── QUALIFICATION & VALUE ─────────────────────────────────── */}
          <div className="bg-[#15171e] border border-white/5 rounded-2xl overflow-hidden">
            <div className="flex items-center gap-2 px-6 py-4 border-b border-white/5 bg-white/[0.01]">
              <span className="text-blue-400"><Star size={15} /></span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Qualification &amp; Value</span>
            </div>
            <div className="p-6 space-y-5">

              {/* Lead Score — toggle buttons */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-3 uppercase tracking-wide">
                  Lead Score
                </label>
                <div className="flex gap-3">
                  {SCORES.map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      id={`lead-score-${sc.toLowerCase()}`}
                      onClick={() => set("score", form.score === sc ? undefined : sc)}
                      className={`flex-1 py-2.5 rounded-xl border text-sm font-semibold transition-all
                        ${form.score === sc
                          ? SCORE_ACTIVE[sc]
                          : "bg-white/5 border-white/10 text-gray-400 hover:border-white/20 hover:text-white"}`}
                    >
                      {sc === "HOT" ? "🔥 Hot" : sc === "WARM" ? "Warm" : "❄️ Cold"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <Field label="Estimated Value (LKR)">
                  <input
                    id="lead-value-input"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={form.estimatedValue ?? ""}
                    onChange={(e) =>
                      set("estimatedValue", e.target.value ? Number(e.target.value) : undefined)
                    }
                    className={inputCls}
                  />
                </Field>
              </div>
            </div>
          </div>

          {/* ── ADDITIONAL CONTEXT ───────────────────────────────────── */}
          <div className="bg-[#15171e] border border-white/5 rounded-2xl overflow-hidden">
            <div className="flex items-center gap-2 px-6 py-4 border-b border-white/5 bg-white/[0.01]">
              <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Additional Context</span>
            </div>
            <div className="p-6">
              <textarea
                id="lead-notes-input"
                rows={4}
                placeholder="Add any relevant notes about this lead..."
                value={form.notes}
                onChange={(e) => set("notes", e.target.value)}
                className={inputCls + " resize-none"}
              />
            </div>
          </div>

          {/* ── Footer actions ────────────────────────────────────────── */}
          <div className="flex justify-end gap-3 pt-2 pb-8">
            <button
              type="button"
              id="lead-cancel-btn"
              onClick={() => navigate("/leads")}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-gray-300 bg-white/5 border border-white/10 hover:bg-white/10 transition"
            >
              <X size={16} />
              Cancel
            </button>
            <button
              type="submit"
              id="lead-save-btn"
              disabled={submitting}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-lg shadow-blue-600/20"
            >
              <Save size={16} />
              {submitting ? "Saving..." : "Save Lead"}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default LeadCreate;
