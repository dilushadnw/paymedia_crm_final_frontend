import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import { getProjectById, updateProject, type ProjectRequest } from "../../services/projectLifecycleService";
import { getOrganizations, type OrganizationResponse } from "../../services/organizationService";
import { getOpportunities, type OpportunityResponse } from "../../services/opportunityService";
import { getClientOnboardings, type ClientOnboardingSummaryResponse } from "../../services/clientOnboardingService";
import { getAgreements, type AgreementResponse } from "../../services/agreementService";
import { getPurchaseOrders, type PurchaseOrderSummaryResponse } from "../../services/purchaseOrderService";
import { getUsers, type UserResponse } from "../../services/userService";

const EditProjectPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [organizations, setOrganizations] = useState<OrganizationResponse[]>([]);
  const [opportunities, setOpportunities] = useState<OpportunityResponse[]>([]);
  const [onboardings, setOnboardings] = useState<ClientOnboardingSummaryResponse[]>([]);
  const [agreements, setAgreements] = useState<AgreementResponse[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderSummaryResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<ProjectRequest>({
    projectNumber: "",
    projectName: "",
    organizationId: "",
    opportunityId: "",
    clientOnboardingId: "",
    agreementId: "",
    purchaseOrderId: "",
    status: "PLANNED",
    active: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      getOrganizations(0, 200),
      getOpportunities(0, 200),
      getClientOnboardings(0, 200),
      getAgreements(0, 200),
      getPurchaseOrders(0, 200),
      getUsers(0, 200),
      getProjectById(id),
    ]).then(([orgRes, oppRes, onboardingRes, agreementRes, poRes, userRes, project]) => {
      setOrganizations(orgRes.content);
      setOpportunities(oppRes.content);
      setOnboardings(onboardingRes.content);
      setAgreements(agreementRes.content);
      setPurchaseOrders(poRes.content);
      setUsers(userRes.content);
      setForm({
        projectNumber: project.projectNumber,
        projectName: project.projectName,
        organizationId: project.organizationId,
        opportunityId: project.opportunityId ?? "",
        clientOnboardingId: project.clientOnboardingId,
        agreementId: project.agreementId,
        purchaseOrderId: project.purchaseOrderId,
        projectManagerId: project.projectManagerId,
        startDate: project.startDate || "",
        targetCompletionDate: project.targetCompletionDate || "",
        actualCompletionDate: project.actualCompletionDate || "",
        status: project.status,
        description: project.description || "",
        active: project.active,
      });
    }).catch(() => setMessage({ type: "error", text: "Unable to load project details." })).finally(() => setLoading(false));
  }, [id]);

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (!form.projectNumber?.trim()) nextErrors.projectNumber = "Project number is required";
    if (!form.projectName?.trim()) nextErrors.projectName = "Project name is required";
    if (!form.organizationId) nextErrors.organizationId = "Organization is required";
    if (!form.opportunityId) nextErrors.opportunityId = "Opportunity is required";
    if (!form.agreementId) nextErrors.agreementId = "Agreement is required";
    if (!form.purchaseOrderId) nextErrors.purchaseOrderId = "Purchase order is required";
    if (!form.projectManagerId) nextErrors.projectManagerId = "Project manager is required";
    if (!form.startDate) nextErrors.startDate = "Start date is required";
    if (!form.targetCompletionDate) nextErrors.targetCompletionDate = "Target completion date is required";
    if (!form.status) nextErrors.status = "Status is required";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !validate()) {
      setMessage({ type: "error", text: "Please complete the required fields before saving." });
      return;
    }
    setSubmitting(true);
    setMessage(null);
    try {
      await updateProject(id, form);
      setMessage({ type: "success", text: "Project updated successfully." });
      navigate(`/projects/${id}`);
    } catch (error: any) {
      setMessage({ type: "error", text: error?.response?.data?.message || "Unable to update project." });
    } finally {
      setSubmitting(false);
    }
  };

  const updateField = (field: keyof ProjectRequest, value: string | boolean | undefined) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
  };

  if (loading) {
    return <DashboardLayout pageTitle="Edit Project"><div className="py-20 text-center text-gray-400">Loading...</div></DashboardLayout>;
  }

  return (
    <DashboardLayout pageTitle="Edit Project">
      <div className="mx-auto max-w-3xl rounded-2xl border border-white/5 bg-[#15171e] p-6">
        <h1 className="text-2xl font-bold text-white">Edit Project</h1>
        <p className="mt-1 text-sm text-gray-400">Update project details and delivery milestones.</p>
        {message && <div className={`mt-4 rounded-xl px-4 py-3 text-sm ${message.type === "success" ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"}`}>{message.text}</div>}
        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">Project Number</label>
            <input value={form.projectNumber} onChange={(e) => updateField("projectNumber", e.target.value)} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white" placeholder="Enter project number" />
            <div className="mt-1 min-h-[1.25rem] text-sm text-rose-400">{errors.projectNumber || ""}</div>
          </div>
          
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">Project Name</label>
            <input value={form.projectName} onChange={(e) => updateField("projectName", e.target.value)} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white" placeholder="Enter project name" />
            <div className="mt-1 min-h-[1.25rem] text-sm text-rose-400">{errors.projectName || ""}</div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">Opportunity</label>
            <select
              value={form.opportunityId}
              onChange={(e) => {
                const oppId = e.target.value;
                const opp = opportunities.find((o) => o.id === oppId);
                updateField("opportunityId", oppId);
                if (opp?.organizationId && !form.organizationId) {
                  updateField("organizationId", opp.organizationId);
                }
              }}
              className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white"
            >
              <option value="">Select opportunity</option>
              {opportunities.map((opp) => (
                <option key={opp.id} value={opp.id}>
                  {opp.opportunityName}
                </option>
              ))}
            </select>
            <div className="mt-1 min-h-[1.25rem] text-sm text-rose-400">{errors.opportunityId || ""}</div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">Organization</label>
            <select value={form.organizationId} onChange={(e) => updateField("organizationId", e.target.value)} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white">
              <option value="">Select organization</option>
              {organizations.map((org) => <option key={org.id} value={org.id}>{org.organizationName}</option>)}
            </select>
            <div className="mt-1 min-h-[1.25rem] text-sm text-rose-400">{errors.organizationId || ""}</div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">Client Onboarding</label>
            <select value={form.clientOnboardingId || ""} onChange={(e) => updateField("clientOnboardingId", e.target.value || undefined)} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white">
              <option value="">Select onboarding (Optional)</option>
              {onboardings.map((item) => <option key={item.id} value={item.id}>{item.onboardingNumber}</option>)}
            </select>
            <div className="mt-1 min-h-[1.25rem] text-sm text-rose-400">{errors.clientOnboardingId || ""}</div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">Agreement</label>
            <select value={form.agreementId} onChange={(e) => updateField("agreementId", e.target.value)} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white">
              <option value="">Select agreement</option>
              {agreements.map((agreement) => <option key={agreement.id} value={agreement.id}>{agreement.agreementCode}</option>)}
            </select>
            <div className="mt-1 min-h-[1.25rem] text-sm text-rose-400">{errors.agreementId || ""}</div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">Purchase Order</label>
            <select value={form.purchaseOrderId} onChange={(e) => updateField("purchaseOrderId", e.target.value)} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white">
              <option value="">Select purchase order</option>
              {purchaseOrders.map((po) => <option key={po.id} value={po.id}>{po.purchaseOrderNumber}</option>)}
            </select>
            <div className="mt-1 min-h-[1.25rem] text-sm text-rose-400">{errors.purchaseOrderId || ""}</div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">Project Manager</label>
            <select value={form.projectManagerId || ""} onChange={(e) => updateField("projectManagerId", e.target.value || undefined)} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white">
              <option value="">Select project manager</option>
              {users.map((user) => <option key={user.id} value={user.id}>{user.fullName}</option>)}
            </select>
            <div className="mt-1 min-h-[1.25rem] text-sm text-rose-400">{errors.projectManagerId || ""}</div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">Start Date</label>
            <input type="date" value={form.startDate || ""} onChange={(e) => updateField("startDate", e.target.value)} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white" />
            <div className="mt-1 min-h-[1.25rem] text-sm text-rose-400">{errors.startDate || ""}</div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">Target Completion Date</label>
            <input type="date" value={form.targetCompletionDate || ""} onChange={(e) => updateField("targetCompletionDate", e.target.value)} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white" />
            <div className="mt-1 min-h-[1.25rem] text-sm text-rose-400">{errors.targetCompletionDate || ""}</div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">Actual Completion Date</label>
            <input type="date" value={form.actualCompletionDate || ""} onChange={(e) => updateField("actualCompletionDate", e.target.value)} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white" />
            <div className="mt-1 min-h-[1.25rem] text-sm text-rose-400">{errors.actualCompletionDate || ""}</div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">Status</label>
            <select value={form.status || "PLANNED"} onChange={(e) => updateField("status", e.target.value as any)} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white">
              <option value="PLANNED">Planned</option>
              <option value="ACTIVE">Active</option>
              <option value="ON_HOLD">On Hold</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
            <div className="mt-1 min-h-[1.25rem] text-sm text-rose-400">{errors.status || ""}</div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">Description</label>
            <textarea value={form.description || ""} onChange={(e) => updateField("description", e.target.value)} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white" rows={4} placeholder="Enter a brief project description" />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => navigate(`/projects/${id}`)} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-gray-300">Cancel</button>
            <button type="submit" disabled={submitting} className="rounded-xl bg-[#0d9488] px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">
              {submitting ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default EditProjectPage;
