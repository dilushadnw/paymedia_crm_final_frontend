import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, Bold, CloudUpload, Code2, Italic, Link, List, Send, X } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import Toast from "../../components/Toast";
import { getOrganizations, type OrganizationResponse } from "../../services/organizationService";
import {
  createSupportTicket,
  uploadTicketAttachment,
  type TicketPriority,
} from "../../services/supportTicketService";

const priorities: { value: TicketPriority; label: string; className: string }[] = [
  { value: "CRITICAL", label: "Critical", className: "border-rose-500/70 text-rose-300 bg-rose-500/10" },
  { value: "HIGH", label: "High", className: "border-amber-500/70 text-amber-300 bg-amber-500/10" },
  { value: "MEDIUM", label: "Medium", className: "border-teal-500/70 text-teal-300 bg-teal-500/10" },
  { value: "LOW", label: "Low", className: "border-slate-500/70 text-slate-300 bg-slate-500/10" },
];

const CreateSupportTicketPage: React.FC = () => {
  const navigate = useNavigate();
  const [organizations, setOrganizations] = useState<OrganizationResponse[]>([]);
  const [organizationId, setOrganizationId] = useState("");
  const [subject, setSubject] = useState("");
  const [priority, setPriority] = useState<TicketPriority>("MEDIUM");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    getOrganizations(0, 100, undefined, undefined, "organizationName", "asc")
      .then((data) => {
        setOrganizations(data.content);
        if (data.content[0]) setOrganizationId(data.content[0].id);
      })
      .catch(() => setToast({ message: "Could not load organizations.", type: "error" }));
  }, []);

  const addFiles = (incoming: FileList | null) => {
    if (!incoming) return;
    const next = Array.from(incoming).filter((file) => file.size <= 10 * 1024 * 1024);
    setFiles((current) => [...current, ...next].slice(0, 5));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!organizationId) next.organizationId = "Organization is required.";
    if (!subject.trim()) next.subject = "Subject is required.";
    if (!description.trim()) next.description = "Description is required.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const ticket = await createSupportTicket({
        organizationId,
        subject: subject.trim(),
        priority,
        description: description.trim(),
      });
      for (const file of files) {
        await uploadTicketAttachment(ticket.id, file);
      }
      setToast({ message: "Support ticket submitted.", type: "success" });
      navigate(`/support-tickets/${ticket.id}`);
    } catch {
      setToast({ message: "Failed to submit support ticket.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout pageTitle="Raise New Support Ticket">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Raise a New Support Ticket</h1>
          <p className="mt-1 max-w-2xl text-sm text-gray-400">
            Provide the issue details, severity, and evidence so the support team can respond within the SLA framework.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="rounded-2xl border border-white/5 bg-[#15171e] p-5 shadow-xl sm:p-6">
          <div className="grid gap-5">
            <label className="block">
              <span className="text-xs font-semibold text-gray-400">Organisation Name</span>
              <select
                value={organizationId}
                onChange={(event) => setOrganizationId(event.target.value)}
                className="mt-2 w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white outline-none transition focus:border-teal-500 sm:max-w-xs"
              >
                <option value="">Select organization</option>
                {organizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>{organization.organizationName}</option>
                ))}
              </select>
              {errors.organizationId && <span className="mt-1 block text-xs text-rose-300">{errors.organizationId}</span>}
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-gray-400">Subject</span>
              <input
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder="e.g., Payment gateway timeout during settlement"
                className="mt-2 w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-teal-500"
              />
              {errors.subject && <span className="mt-1 block text-xs text-rose-300">{errors.subject}</span>}
            </label>

            <div>
              <span className="text-xs font-semibold text-gray-400">Priority Level</span>
              <div className="mt-2 grid gap-3 sm:grid-cols-4">
                {priorities.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setPriority(item.value)}
                    className={`rounded-full border px-4 py-2.5 text-xs font-bold transition ${
                      priority === item.value ? item.className : "border-white/10 bg-[#0f1117] text-gray-400 hover:bg-white/5"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="block">
              <span className="text-xs font-semibold text-gray-400">Description</span>
              <div className="mt-2 overflow-hidden rounded-xl border border-white/5 bg-[#0f1117]">
                <div className="flex items-center gap-1 border-b border-white/5 bg-white/[0.03] px-3 py-2 text-gray-400">
                  {[Bold, Italic, List, Link, Code2].map((Icon, index) => (
                    <button key={index} type="button" className="rounded-lg p-1.5 transition hover:bg-white/10 hover:text-white">
                      <Icon size={15} />
                    </button>
                  ))}
                </div>
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={8}
                  placeholder="Describe the steps to reproduce, observed impact, timestamps, and any customer-facing symptoms..."
                  className="w-full resize-none bg-transparent px-4 py-3 text-sm text-white outline-none placeholder:text-gray-600"
                />
              </div>
              {errors.description && <span className="mt-1 block text-xs text-rose-300">{errors.description}</span>}
            </label>

            <div>
              <span className="text-xs font-semibold text-gray-400">Attachments</span>
              <label
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  addFiles(event.dataTransfer.files);
                }}
                className="mt-2 flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-teal-500/30 bg-[#0f1117] px-4 py-6 text-center transition hover:border-teal-500/60"
              >
                <CloudUpload size={30} className="text-teal-300" />
                <span className="mt-3 text-sm font-semibold text-white">Drag and drop logs, screenshots, or error traces here</span>
                <span className="mt-1 text-xs text-gray-500">Max file size 10MB per attachment</span>
                <input type="file" multiple className="hidden" onChange={(event) => addFiles(event.target.files)} />
              </label>
              {files.length > 0 && (
                <div className="mt-3 grid gap-2">
                  {files.map((file, index) => (
                    <div key={`${file.name}-${index}`} className="flex items-center justify-between rounded-xl border border-white/5 bg-[#0f1117] px-3 py-2 text-sm text-gray-300">
                      <span className="truncate">{file.name}</span>
                      <button
                        type="button"
                        onClick={() => setFiles((current) => current.filter((_, fileIndex) => fileIndex !== index))}
                        className="rounded-lg p-1 text-gray-500 transition hover:bg-white/5 hover:text-white"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 border-t border-white/5 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="inline-flex items-center gap-2 text-xs text-gray-500">
              <AlertCircle size={14} />
              All fields are required for priority assessment.
            </p>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0d9488] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0f766e] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Submitting..." : "Submit Support Ticket"}
              <Send size={15} />
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default CreateSupportTicketPage;
