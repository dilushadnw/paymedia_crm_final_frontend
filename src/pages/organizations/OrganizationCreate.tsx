import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, ArrowLeft, Building2, CheckCircle2, Mail, Phone, Plus } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { createOrganization } from "../../services/organizationService";
import type { OrganizationCreateRequest } from "../../services/organizationService";

const emptyForm: OrganizationCreateRequest = {
  organizationName: "",
  tradingName: "",
  registrationNumber: "",
  industrySector: "",
  contactNumber: "",
  emailAddress: "",
  address: "",
  companySize: "",
  healthStatus: "Healthy",
  accountTier: "Enterprise",
  notes: "",
};

const OrganizationCreate: React.FC = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState<OrganizationCreateRequest>(emptyForm);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);

  const updateField = (field: keyof OrganizationCreateRequest, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNameError(null);

    if (!form.organizationName.trim()) {
      setNameError("Organization name is required");
      return;
    }

    if (form.contactNumber && form.contactNumber.length !== 10) {
      setError("Contact number must be exactly 10 digits");
      return;
    }

    setLoading(true);
    try {
      await createOrganization(form);
      setSuccess(true);
      setTimeout(() => navigate("/organizations"), 1200);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to create organization");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout pageTitle="Create Organization">
      <div className="max-w-5xl mx-auto">
        <button
          onClick={() => navigate("/organizations")}
          className="flex items-center gap-2 text-gray-400 hover:text-white transition mb-6 text-sm font-medium"
        >
          <ArrowLeft size={16} />
          Back to Organizations
        </button>

        {success && (
          <div className="bg-blue-500/10 border border-blue-500/20 text-blue-400 p-4 rounded-2xl flex items-center gap-3 mb-6">
            <CheckCircle2 size={20} className="shrink-0" />
            <span className="text-sm font-semibold">Organization created successfully! Redirecting...</span>
          </div>
        )}

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl flex items-center gap-3 mb-6">
            <AlertCircle size={20} className="shrink-0" />
            <span className="text-sm font-semibold">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-[#15171e] border border-white/5 rounded-3xl p-8 shadow-xl">
          <div className="flex items-start justify-between gap-4 mb-8">
            <div>
              <h2 className="text-xl font-bold text-white">Organization Details</h2>
              <p className="text-gray-500 text-sm mt-1">Configure core profile, segmentation, and insights</p>
            </div>
            <Building2 className="text-blue-400 shrink-0" size={24} />
          </div>

          <section className="space-y-5">
            <h3 className="text-xs font-bold uppercase tracking-widest text-blue-400">Section 1: Core Profile</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Field label="Organization Name" error={nameError}>
                <input
                  value={form.organizationName}
                  onChange={(e) => updateField("organizationName", e.target.value)}
                  placeholder="e.g. Acme Corp Ltd"
                  className={inputClass(Boolean(nameError))}
                />
              </Field>
              <Field label="Trading Name">
                <input
                  value={form.tradingName}
                  onChange={(e) => updateField("tradingName", e.target.value)}
                  placeholder="e.g. Acme Global"
                  className={inputClass()}
                />
              </Field>
              <Field label="Registration Number">
                <input
                  value={form.registrationNumber}
                  onChange={(e) => updateField("registrationNumber", e.target.value)}
                  placeholder="CRN-00000000"
                  className={inputClass()}
                />
              </Field>
              <Field label="Industry / Sector">
                <select
                  value={form.industrySector}
                  onChange={(e) => updateField("industrySector", e.target.value)}
                  className={inputClass()}
                >
                  <option value="">Select industry / sector</option>
                  <option value="Banking & Finance">Banking & Finance</option>
                  <option value="Fintech">Fintech</option>
                  <option value="SaaS / AI">SaaS / AI</option>
                  <option value="Transportation">Transportation</option>
                  <option value="Retail">Retail</option>
                  <option value="Telecommunications">Telecommunications</option>
                  <option value="Other">Other</option>
                </select>
              </Field>
              <Field label="Contact Number" icon={<Phone size={17} />}>
                <input
                  value={form.contactNumber}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                    updateField("contactNumber", val);
                  }}
                  placeholder="0715656789"
                  className={inputClass(false, true)}
                />
              </Field>
              <Field label="Email Address" icon={<Mail size={17} />}>
                <input
                  type="email"
                  value={form.emailAddress}
                  onChange={(e) => updateField("emailAddress", e.target.value)}
                  placeholder="contact@company.com"
                  className={inputClass(false, true)}
                />
              </Field>
            </div>

            <Field label="Address">
              <textarea
                value={form.address}
                onChange={(e) => updateField("address", e.target.value)}
                placeholder="Street, City, State, Zip, Country"
                className={`${inputClass()} min-h-24 resize-none`}
              />
            </Field>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Field label="Company Size">
                <select
                  value={form.companySize}
                  onChange={(e) => updateField("companySize", e.target.value)}
                  className={inputClass()}
                >
                  <option value="">Select size range</option>
                  <option value="1-50">1-50</option>
                  <option value="51-250">51-250</option>
                  <option value="251-1000">251-1000</option>
                  <option value="1000+">1000+</option>
                </select>
              </Field>
              <Field label="Health">
                <select
                  value={form.healthStatus}
                  onChange={(e) => updateField("healthStatus", e.target.value)}
                  className={inputClass()}
                >
                  <option value="Healthy">Healthy</option>
                  <option value="Monitor">Monitor</option>
                  <option value="At Risk">At Risk</option>
                </select>
              </Field>
            </div>
          </section>

          <section className="space-y-5 mt-8 pt-8 border-t border-white/5">
            <h3 className="text-xs font-bold uppercase tracking-widest text-blue-400">Section 2: Segmentation</h3>
            <div className="flex flex-wrap gap-3">
              {["Strategic", "Enterprise", "Growth"].map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => updateField("accountTier", tier)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold border transition ${
                    form.accountTier === tier
                      ? "bg-blue-500/15 text-blue-300 border-blue-500/30"
                      : "bg-white/5 text-gray-400 border-white/10 hover:text-white"
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-5 mt-8 pt-8 border-t border-white/5">
            <h3 className="text-xs font-bold uppercase tracking-widest text-blue-400">Section 3: Insights</h3>
            <Field label="Internal Pinned Notes">
              <textarea
                value={form.notes}
                onChange={(e) => updateField("notes", e.target.value)}
                placeholder="Mention key stakeholders, strategic objectives, or useful context..."
                className={`${inputClass()} min-h-28 resize-none`}
              />
            </Field>
          </section>

          <div className="flex flex-col sm:flex-row gap-4 pt-8 mt-8 border-t border-white/5">
            <button
              type="button"
              onClick={() => navigate("/organizations")}
              className="sm:flex-1 bg-white/5 hover:bg-white/10 text-white py-4 rounded-2xl font-semibold transition active:scale-[0.98]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="sm:flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-2xl font-semibold transition active:scale-[0.98] disabled:opacity-50"
            >
              <Plus size={16} />
              {loading ? "Creating Organization..." : "Create Organization"}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

interface FieldProps {
  label: string;
  children: React.ReactNode;
  error?: string | null;
  icon?: React.ReactNode;
}

const Field = ({ label, children, error, icon }: FieldProps) => (
  <div>
    <label className="block text-xs font-semibold uppercase tracking-widest text-gray-500 mb-2">{label}</label>
    <div className="relative">
      {icon && <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">{icon}</span>}
      {children}
    </div>
    {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
  </div>
);

const inputClass = (hasError = false, hasIcon = false) =>
  `w-full ${hasIcon ? "pl-12" : "px-4"} pr-4 py-3 bg-[#1e2028] border rounded-2xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all ${
    hasError ? "border-red-500/50 focus:border-red-500" : "border-white/5"
  }`;

export default OrganizationCreate;
