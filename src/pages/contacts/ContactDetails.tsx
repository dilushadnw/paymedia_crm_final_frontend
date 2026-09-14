import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Building2, Clock, Edit3, Mail, Phone, Trash2, UserRound } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import ContactFormModal from "./ContactFormModal";
import { deleteContact, getContactById, updateContact } from "../../services/contactService";
import type { ContactCreateRequest, ContactResponse } from "../../services/contactService";

const ContactDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [contact, setContact] = useState<ContactResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadContact = useCallback(async () => {
    if (!id) return;

    setLoading(true);
    setError(null);
    try {
      setContact(await getContactById(id));
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load contact");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadContact();
  }, [loadContact]);

  const handleUpdate = async (request: ContactCreateRequest) => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await updateContact(id, request);
      setContact(updated);
      setModalOpen(false);
    } catch (err: any) {
      // Re-throw so ContactFormModal's catch block can display the real error
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteContact(id);
      navigate("/contacts");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to delete contact");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout pageTitle="Contact View">
      <div className="max-w-5xl mx-auto">
        <button onClick={() => navigate("/contacts")} className="flex items-center gap-2 text-gray-400 hover:text-white transition mb-6 text-sm font-medium">
          <ArrowLeft size={16} />
          Back to Contacts
        </button>

        {error && (
          <div className="mb-5 bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl text-sm font-semibold">
            {error}
          </div>
        )}

        {loading ? (
          <div className="bg-[#15171e] border border-white/5 rounded-3xl p-16 text-center">
            <div className="inline-block h-7 w-7 animate-spin rounded-full border-2 border-solid border-blue-500 border-r-transparent" />
            <p className="mt-3 text-sm text-gray-500">Loading contact...</p>
          </div>
        ) : contact ? (
          <>
            <section className="bg-[#15171e] border border-white/5 rounded-3xl p-6 shadow-xl mb-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="flex items-start gap-4">
                  <div className="h-16 w-16 rounded-2xl bg-blue-500/15 text-blue-300 flex items-center justify-center font-bold text-lg shrink-0">
                    {initials(contact.fullName)}
                  </div>
                  <div>
                    <h1 className="text-3xl font-bold text-white">{contact.fullName}</h1>
                    <p className="text-gray-400 mt-1">
                      {contact.jobTitle || "Contact"} at <span className="text-blue-300">{contact.organizationName}</span>
                    </p>
                    <div className="flex flex-wrap gap-2 mt-4">
                      {contact.roleTags.map((tag) => (
                        <span key={tag} className="px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-300 text-xs font-semibold">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <button onClick={() => setModalOpen(true)} className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-white/5 transition font-semibold">
                    <Edit3 size={16} />
                    Edit Contact
                  </button>
                  <button disabled={deleting} onClick={handleDelete} className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/15 text-rose-300 border border-rose-500/20 transition font-semibold disabled:opacity-50">
                    <Trash2 size={16} />
                    {deleting ? "Deleting..." : "Delete"}
                  </button>
                  <button onClick={() => navigate(`/contacts/${contact.id}/history`)} className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition font-semibold">
                    <Clock size={16} />
                    View History
                  </button>
                </div>
              </div>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-[#15171e] border border-white/5 rounded-3xl p-6">
                <h2 className="text-sm font-bold uppercase tracking-widest text-gray-500 mb-5">Communication Parameters</h2>
                <Info icon={<Mail size={16} />} label="Work Email" value={contact.businessEmail || "-"} />
                <Info icon={<Phone size={16} />} label="Mobile" value={contact.mobileNumber || "-"} />
                <Info icon={<UserRound size={16} />} label="Department" value={contact.department || "-"} />
              </div>
              <div className="bg-[#15171e] border border-white/5 rounded-3xl p-6">
                <h2 className="text-sm font-bold uppercase tracking-widest text-gray-500 mb-5">Organization</h2>
                <button onClick={() => navigate(`/organizations/${contact.organizationId}`)} className="w-full text-left flex items-center gap-4 p-4 rounded-2xl bg-[#1e2028] hover:bg-white/5 border border-white/5 transition">
                  <span className="h-11 w-11 rounded-xl bg-blue-500/15 text-blue-300 flex items-center justify-center">
                    <Building2 size={20} />
                  </span>
                  <span>
                    <span className="block text-white font-semibold">{contact.organizationName}</span>
                    <span className="block text-xs text-gray-500 mt-1">Open organization view</span>
                  </span>
                </button>
              </div>
            </section>
          </>
        ) : null}
      </div>

      {modalOpen && contact && (
        <ContactFormModal
          title="Add / Edit Contact"
          subtitle={`Update contact details for ${contact.organizationName}`}
          initialContact={{
            fullName: contact.fullName,
            department: contact.department || "",
            jobTitle: contact.jobTitle || "",
            businessEmail: contact.businessEmail || "",
            mobileNumber: contact.mobileNumber || "",
            roleTags: contact.roleTags,
          }}
          saving={saving}
          onClose={() => setModalOpen(false)}
          onSubmit={handleUpdate}
        />
      )}
    </DashboardLayout>
  );
};

const Info = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) => (
  <div className="flex items-start gap-3 py-3 border-b border-white/5 last:border-0">
    <span className="text-gray-500 mt-0.5">{icon}</span>
    <span>
      <span className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold">{label}</span>
      <span className="block text-white font-semibold mt-1 break-all">{value}</span>
    </span>
  </div>
);

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

export default ContactDetails;
