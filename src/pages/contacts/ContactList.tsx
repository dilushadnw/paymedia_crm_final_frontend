import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, Mail, Phone, RefreshCw, Search, Users } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { getContacts } from "../../services/contactService";
import type { ContactResponse } from "../../services/contactService";

const ContactList: React.FC = () => {
  const navigate = useNavigate();
  const [contacts, setContacts] = useState<ContactResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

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

  const filteredContacts = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return contacts;

    return contacts.filter((contact) =>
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
  }, [contacts, search]);

  return (
    <DashboardLayout pageTitle="Contacts">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Contacts</h1>
            <p className="text-gray-500 mt-1 text-sm">All contacts across every organization</p>
          </div>
          <div className="bg-[#15171e] border border-white/5 rounded-2xl px-5 py-4 min-w-44">
            <p className="text-gray-500 text-xs font-semibold uppercase tracking-widest">Total Contacts</p>
            <p className="text-white text-2xl font-bold mt-1">{contacts.length}</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl text-sm font-semibold flex items-center justify-between gap-4">
            <span>{error}</span>
            <button
              onClick={loadContacts}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-300 text-xs font-semibold transition shrink-0"
            >
              <RefreshCw size={13} />
              Retry
            </button>
          </div>
        )}

        <div className="bg-[#15171e] border border-white/5 rounded-3xl overflow-hidden shadow-xl">
          <div className="p-5 border-b border-white/5 bg-white/[0.01]">
            <div className="relative w-full sm:max-w-xl">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
              <input
                type="text"
                placeholder="Search by name, department, job title, organization..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="w-full pl-11 pr-4 py-2.5 bg-[#1e2028] border border-white/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all text-sm text-white placeholder-gray-600"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white/[0.02] border-b border-white/5 text-[10px] uppercase tracking-wider text-gray-500 font-bold">
                  <th className="px-6 py-4">Name & Department</th>
                  <th className="px-6 py-4">Job Title</th>
                  <th className="px-6 py-4">Organization</th>
                  <th className="px-6 py-4">Role Tags</th>
                  <th className="px-6 py-4">Communication</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-16 text-center">
                      <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-solid border-teal-500 border-r-transparent" />
                      <p className="mt-3 text-sm text-gray-500">Loading contacts...</p>
                    </td>
                  </tr>
                ) : filteredContacts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-16 text-center">
                      <Users size={32} className="mx-auto text-gray-600 mb-3" />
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
                      className="hover:bg-white/[0.03] focus:bg-white/[0.03] focus:outline-none transition-colors cursor-pointer"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className="h-10 w-10 rounded-2xl bg-teal-500/15 text-teal-300 flex items-center justify-center font-bold text-sm shrink-0">
                            {initials(contact.fullName)}
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-semibold text-white">{contact.fullName}</div>
                            <div className="text-xs text-gray-500 mt-0.5">{contact.department || "No department"}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-300">{contact.jobTitle || "-"}</td>
                      <td className="px-6 py-4">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            navigate(`/organizations/${contact.organizationId}`);
                          }}
                          className="flex items-center gap-2 text-sm text-gray-300 hover:text-teal-300 transition"
                        >
                          <Building2 size={14} className="text-gray-500" />
                          {contact.organizationName}
                        </button>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-2">
                          {contact.roleTags.length > 0 ? contact.roleTags.map((tag) => (
                            <span key={tag} className="px-2 py-1 rounded-lg bg-teal-500/10 text-teal-300 text-xs font-semibold">
                              {tag}
                            </span>
                          )) : <span className="text-sm text-gray-500">-</span>}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-400">
                        {contact.businessEmail && <p className="flex items-center gap-2"><Mail size={14} />{contact.businessEmail}</p>}
                        {contact.mobileNumber && <p className="flex items-center gap-2 mt-1"><Phone size={14} />{contact.mobileNumber}</p>}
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
