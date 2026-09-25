import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, Mail, Phone, Plus, RefreshCw, Search, Users, X } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { getContacts } from "../../services/contactService";
import type { ContactResponse } from "../../services/contactService";
import { getOrganizations, createOrganizationContact } from "../../services/organizationService";
import type { OrganizationResponse } from "../../services/organizationService";

const roleOptions = [
  "Technical",
  "Decision Maker",
  "Finance",
  "Legal",
  "Operations",
  "Exec. Sponsor",
  "Other",
];

const initialForm = {
  fullName: "",
  department: "",
  jobTitle: "",
  businessEmail: "",
  mobileNumber: "",
  roleTags: [] as string[],
};

const ContactList: React.FC = () => {
  const navigate = useNavigate();
  const [contacts, setContacts] = useState<ContactResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [error, setError] = useState<string | null>(null);

  // Modal & Organization selection states
  const [modalOpen, setModalOpen] = useState(false);
  const [organizations, setOrganizations] = useState<OrganizationResponse[]>([]);
  const [orgLoading, setOrgLoading] = useState(false);
  const [selectedOrgId, setSelectedOrgId] = useState("");
  const [contactForm, setContactForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadContacts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setContacts(await getContacts());
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to fetch contacts. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  // Load organizations for the modal selector
  const loadOrganizations = useCallback(async () => {
    if (organizations.length > 0) return;
    setOrgLoading(true);
    try {
      const res = await getOrganizations(0, 200, undefined, undefined, "organizationName", "asc");
      setOrganizations(res.content || []);
    } catch (err) {
      console.error("Failed to load organizations for dropdown", err);
    } finally {
      setOrgLoading(false);
    }
  }, [organizations.length]);

  const handleOpenModal = () => {
    setContactForm(initialForm);
    setSelectedOrgId("");
    setFormError(null);
    setModalOpen(true);
    loadOrganizations();
  };

  const updateContactField = (field: keyof typeof initialForm, value: string) => {
    setContactForm((prev) => ({ ...prev, [field]: value }));
  };

  const toggleRole = (role: string) => {
    setContactForm((prev) => ({
      ...prev,
      roleTags: prev.roleTags.includes(role)
        ? prev.roleTags.filter((r) => r !== role)
        : [...prev.roleTags, role],
    }));
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedOrgId) {
      setFormError("Please select an organization");
      return;
    }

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
      await createOrganizationContact(selectedOrgId, {
        ...contactForm,
        fullName: contactForm.fullName.trim(),
      });
      setModalOpen(false);
      setContactForm(initialForm);
      setSelectedOrgId("");
      await loadContacts();
    } catch (err: any) {
      setFormError(err?.response?.data?.message || "Failed to save contact. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const filteredContacts = useMemo(() => {
    let result = [...contacts];

    if (search.trim()) {
      const query = search.trim().toLowerCase();
      result = result.filter((contact) =>
        [
          contact.fullName,
          contact.department,
          contact.jobTitle,
          contact.organizationName,
          contact.businessEmail,
          ...contact.roleTags,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query))
      );
    }

    result.sort((a, b) => {
      const nameA = a.fullName.toLowerCase();
      const nameB = b.fullName.toLowerCase();
      if (sortOrder === "asc") return nameA.localeCompare(nameB);
      // For desc, we'll sort by newest (createdAt) or Z-A if you want. Let's do Z-A or by createdAt.
      // Since it's "desc" we can use createdAt or Z-A. The user wants A to Z and Z to A.
      return nameB.localeCompare(nameA);
    });

    return result;
  }, [contacts, search, sortOrder]);

  return (
    <DashboardLayout pageTitle="Contacts">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Contacts</h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">All contacts across every organization</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleOpenModal}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold shadow-sm transition hover:scale-[1.02] active:scale-[0.98]"
            >
              <Plus size={16} />
              Add Contact
            </button>
            <div className="bg-white dark:bg-[#15171e] border border-gray-200 dark:border-white/5 rounded-2xl px-5 py-3 min-w-36 shadow-xs">
              <p className="text-gray-500 dark:text-gray-400 text-xs font-semibold uppercase tracking-widest">Total Contacts</p>
              <p className="text-gray-900 dark:text-white text-xl font-bold mt-0.5">{contacts.length}</p>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-4 bg-red-500/10 border border-red-500/20 text-red-500 dark:text-red-400 p-4 rounded-2xl text-sm font-semibold flex items-center justify-between gap-4">
            <span>{error}</span>
            <button
              onClick={loadContacts}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-600 dark:text-red-300 text-xs font-semibold transition shrink-0"
            >
              <RefreshCw size={13} />
              Retry
            </button>
          </div>
        )}

        <div className="bg-white dark:bg-[#15171e] border border-gray-200 dark:border-white/5 rounded-3xl overflow-hidden shadow-xs">
          <div className="p-5 border-b border-gray-200 dark:border-white/5 bg-gray-50/50 dark:bg-white/[0.01] flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:max-w-xl">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500" size={16} />
              <input
                type="text"
                placeholder="Search by name, department, job title, organization..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="w-full pl-11 pr-4 py-2.5 bg-white dark:bg-[#1e2028] border border-gray-300 dark:border-white/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-600"
              />
            </div>
            
            <div className="relative w-full sm:w-auto">
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as "desc" | "asc")}
                className="w-full sm:w-auto px-4 py-2.5 bg-white dark:bg-[#1e2028] border border-gray-300 dark:border-white/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm text-gray-900 dark:text-white appearance-none cursor-pointer"
              >
                <option value="desc">Z to A</option>
                <option value="asc">A to Z</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/70 dark:bg-white/[0.02] border-b border-gray-200 dark:border-white/5 text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400 font-bold">
                  <th className="px-6 py-4">Name & Department</th>
                  <th className="px-6 py-4">Job Title</th>
                  <th className="px-6 py-4">Organization</th>
                  <th className="px-6 py-4">Role Tags</th>
                  <th className="px-6 py-4">Communication</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-16 text-center">
                      <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-solid border-blue-500 border-r-transparent" />
                      <p className="mt-3 text-sm text-gray-500">Loading contacts...</p>
                    </td>
                  </tr>
                ) : filteredContacts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-16 text-center">
                      <Users size={32} className="mx-auto text-gray-400 dark:text-gray-600 mb-3" />
                      <p className="text-sm text-gray-500">No contacts found.</p>
                    </td>
                  </tr>
                ) : (
                  filteredContacts.map((contact) => (
                    <tr
                      key={contact.id}
                      tabIndex={0}
                      onClick={() => navigate(`/contacts/${contact.id}`)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          navigate(`/contacts/${contact.id}`);
                        }
                      }}
                      className="hover:bg-gray-50/80 dark:hover:bg-white/[0.03] focus:bg-gray-50/80 dark:focus:bg-white/[0.03] focus:outline-none transition-colors cursor-pointer"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className="h-10 w-10 rounded-2xl bg-blue-500/15 text-blue-600 dark:text-blue-300 flex items-center justify-center font-bold text-sm shrink-0">
                            {initials(contact.fullName)}
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-semibold text-gray-900 dark:text-white">{contact.fullName}</div>
                            <div className="text-xs text-gray-500 mt-0.5">{contact.department || "No department"}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">{contact.jobTitle || "-"}</td>
                      <td className="px-6 py-4">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            navigate(`/organizations/${contact.organizationId}`);
                          }}
                          className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-300 transition"
                        >
                          <Building2 size={14} className="text-gray-400 dark:text-gray-500" />
                          {contact.organizationName}
                        </button>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-2">
                          {contact.roleTags.length > 0 ? contact.roleTags.map((tag) => (
                            <span key={tag} className="px-2 py-1 rounded-lg bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/20 text-xs font-semibold">
                              {tag}
                            </span>
                          )) : <span className="text-sm text-gray-400 dark:text-gray-500">-</span>}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                        {contact.businessEmail && <p className="flex items-center gap-2"><Mail size={14} className="text-gray-400" />{contact.businessEmail}</p>}
                        {contact.mobileNumber && <p className="flex items-center gap-2 mt-1"><Phone size={14} className="text-gray-400" />{contact.mobileNumber}</p>}
                        {!contact.businessEmail && !contact.mobileNumber && "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── Add Contact Modal ── */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center overflow-y-auto p-4">
          <form
            onSubmit={handleContactSubmit}
            className="w-full max-w-2xl bg-white dark:bg-[#15171e] border border-gray-200 dark:border-white/10 rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
          >
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-gray-200 dark:border-white/5 flex items-start justify-between gap-4 bg-gray-50/50 dark:bg-transparent">
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Add Contact</h2>
                <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                  Create a new contact and assign them to an organization
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-9 w-9 rounded-xl flex items-center justify-center text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/5 transition"
                aria-label="Close contact form"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {formError && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 p-3 rounded-2xl text-sm font-semibold">
                  {formError}
                </div>
              )}

              {/* Organization Selector */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-400 mb-2">
                  Organization <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <select
                    value={selectedOrgId}
                    onChange={(e) => setSelectedOrgId(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-[#1e2028] border border-gray-300 dark:border-white/10 rounded-xl text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition cursor-pointer"
                  >
                    <option value="" disabled className="bg-white dark:bg-[#1e2028] text-gray-400">
                      {orgLoading ? "Loading organizations..." : "-- Select an organization --"}
                    </option>
                    {organizations.map((org) => (
                      <option key={org.id} value={org.id} className="bg-white dark:bg-[#1e2028] text-gray-900 dark:text-white">
                        {org.organizationName} {org.tradingName ? `(${org.tradingName})` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-400 mb-2">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    value={contactForm.fullName}
                    onChange={(e) => updateContactField("fullName", e.target.value)}
                    className="w-full px-4 py-2.5 bg-white dark:bg-[#1e2028] border border-gray-300 dark:border-white/10 rounded-xl text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition placeholder:text-gray-400 dark:placeholder:text-gray-600"
                    placeholder="Michael Chen"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-400 mb-2">
                    Department
                  </label>
                  <input
                    value={contactForm.department}
                    onChange={(e) => updateContactField("department", e.target.value)}
                    className="w-full px-4 py-2.5 bg-white dark:bg-[#1e2028] border border-gray-300 dark:border-white/10 rounded-xl text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition placeholder:text-gray-400 dark:placeholder:text-gray-600"
                    placeholder="Engineering"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-400 mb-2">
                    Designation / Job Title
                  </label>
                  <input
                    value={contactForm.jobTitle}
                    onChange={(e) => updateContactField("jobTitle", e.target.value)}
                    className="w-full px-4 py-2.5 bg-white dark:bg-[#1e2028] border border-gray-300 dark:border-white/10 rounded-xl text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition placeholder:text-gray-400 dark:placeholder:text-gray-600"
                    placeholder="Technical Director"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-400 mb-2">
                    Business Email
                  </label>
                  <input
                    type="email"
                    value={contactForm.businessEmail}
                    onChange={(e) => updateContactField("businessEmail", e.target.value)}
                    className="w-full px-4 py-2.5 bg-white dark:bg-[#1e2028] border border-gray-300 dark:border-white/10 rounded-xl text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition placeholder:text-gray-400 dark:placeholder:text-gray-600"
                    placeholder="m.chen@company.com"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-400 mb-2">
                    Mobile Number
                  </label>
                  <input
                    value={contactForm.mobileNumber}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '').slice(0, 10);
                      updateContactField("mobileNumber", value);
                    }}
                    className="w-full px-4 py-2.5 bg-white dark:bg-[#1e2028] border border-gray-300 dark:border-white/10 rounded-xl text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition placeholder:text-gray-400 dark:placeholder:text-gray-600"
                    placeholder="0715656789"
                  />
                </div>
              </div>

              {/* Role Tags */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-400 mb-3">
                  Contact Role Tagging
                </label>
                <div className="flex flex-wrap gap-2">
                  {roleOptions.map((role) => {
                    const isSelected = contactForm.roleTags.includes(role);
                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => toggleRole(role)}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                          isSelected
                            ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                            : "bg-gray-100 dark:bg-white/5 text-gray-700 dark:text-gray-400 border-gray-200 dark:border-white/10 hover:bg-gray-200 dark:hover:text-white"
                        }`}
                      >
                        {role}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-gray-50/70 dark:bg-white/[0.02] border-t border-gray-200 dark:border-white/5 flex flex-col sm:flex-row justify-end gap-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-gray-300 dark:border-white/10 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 transition text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white transition text-sm font-semibold shadow-xs flex items-center justify-center gap-2"
              >
                {saving ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" />
                    Saving Contact...
                  </>
                ) : (
                  "Save Contact"
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
};

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

export default ContactList;
