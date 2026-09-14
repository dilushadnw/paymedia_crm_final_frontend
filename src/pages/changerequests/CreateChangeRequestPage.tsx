import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FilePlus2, Save } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { createChangeRequest } from "../../services/changeRequestService";
import { getProjects, type ProjectSummaryResponse } from "../../services/projectLifecycleService";

const today = () => new Date().toISOString().slice(0, 10);

const CreateChangeRequestPage: React.FC = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectSummaryResponse[]>([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState({
    projectId: "",
    title: "",
    summary: "",
    requestedChanges: "",
    requestedDate: today(),
    approvalRequiredBy: "CFO Office",
    hardwareCost: 0,
    laborCost: 0,
    licenseCost: 0,
    timelineDeltaDays: 0,
    resourceDelta: 0,
    requiredResources: "",
    securityImpact: "",
    riskAssessment: "",
  });

  useEffect(() => {
    getProjects(0, 500).then((page) => setProjects(page.content ?? [])).catch(() => setToast("Unable to load projects."));
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.projectId || !form.title.trim()) {
      setToast("Select a project and enter a request title.");
      return;
    }
    setSaving(true);
    try {
      const created = await createChangeRequest({
        projectId: form.projectId,
        title: form.title,
        summary: form.summary,
        requestedChanges: form.requestedChanges,
        requestedDate: form.requestedDate,
        approvalRequiredBy: form.approvalRequiredBy,
        status: "IN_ASSESSMENT",
        impact: {
          hardwareCost: form.hardwareCost,
          laborCost: form.laborCost,
          licenseCost: form.licenseCost,
          timelineDeltaDays: form.timelineDeltaDays,
          resourceDelta: form.resourceDelta,
          requiredResources: form.requiredResources,
          securityImpact: form.securityImpact,
          riskAssessment: form.riskAssessment,
        },
      });
      navigate(`/change-requests/${created.id}`);
    } catch (error: any) {
      setToast(error?.response?.data?.message ?? "Failed to create change request.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout pageTitle="Create Change Request">
      <form onSubmit={submit} className="mx-auto max-w-5xl rounded-xl border border-white/10 bg-[#15171e] p-5">
        <div className="mb-5 flex items-center gap-2 text-lg font-bold text-white"><FilePlus2 className="text-blue-400" size={18} /> New Change Request</div>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Project"><select className="input" value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}><option value="">Select project</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.projectName} ({project.projectNumber})</option>)}</select></Field>
          <Field label="Approval Required By"><input className="input" value={form.approvalRequiredBy} onChange={(e) => setForm({ ...form, approvalRequiredBy: e.target.value })} /></Field>
        </div>
        <Field label="Request Title"><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
        <Field label="Summary"><textarea className="input min-h-24 resize-none" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></Field>
        <Field label="Requested Changes"><textarea className="input min-h-28 resize-none" value={form.requestedChanges} onChange={(e) => setForm({ ...form, requestedChanges: e.target.value })} /></Field>
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Hardware Cost"><input className="input" type="number" value={form.hardwareCost} onChange={(e) => setForm({ ...form, hardwareCost: Number(e.target.value) })} /></Field>
          <Field label="Labor Cost"><input className="input" type="number" value={form.laborCost} onChange={(e) => setForm({ ...form, laborCost: Number(e.target.value) })} /></Field>
          <Field label="License Cost"><input className="input" type="number" value={form.licenseCost} onChange={(e) => setForm({ ...form, licenseCost: Number(e.target.value) })} /></Field>
          <Field label="Timeline Delta Days"><input className="input" type="number" value={form.timelineDeltaDays} onChange={(e) => setForm({ ...form, timelineDeltaDays: Number(e.target.value) })} /></Field>
          <Field label="Resource Delta"><input className="input" type="number" value={form.resourceDelta} onChange={(e) => setForm({ ...form, resourceDelta: Number(e.target.value) })} /></Field>
          <Field label="Required Resources"><input className="input" value={form.requiredResources} onChange={(e) => setForm({ ...form, requiredResources: e.target.value })} /></Field>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Security Impact"><textarea className="input min-h-24 resize-none" value={form.securityImpact} onChange={(e) => setForm({ ...form, securityImpact: e.target.value })} /></Field>
          <Field label="Risk Assessment"><textarea className="input min-h-24 resize-none" value={form.riskAssessment} onChange={(e) => setForm({ ...form, riskAssessment: e.target.value })} /></Field>
        </div>
        <div className="mt-5 flex justify-end border-t border-white/10 pt-4"><button disabled={saving} className="btn-primary"><Save size={16} /> Create Request</button></div>
      </form>
      {toast && <div className="fixed bottom-6 right-6 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-200">{toast}</div>}
    </DashboardLayout>
  );
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => <label className="mb-4 block"><span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</span>{children}</label>;

export default CreateChangeRequestPage;
