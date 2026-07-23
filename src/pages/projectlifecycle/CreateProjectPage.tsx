import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import { createProject, type ProjectRequest } from "../../services/projectLifecycleService";
import { getOrganizations, type OrganizationResponse } from "../../services/organizationService";
import { getAgreements, type AgreementResponse } from "../../services/agreementService";
import { getPurchaseOrders, type PurchaseOrderSummaryResponse } from "../../services/purchaseOrderService";
import { getUsers, type UserResponse } from "../../services/userService";

const CreateProjectPage: React.FC = () => {
  const navigate = useNavigate();
  const [organizations, setOrganizations] = useState<OrganizationResponse[]>([]);
  const [agreements, setAgreements] = useState<AgreementResponse[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderSummaryResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<ProjectRequest>({ projectNumber: "", projectName: "", organizationId: "", agreementId: "", purchaseOrderId: "", status: "PLANNED", active: true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    getOrganizations(0, 200).then((res) => setOrganizations(res.content)).catch(() => undefined);
    getAgreements(0, 200).then((res) => setAgreements(res.content)).catch(() => undefined);
    getUsers(0, 200).then((res) => setUsers(res.content)).catch(() => undefined);
  }, []);

  const selectedAgreement = useMemo(
    () => agreements.find((agreement) => agreement.id === form.agreementId),
    [agreements, form.agreementId]
  );

  useEffect(() => {
    const agreement = agreements.find((item) => item.id === form.agreementId);
    if (!agreement) {
      setPurchaseOrders([]);
      return;
    }

    setForm((current) => ({
      ...current,
      organizationId: agreement.organizationId || current.organizationId,
      purchaseOrderId: "",
    }));

    if (!agreement.organizationId && !agreement.opportunityId) {
      setPurchaseOrders([]);
      return;
    }

    getPurchaseOrders(
      0,
      200,
      undefined,
      undefined,
      agreement.organizationId,
      agreement.opportunityId
    )
      .then((res) => setPurchaseOrders(res.content))
      .catch(() => setPurchaseOrders([]));
  }, [agreements, form.agreementId]);

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (!form.projectNumber.trim()) nextErrors.projectNumber = "Project number is required";
    if (!form.projectName.trim()) nextErrors.projectName = "Project name is required";
    if (!form.organizationId) nextErrors.organizationId = "Organization is required";
    if (!form.agreementId) nextErrors.agreementId = "Agreement is required";
    if (!form.purchaseOrderId) nextErrors.purchaseOrderId = "Purchase order is required";
    if (!form.projectManagerId) nextErrors.projectManagerId = "Project manager is required";
    if (!form.startDate) nextErrors.startDate = "Start date is required";
    if (!form.status) nextErrors.status = "Status is required";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      setMessage({ type: "error", text: "Please complete the required fields before submitting." });
      return;
    }
    setLoading(true);
    setMessage(null);
    try {
      const created = await createProject(form);
      setMessage({ type: "success", text: "Project created successfully." });
      navigate(`/projects/${created.id}`);
    } catch (error: any) {
      setMessage({ type: "error", text: error?.response?.data?.message || "Unable to create project." });
    } finally {
      setLoading(false);
    }
  };

  const updateField = (field: keyof ProjectRequest, value: string | boolean | undefined) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
  };

  const handleAgreementChange = (agreementId: string) => {
    const agreement = agreements.find((item) => item.id === agreementId);
    setForm((current) => ({
      ...current,
      agreementId,
      organizationId: agreement?.organizationId || "",
      purchaseOrderId: "",
    }));
    setErrors((current) => ({ ...current, agreementId: "", organizationId: "", purchaseOrderId: "" }));
  };

  return (
    <DashboardLayout pageTitle="Create Project">
      <div className="mx-auto max-w-3xl rounded-2xl border border-white/5 bg-[#15171e] p-6">
        <h1 className="text-2xl font-bold text-white">Create Project</h1>
        <p className="mt-1 text-sm text-gray-400">Choose an agreement first; related organization and purchase orders will be matched automatically.</p>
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
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">Agreement</label>
            <select value={form.agreementId} onChange={(e) => handleAgreementChange(e.target.value)} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white">
              <option value="">Select agreement</option>
              {agreements.map((agreement) => (
                <option key={agreement.id} value={agreement.id}>
                  {agreement.agreementCode} - {agreement.agreementTitle}
                  {agreement.opportunityName ? ` (${agreement.opportunityName})` : ""}
                </option>
              ))}
            </select>
            <div className="mt-1 min-h-[1.25rem] text-sm text-rose-400">{errors.agreementId || ""}</div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">Organization</label>
            <select value={form.organizationId} onChange={(e) => updateField("organizationId", e.target.value)} disabled={!!selectedAgreement?.organizationId} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white disabled:cursor-not-allowed disabled:opacity-70">
              <option value="">Select organization</option>
              {organizations.map((org) => <option key={org.id} value={org.id}>{org.organizationName}</option>)}
            </select>
            {selectedAgreement?.opportunityName && <p className="mt-1 text-xs text-teal-300">Matched from opportunity: {selectedAgreement.opportunityName}</p>}
            <div className="mt-1 min-h-[1.25rem] text-sm text-rose-400">{errors.organizationId || ""}</div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">Purchase Order</label>
            <select value={form.purchaseOrderId} onChange={(e) => updateField("purchaseOrderId", e.target.value)} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white">
              <option value="">{form.agreementId ? "Select matched purchase order" : "Select agreement first"}</option>
              {purchaseOrders.map((po) => (
                <option key={po.id} value={po.id}>
                  {po.purchaseOrderNumber} - {po.title}
                  {po.amount ? ` (${po.currency} ${po.amount.toLocaleString()})` : ""}
                </option>
              ))}
            </select>
            {form.agreementId && purchaseOrders.length === 0 && <p className="mt-1 text-xs text-amber-300">No purchase orders matched this agreement's opportunity or organization.</p>}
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
            <button type="button" onClick={() => navigate("/projects")} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-gray-300">Cancel</button>
            <button type="submit" disabled={loading} className="rounded-xl bg-[#0d9488] px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">
              {loading ? "Creating..." : "Create Project"}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default CreateProjectPage;
