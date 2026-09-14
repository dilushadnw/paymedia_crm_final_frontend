import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Clock3, MessageSquareText } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { getContactById, getContactHistory } from "../../services/contactService";
import type { ContactHistoryResponse, ContactResponse } from "../../services/contactService";

const ContactHistory: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [contact, setContact] = useState<ContactResponse | null>(null);
  const [history, setHistory] = useState<ContactHistoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    if (!id) return;

    setLoading(true);
    setError(null);
    try {
      const [contactData, historyData] = await Promise.all([
        getContactById(id),
        getContactHistory(id),
      ]);
      setContact(contactData);
      setHistory(historyData);
    } catch {
      setError("Failed to load contact history");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return (
    <DashboardLayout pageTitle="Contact History">
      <div className="max-w-4xl mx-auto">
        <button onClick={() => navigate(id ? `/contacts/${id}` : "/contacts")} className="flex items-center gap-2 text-gray-400 hover:text-white transition mb-6 text-sm font-medium">
          <ArrowLeft size={16} />
          Back to Contact
        </button>

        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">{contact ? `${contact.fullName} History` : "Contact History"}</h1>
          <p className="text-gray-500 mt-1 text-sm">Profile changes and conversation records</p>
        </div>

        {error && (
          <div className="mb-5 bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl text-sm font-semibold">
            {error}
          </div>
        )}

        <section className="bg-[#15171e] border border-white/5 rounded-3xl p-6 shadow-xl">
          {loading ? (
            <div className="py-16 text-center">
              <div className="inline-block h-7 w-7 animate-spin rounded-full border-2 border-solid border-blue-500 border-r-transparent" />
              <p className="mt-3 text-sm text-gray-500">Loading history...</p>
            </div>
          ) : history.length === 0 ? (
            <div className="py-16 text-center">
              <Clock3 size={32} className="mx-auto text-gray-600 mb-3" />
              <p className="text-sm text-gray-500">No history available.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {history.map((item, index) => (
                <article key={`${item.title}-${item.occurredAt}-${index}`} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span className="h-10 w-10 rounded-2xl bg-blue-500/15 text-blue-300 flex items-center justify-center border border-blue-500/20">
                      <MessageSquareText size={17} />
                    </span>
                    {index < history.length - 1 && <span className="w-px flex-1 bg-white/10 mt-3" />}
                  </div>
                  <div className="flex-1 bg-[#1e2028] border border-white/5 rounded-2xl p-5">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div>
                        <span className="inline-flex px-2 py-1 rounded-lg bg-white/5 text-gray-300 text-xs font-semibold mb-2">
                          {item.type}
                        </span>
                        <h2 className="text-white font-semibold">{item.title}</h2>
                      </div>
                      <time className="text-xs text-gray-500 shrink-0">{formatDate(item.occurredAt)}</time>
                    </div>
                    <p className="text-gray-400 text-sm mt-3 leading-6">{item.description}</p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
};

const formatDate = (value: string) =>
  new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));

export default ContactHistory;
