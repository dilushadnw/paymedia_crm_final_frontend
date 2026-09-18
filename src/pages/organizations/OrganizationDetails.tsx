import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  Archive,
  ArrowLeft,
  Building2,
  Edit3,
  Mail,
  Phone,
  Plus,
  Save,
  UserRound,
  X,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  archiveOrganization,
  createOrganizationContact,
  getOrganizationById,
  getOrganizationContacts,
  updateOrganization,
} from "../../services/organizationService";
import type {
  ContactCreateRequest,
  ContactResponse,
  OrganizationCreateRequest,
  OrganizationResponse,
} from "../../services/organizationService";

const emptyContact: ContactCreateRequest = {
  fullName: "",
  department: "",
  jobTitle: "",
  businessEmail: "",
  mobileNumber: "",
  roleTags: [],
};

const roleOptions = ["Technical", "Decision Maker", "Finance", "Legal", "Operations", "Exec. Sponsor", "Other"];

const tierClass: Record<string, string> = {
  Strategic: "bg-blue-500/15 text-blue-300 border-blue-500/30",
  Enterprise: "bg-blue-500/15 text-blue-300 border-blue-500/30",
  Growth: "bg-amber-500/15 text-amber-300 border-amber-500/30",
};

const healthClass: Record<string, string> = {
  Healthy: "bg-blue-500/15 text-blue-300 border-blue-500/30",
  Monitor: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  "At Risk": "bg-rose-500/15 text-rose-300 border-rose-500/30",
};

const OrganizationDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [organization, setOrganization] = useState<OrganizationResponse | null>(null);
  const [contacts, setContacts] = useState<ContactResponse[]>([]);
  const [contactForm, setContactForm] = useState<ContactCreateRequest>(emptyContact);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState<OrganizationCreateRequest | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadDetails = useCallback(async () => {
    if (!id) return;

    setLoading(true);
    setError(null);
    try {
      const organizationData = await getOrganizationById(id);
      setOrganization(organizationData);

      try {
        const contactData = await getOrganizationContacts(id);
        setContacts(contactData);
      } catch (err: any) {
        setContacts([]);
        setError(err?.response?.data?.message || "Organization loaded, but contacts could not be loaded");
      }
    } catch {
      setOrganization(null);
      setContacts([]);
      setError("Failed to load organization details");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const updateContactField = (field: keyof ContactCreateRequest, value: string) => {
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

  const openAddContact = () => {
    setContactForm(emptyContact);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditOrganization = () => {
    if (!organization) return;
    setEditForm({
      organizationName: organization.organizationName,
      tradingName: organization.tradingName || "",
      registrationNumber: organization.registrationNumber || "",
      industrySector: organization.industrySector || "",
      contactNumber: organization.contactNumber || "",
      emailAddress: organization.emailAddress || "",
      address: organization.address || "",
      companySize: organization.companySize || "",
      healthStatus: organization.healthStatus || "",
      accountTier: organization.accountTier || "",
      notes: organization.notes || "",
    });
    setFormError(null);
    setEditOpen(true);
  };

  const updateOrganizationField = (field: keyof OrganizationCreateRequest, value: string) => {
    setEditForm((current) => current ? { ...current, [field]: value } : current);
  };

  const handleOrganizationUpdate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!id || !editForm) return;

    if (!editForm.organizationName.trim()) {
      setFormError("Organization name is required");
      return;
    }

    if (editForm.contactNumber && editForm.contactNumber.length !== 10) {
      setFormError("Contact number must be exactly 10 digits");
      return;
    }

    setActionLoading(true);
    setFormError(null);
    try {
      const updated = await updateOrganization(id, editForm);
      setOrganization(updated);
      setEditOpen(false);
    } catch (err: any) {
      setFormError(err?.response?.data?.message || "Failed to update organization");
    } finally {
      setActionLoading(false);
    }
  };

  const handleArchiveOrganization = async () => {
    if (!id) return;
    if (!window.confirm("Archive this organization? It will be hidden from active lists but can be restored from the Archived tab.")) return;
    setActionLoading(true);
    setError(null);
    try {
      await archiveOrganization(id);
      navigate("/organizations");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to archive organization");
    } finally {
      setActionLoading(false);
    }
  };

  const handleContactSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!id) return;

    setFormError(null);
    if (!contactForm.fullName.trim()) {
      setFormError("Full name is required");
      return;
    }

    if (contactForm.mobileNumber && contactForm.mobileNumber.length !== 10) {
      setFormError("Mobile number must be exactly 10 digits");
      return;
    }

    setSaving(true);
    try {
      const created = await createOrganizationContact(id, {
        ...contactForm,
        fullName: contactForm.fullName.trim(),
      });
      setContacts((current) => [created, ...current]);
      setModalOpen(false);
    } catch (err: any) {
      setFormError(err?.response?.data?.message || "Failed to save contact");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout pageTitle="Organization View">
      <div className="max-w-6xl mx-auto">
        <button
          onClick={() => navigate("/organizations")}
          className="flex items-center gap-2 text-gray-400 hover:text-white transition mb-6 text-sm font-medium"
        >
          <ArrowLeft size={16} />
          Back to Organizations
        </button>

        {error && (
          <div className="mb-5 bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl flex items-center gap-3">
            <AlertCircle size={20} className="shrink-0" />
            <span className="text-sm font-semibold">{error}</span>
          </div>
        )}

        {loading ? (
          <div className="bg-[#15171e] border border-white/5 rounded-3xl p-16 text-center">
            <div className="inline-block h-7 w-7 animate-spin rounded-full border-2 border-solid border-blue-500 border-r-transparent" />
            <p className="mt-3 text-sm text-gray-500">Loading organization...</p>
          </div>
        ) : organization ? (
          <>
            <section className="bg-[#15171e] border border-white/5 rounded-3xl p-6 shadow-xl mb-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="flex items-start gap-4">
                  <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center text-white shrink-0">
                    <Building2 size={28} />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-2xl font-bold text-white">{organization.organizationName}</h1>
                      {organization.accountTier && (
                        <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${tierClass[organization.accountTier] || "bg-white/5 text-gray-400 border-white/10"}`}>
                          {organization.accountTier}
                        </span>
                      )}
                      {organization.healthStatus && (
                        <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${healthClass[organization.healthStatus] || "bg-white/5 text-gray-400 border-white/10"}`}>
                          {organization.healthStatus}
                        </span>
                      )}
                    </div>
                    <p className="text-gray-500 text-sm mt-2">
                      {organization.tradingName || organization.registrationNumber || "Organization profile"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-4 lg:min-w-[520px]">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Info label="Industry" value={organization.industrySector || "-"} />
                    <Info label="Company Size" value={organization.companySize || "-"} />
                    <Info label="Primary Email" value={organization.emailAddress || "-"} />
                  </div>
                  <div className="flex flex-wrap justify-start lg:justify-end gap-2">
                    <button onClick={openEditOrganization} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-white/5 transition font-semibold text-sm">
                      <Edit3 size={15} />
                      Edit
                    </button>
                    <button disabled={actionLoading} onClick={handleArchiveOrganization} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/15 text-amber-300 border border-amber-500/20 transition font-semibold text-sm disabled:opacity-50">
                      <Archive size={15} />
                      Archive
                    </button>
                  </div>
                </div>
              </div>
            </section>

            <section className="bg-[#15171e] border border-white/5 rounded-3xl shadow-xl overflow-hidden">
              <div className="px-6 py-5 border-b border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-white">Contacts Management</h2>
                  <p className="text-gray-500 text-sm mt-1">
                    Key stakeholders connected to {organization.organizationName}
                  </p>
                </div>
                <button
                  onClick={openAddContact}
                  className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl font-semibold text-sm transition active:scale-[0.98]"
                >
                  <Plus size={16} />
                  Add Contact
                </button>
              </div>

              <div className="p-6">
                {contacts.length === 0 ? (
                  <div className="border border-dashed border-white/10 rounded-2xl p-10 text-center">
                    <UserRound size={32} className="mx-auto text-gray-600 mb-3" />
                    <p className="text-white font-semibold">No contacts yet</p>
                    <p className="text-gray-500 text-sm mt-1">Add the first contact for this organization.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {contacts.map((contact) => (
                      <article
                        key={contact.id}
                        tabIndex={0}
                        onClick={() => navigate(`/contacts/${contact.id}`)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            navigate(`/contacts/${contact.id}`);
                          }
                        }}
                        className="bg-[#1e2028] border border-white/5 rounded-2xl p-5 hover:bg-white/[0.04] focus:bg-white/[0.04] focus:outline-none transition cursor-pointer"
                      >
                        <div className="flex items-start gap-3">
                          <div className="h-10 w-10 rounded-xl bg-blue-500/15 text-blue-300 flex items-center justify-center font-bold text-sm shrink-0">
                            {initials(contact.fullName)}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-white font-semibold truncate">{contact.fullName}</h3>
                            <p className="text-gray-500 text-sm truncate">
                              {contact.jobTitle || contact.department || "Contact"}
                            </p>
                          </div>
                        </div>
                        <div className="mt-4 space-y-2 text-sm text-gray-400">
                          {contact.mobileNumber && (
                            <p className="flex items-center gap-2">
                              <Phone size={14} className="text-gray-500" />
                              {contact.mobileNumber}
                            </p>
                          )}
                          {contact.businessEmail && (
                            <p className="flex items-center gap-2 break-all">
                              <Mail size={14} className="text-gray-500 shrink-0" />
                              {contact.businessEmail}
                            </p>
                          )}
                        </div>
                        {contact.roleTags.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-4">
                            {contact.roleTags.map((tag) => (
                              <span key={tag} className="px-2 py-1 rounded-lg bg-white/5 text-gray-300 text-xs font-semibold">
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </>
        ) : null}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center overflow-y-auto p-4">
          <form onSubmit={handleContactSubmit} className="w-full max-w-2xl my-auto bg-[#15171e] border border-white/10 rounded-3xl shadow-2xl flex flex-col">
            <div className="px-6 py-5 border-b border-white/5 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-white">Add Contact</h2>
                <p className="text-gray-500 text-sm mt-1">
                  {organization ? `Update contact details for ${organization.organizationName}` : "Update contact details"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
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
                  <input
                    value={contactForm.fullName}
                    onChange={(e) => updateContactField("fullName", e.target.value)}
                    className={inputClass()}
                    placeholder="Michael Chen"
                  />
                </Field>
                <Field label="Department">
                  <input
                    value={contactForm.department}
                    onChange={(e) => updateContactField("department", e.target.value)}
                    className={inputClass()}
                    placeholder="Engineering"
                  />
                </Field>
                <Field label="Designation / Job Title">
                  <input
                    value={contactForm.jobTitle}
                    onChange={(e) => updateContactField("jobTitle", e.target.value)}
                    className={inputClass()}
                    placeholder="Technical Director"
                  />
                </Field>
                <Field label="Business Email">
                  <input
                    type="email"
                    value={contactForm.businessEmail}
                    onChange={(e) => updateContactField("businessEmail", e.target.value)}
                    className={inputClass()}
                    placeholder="m.chen@company.com"
                  />
                </Field>
                <Field label="Mobile Number">
                  <input
                    value={contactForm.mobileNumber}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '').slice(0, 10);
                      updateContactField("mobileNumber", value);
                    }}
                    className={inputClass()}
                    placeholder="0715656789"
                  />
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
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-5 py-3 rounded-xl text-gray-300 hover:text-white hover:bg-white/5 transition font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition font-semibold disabled:opacity-50"
              >
                <Save size={16} />
                {saving ? "Saving..." : "Save Contact"}
              </button>
            </div>
          </form>
        </div>
      )}

      {editOpen && editForm && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center overflow-y-auto p-4">
          <form onSubmit={handleOrganizationUpdate} className="w-full max-w-3xl my-auto bg-[#15171e] border border-white/10 rounded-3xl shadow-2xl flex flex-col">
            <div className="px-6 py-5 border-b border-white/5 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-white">Edit Organization</h2>
                <p className="text-gray-500 text-sm mt-1">Update core account details and segmentation.</p>
              </div>
              <button type="button" onClick={() => setEditOpen(false)} className="h-9 w-9 rounded-xl flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/5 transition" aria-label="Close organization form">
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
                <Field label="Organization Name">
                  <input value={editForm.organizationName} onChange={(e) => updateOrganizationField("organizationName", e.target.value)} className={inputClass()} />
                </Field>
                <Field label="Trading Name">
                  <input value={editForm.tradingName} onChange={(e) => updateOrganizationField("tradingName", e.target.value)} className={inputClass()} />
                </Field>
                <Field label="Registration Number">
                  <input value={editForm.registrationNumber} onChange={(e) => updateOrganizationField("registrationNumber", e.target.value)} className={inputClass()} />
                </Field>
                <Field label="Industry / Sector">
                  <select value={editForm.industrySector} onChange={(e) => updateOrganizationField("industrySector", e.target.value)} className={inputClass()}>
                    <option value="">Select industry / sector</option>
                    <option value="Banking &amp; Finance">Banking &amp; Finance</option>
                    <option value="Fintech">Fintech</option>
                    <option value="SaaS / AI">SaaS / AI</option>
                    <option value="Transportation">Transportation</option>
                    <option value="Retail">Retail</option>
                    <option value="Telecommunications">Telecommunications</option>
                    <option value="Other">Other</option>
                  </select>
                </Field>
                <Field label="Contact Number">
                  <input
                    value={editForm.contactNumber}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                      updateOrganizationField("contactNumber", val);
                    }}
                    placeholder="0715656789"
                    className={inputClass()}
                  />
                </Field>
                <Field label="Email Address">
                  <input type="email" value={editForm.emailAddress} onChange={(e) => updateOrganizationField("emailAddress", e.target.value)} className={inputClass()} />
                </Field>
                <Field label="Company Size">
                  <select value={editForm.companySize} onChange={(e) => updateOrganizationField("companySize", e.target.value)} className={inputClass()}>
                    <option value="">Select size range</option>
                    <option value="1-50">1-50</option>
                    <option value="51-250">51-250</option>
                    <option value="251-1000">251-1000</option>
                    <option value="1000+">1000+</option>
                  </select>
                </Field>
                <Field label="Health Status">
                  <select value={editForm.healthStatus} onChange={(e) => updateOrganizationField("healthStatus", e.target.value)} className={inputClass()}>
                    <option value="">Not set</option>
                    <option value="Healthy">Healthy</option>
                    <option value="Monitor">Monitor</option>
                    <option value="At Risk">At Risk</option>
                  </select>
                </Field>
              </div>

              <Field label="Account Tier">
                <select value={editForm.accountTier} onChange={(e) => updateOrganizationField("accountTier", e.target.value)} className={inputClass()}>
                  <option value="">Unassigned</option>
                  <option value="Strategic">Strategic</option>
                  <option value="Enterprise">Enterprise</option>
                  <option value="Growth">Growth</option>
                </select>
              </Field>

              <Field label="Address">
                <textarea value={editForm.address} onChange={(e) => updateOrganizationField("address", e.target.value)} className={`${inputClass()} min-h-20 resize-none`} />
              </Field>

              <Field label="Notes">
                <textarea value={editForm.notes} onChange={(e) => updateOrganizationField("notes", e.target.value)} className={`${inputClass()} min-h-24 resize-none`} />
              </Field>
            </div>

            <div className="px-6 py-5 bg-white/[0.02] border-t border-white/5 flex flex-col sm:flex-row justify-end gap-3">
              <button type="button" onClick={() => setEditOpen(false)} className="px-5 py-3 rounded-xl text-gray-300 hover:text-white hover:bg-white/5 transition font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={actionLoading} className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition font-semibold disabled:opacity-50">
                <Save size={16} />
                {actionLoading ? "Saving..." : "Save Organization"}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
};

const Info = ({ label, value }: { label: string; value: string }) => (
  <div>
    <p className="text-[10px] uppercase tracking-widest text-gray-500 font-bold">{label}</p>
    <p className="text-sm text-white font-semibold mt-1 truncate">{value}</p>
  </div>
);

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <label className="block text-xs font-semibold uppercase tracking-widest text-gray-500 mb-2">{label}</label>
    {children}
  </div>
);

const inputClass = () =>
  "w-full px-4 py-3 bg-[#1e2028] border border-white/5 rounded-2xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all";

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

export default OrganizationDetails;
