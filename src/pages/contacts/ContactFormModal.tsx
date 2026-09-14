import React, { useState } from "react";
import { Save, X } from "lucide-react";
import type { ContactCreateRequest } from "../../services/contactService";

interface ContactFormModalProps {
  title: string;
  subtitle: string;
  initialContact: ContactCreateRequest;
  saving: boolean;
  onClose: () => void;
  onSubmit: (contact: ContactCreateRequest) => Promise<void>;
}

const roleOptions = ["Technical", "Decision Maker", "Finance", "Legal", "Operations", "Exec. Sponsor", "Other"];

const ContactFormModal: React.FC<ContactFormModalProps> = ({
  title,
  subtitle,
  initialContact,
  saving,
  onClose,
  onSubmit,
}) => {
  const [contactForm, setContactForm] = useState<ContactCreateRequest>(initialContact);
  const [formError, setFormError] = useState<string | null>(null);

  const updateField = (field: keyof ContactCreateRequest, value: string) => {
    setContactForm((current) => ({ ...current, [field]: value }));
  };

  const toggleRole = (role: string) => {
    setContactForm((current) => ({
      ...current,
      roleTags: current.roleTags.includes(role)
        ? current.roleTags.filter((item) => item !== role)
        : [...current.roleTags, role],
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    if (!contactForm.fullName.trim()) {
      setFormError("Full name is required");
      return;
    }

    try {
      await onSubmit({
        ...contactForm,
        fullName: contactForm.fullName.trim(),
        department: contactForm.department?.trim(),
        jobTitle: contactForm.jobTitle?.trim(),
        businessEmail: contactForm.businessEmail?.trim(),
        mobileNumber: contactForm.mobileNumber?.trim(),
      });
    } catch (err: any) {
      setFormError(err?.response?.data?.message || "Failed to save contact");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center overflow-y-auto p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-2xl my-auto bg-[#15171e] border border-white/10 rounded-3xl shadow-2xl flex flex-col">
        <div className="px-6 py-5 border-b border-white/5 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white">{title}</h2>
            <p className="text-gray-500 text-sm mt-1">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-xl flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/5 transition"
            aria-label="Close contact form"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {formError && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-2xl text-sm font-semibold">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Field label="Full Name">
              <input value={contactForm.fullName} onChange={(e) => updateField("fullName", e.target.value)} className={inputClass()} placeholder="Michael Chen" />
            </Field>
            <Field label="Department">
              <input value={contactForm.department || ""} onChange={(e) => updateField("department", e.target.value)} className={inputClass()} placeholder="Engineering" />
            </Field>
            <Field label="Designation / Job Title">
              <input value={contactForm.jobTitle || ""} onChange={(e) => updateField("jobTitle", e.target.value)} className={inputClass()} placeholder="Technical Director" />
            </Field>
            <Field label="Business Email">
              <input type="email" value={contactForm.businessEmail || ""} onChange={(e) => updateField("businessEmail", e.target.value)} className={inputClass()} placeholder="m.chen@company.com" />
            </Field>
            <Field label="Mobile Number">
              <input value={contactForm.mobileNumber || ""} onChange={(e) => updateField("mobileNumber", e.target.value)} className={inputClass()} placeholder="+94 77 123 4567" />
            </Field>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-widest text-gray-500 mb-3">
              Contact Role Tagging
            </label>
            <div className="flex flex-wrap gap-2">
              {roleOptions.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => toggleRole(role)}
                  className={`px-3 py-2 rounded-xl text-sm font-semibold border transition ${
                    contactForm.roleTags.includes(role)
                      ? "bg-blue-500/15 text-blue-300 border-blue-500/30"
                      : "bg-white/5 text-gray-400 border-white/10 hover:text-white"
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="px-6 py-5 bg-white/[0.02] border-t border-white/5 flex flex-col sm:flex-row justify-end gap-3">
          <button type="button" onClick={onClose} className="px-5 py-3 rounded-xl text-gray-300 hover:text-white hover:bg-white/5 transition font-semibold">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition font-semibold disabled:opacity-50">
            <Save size={16} />
            {saving ? "Saving..." : "Save Contact"}
          </button>
        </div>
      </form>
    </div>
  );
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <label className="block text-xs font-semibold uppercase tracking-widest text-gray-500 mb-2">{label}</label>
    {children}
  </div>
);

const inputClass = () =>
  "w-full px-4 py-3 bg-[#1e2028] border border-white/5 rounded-2xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all";

export default ContactFormModal;
