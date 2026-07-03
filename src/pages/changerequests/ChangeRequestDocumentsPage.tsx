import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Download, FileClock, GitCompareArrows, Upload } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { addDocumentVersion, getChangeRequest, getDocumentDownloadUrl, type ChangeRequest, type DocumentVersion } from "../../services/changeRequestService";

const ChangeRequestDocumentsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<ChangeRequest | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState({ documentName: "", versionNumber: "", changeReason: "", tags: "" });
  const [file, setFile] = useState<File | undefined>();

  const load = async () => {
    if (!id) return;
    try {
      setItem(await getChangeRequest(id));
    } catch {
      setToast("Unable to load document history.");
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  const versions = item?.documentVersions ?? [];
  const compareText = useMemo(() => {
    const picked = selected.map((versionId) => versions.find((version) => version.id === versionId)).filter(Boolean) as DocumentVersion[];
    if (picked.length !== 2) return "Select two versions to compare.";
    return `${picked[0].versionNumber} changed by ${picked[0].updatedBy ?? "Unknown"} compared with ${picked[1].versionNumber}: ${picked[0].changeReason || "No reason captured."}`;
  }, [selected, versions]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!id || !form.documentName.trim()) {
      setToast("Document name is required.");
      return;
    }
    setSaving(true);
    try {
      await addDocumentVersion(id, form, file);
      setForm({ documentName: "", versionNumber: "", changeReason: "", tags: "" });
      setFile(undefined);
      setToast("Document version saved.");
      await load();
    } catch (error: any) {
      setToast(error?.response?.data?.message ?? "Failed to save document version.");
    } finally {
      setSaving(false);
    }
  };

  const exportCsv = () => {
    const rows = ["Document,Version,Updated Date,Updated By,Change Reason,Tags", ...versions.map((version) => [version.documentName, version.versionNumber, version.updatedDate ?? "", version.updatedBy ?? "", version.changeReason ?? "", version.tags.join("|")].map((value) => `"${value.replaceAll('"', '""')}"`).join(","))];
    const url = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${item?.requestNumber ?? "change-request"}-versions.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout pageTitle="Document Version History">
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Link to={`/change-requests/${id}`} className="text-sm text-teal-300">Back to change request</Link>
            <h1 className="mt-2 text-2xl font-bold text-white">{item?.requestNumber ?? "Change Request"} Documents</h1>
            <p className="text-sm text-gray-400">Version timeline, reasons, tags, downloads, comparison, and export.</p>
          </div>
          <div className="flex gap-2"><button onClick={exportCsv} className="btn-secondary">Export CSV</button></div>
        </div>

        <form onSubmit={submit} className="rounded-xl border border-white/10 bg-[#15171e] p-5">
          <div className="mb-4 flex items-center gap-2 text-lg font-bold text-white"><Upload className="text-teal-400" size={18} /> Add Document Version</div>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Document Name"><input className="input" value={form.documentName} onChange={(e) => setForm({ ...form, documentName: e.target.value })} /></Field>
            <Field label="Version Number"><input className="input" placeholder="v2.4" value={form.versionNumber} onChange={(e) => setForm({ ...form, versionNumber: e.target.value })} /></Field>
          </div>
          <Field label="Change Reason"><input className="input" value={form.changeReason} onChange={(e) => setForm({ ...form, changeReason: e.target.value })} /></Field>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Tags"><input className="input" placeholder="LATEST, API SPEC" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} /></Field>
            <Field label="Attachment"><input className="input" type="file" onChange={(e) => setFile(e.target.files?.[0])} /></Field>
          </div>
          <div className="flex justify-end"><button disabled={saving} className="btn-primary">Save Version</button></div>
        </form>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="rounded-xl border border-white/10 bg-[#15171e] p-5">
            <div className="mb-5 flex items-center justify-between"><h2 className="text-lg font-bold text-white">Version History & Audit Trail</h2><span className="text-sm text-teal-300">Compare Versions</span></div>
            <div className="space-y-4">
              {versions.map((version, index) => (
                <div key={version.id} className="relative border-l border-white/10 pl-6">
                  <span className={`absolute -left-2 top-4 h-4 w-4 rounded-full border-2 ${index === 0 ? "border-teal-300 bg-teal-500" : "border-gray-600 bg-[#15171e]"}`} />
                  <div className={`${index === 0 ? "border-teal-500/30 bg-teal-500/10" : "border-white/10 bg-[#0f1117]"} rounded-lg border p-4`}>
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                      <div>
                        <p className="font-bold text-white">{version.versionNumber} <span className="ml-2 text-xs font-medium text-gray-500">{version.updatedDate}</span></p>
                        <p className="mt-2 text-sm text-gray-300">Reason: {version.changeReason || "No reason captured."}</p>
                        <p className="mt-1 text-xs text-gray-500">Updated by {version.updatedBy ?? "Unknown"}</p>
                        <div className="mt-3 flex flex-wrap gap-2">{version.tags.map((tag) => <span key={tag} className="rounded bg-teal-500/15 px-2 py-1 text-[10px] font-bold text-teal-300">{tag}</span>)}</div>
                      </div>
                      <div className="flex gap-2">
                        <label className="btn-secondary cursor-pointer"><input type="checkbox" className="mr-1" checked={selected.includes(version.id)} onChange={(e) => setSelected((current) => e.target.checked ? [...current.slice(-1), version.id] : current.filter((value) => value !== version.id))} /> Compare</label>
                        <a href={getDocumentDownloadUrl(version)} target="_blank" rel="noreferrer" className="btn-secondary"><Download size={15} /></a>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {versions.length === 0 && <div className="rounded-lg border border-dashed border-white/10 p-10 text-center text-gray-500">No document versions captured yet.</div>}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#15171e] p-5">
            <div className="mb-4 flex items-center gap-2 text-lg font-bold text-white"><GitCompareArrows className="text-teal-400" size={18} /> Compare</div>
            <p className="rounded-lg border border-white/10 bg-[#0f1117] p-4 text-sm leading-6 text-gray-300">{compareText}</p>
            <div className="mt-5 flex items-center gap-2 text-sm text-gray-400"><FileClock size={16} /> Previous versions remain available for download.</div>
          </div>
        </div>
      </div>
      {toast && <div className="fixed bottom-6 right-6 rounded-lg border border-teal-500/30 bg-teal-500/10 px-4 py-3 text-sm font-semibold text-teal-200">{toast}</div>}
    </DashboardLayout>
  );
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => <label className="mb-4 block"><span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</span>{children}</label>;

export default ChangeRequestDocumentsPage;
