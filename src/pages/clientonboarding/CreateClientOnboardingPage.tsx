import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { createClientOnboarding, type ClientOnboardingCreateRequest } from "../../services/clientOnboardingService";
import { getOrganizations, type OrganizationResponse } from "../../services/organizationService";
import { getPurchaseOrders, type PurchaseOrderSummaryResponse } from "../../services/purchaseOrderService";
import { getUsers, type UserResponse } from "../../services/userService";

const CreateClientOnboardingPage: React.FC = () => {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [organizations, setOrganizations] = useState<OrganizationResponse[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderSummaryResponse[]>([]);
  const [managers, setManagers] = useState<UserResponse[]>([]);

  const [form, setForm] = useState({
    onboardingNumber: "",
    organizationId: "",
    purchaseOrderId: "",
    assignedManagerId: "",
    status: "PENDING" as const,
    priority: "MEDIUM" as const,
    startDate: "",
    expectedCompletionDate: "",
    kickoffMeetingDate: "",
    notes: "",
    active: true,
  });

  useEffect(() => {
    getOrganizations(0, 200).then((res) => setOrganizations(res.content)).catch(() => undefined);
    getPurchaseOrders(0, 200).then((res) => setPurchaseOrders(res.content)).catch(() => undefined);
    getUsers(0, 200).then((res) => setManagers(res.content)).catch(() => undefined);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.onboardingNumber.trim()) {
      setError("Onboarding number is required.");
      return;
    }
    if (!form.organizationId || !form.purchaseOrderId) {
      setError("Organization and purchase order are required.");
      return;
    }
    if (form.startDate && form.expectedCompletionDate && form.expectedCompletionDate < form.startDate) {
      setError("Expected completion date cannot be before start date.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const payload: ClientOnboardingCreateRequest = {
        onboardingNumber: form.onboardingNumber.trim(),
        organizationId: form.organizationId,
        purchaseOrderId: form.purchaseOrderId,
        assignedManagerId: form.assignedManagerId || undefined,
        status: form.status,
        priority: form.priority,
        startDate: form.startDate || undefined,
        expectedCompletionDate: form.expectedCompletionDate || undefined,
        kickoffMeetingDate: form.kickoffMeetingDate || undefined,
        notes: form.notes.trim() || undefined,
        active: form.active,
      };
      const created = await createClientOnboarding(payload);
      navigate(`/client-onboardings/${created.id}`);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to create onboarding.");
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout pageTitle="New Client Onboarding">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#60a5fa]">New Client Onboarding</p>
          <h1 className="mt-2 text-2xl font-bold text-white">Register onboarding handoff</h1>
          <p className="mt-1 text-sm text-gray-400">Create the onboarding record for a purchase order that is ready for implementation.</p>
        </div>

        {error && <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300"><AlertCircle size={16} />{error}</div>}

        <form onSubmit={handleSubmit} className="rounded-2xl border border-white/5 bg-[#15171e] p-6 shadow-2xl shadow-black/20">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-gray-300">Onboarding Number <span className="text-rose-400">*</span></label>
              <input value={form.onboardingNumber} onChange={(e) => setForm({ ...form, onboardingNumber: e.target.value })} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white" placeholder="CB-2026-001" />
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">Organization <span className="text-rose-400">*</span></label>
              <select value={form.organizationId} onChange={(e) => setForm({ ...form, organizationId: e.target.value })} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white">
                <option value="">Select organization</option>
                {organizations.map((org) => <option key={org.id} value={org.id}>{org.organizationName}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">Purchase Order <span className="text-rose-400">*</span></label>
              <select value={form.purchaseOrderId} onChange={(e) => setForm({ ...form, purchaseOrderId: e.target.value })} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white">
                <option value="">Select purchase order</option>
                {purchaseOrders.map((po) => <option key={po.id} value={po.id}>{po.purchaseOrderNumber} — {po.title}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">Assigned Manager</label>
              <select value={form.assignedManagerId} onChange={(e) => setForm({ ...form, assignedManagerId: e.target.value })} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white">
                <option value="">Unassigned</option>
                {managers.map((user) => <option key={user.id} value={user.id}>{user.fullName}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as any })} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white">
                {['PENDING','IN_PROGRESS','WAITING_FOR_CLIENT','READY_FOR_PROJECT','COMPLETED','CANCELLED'].map((status) => <option key={status} value={status}>{status.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">Priority</label>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as any })} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white">
                {['LOW','MEDIUM','HIGH','URGENT'].map((priority) => <option key={priority} value={priority}>{priority}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">Start Date</label>
              <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white" />
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">Expected Completion</label>
              <input type="date" value={form.expectedCompletionDate} onChange={(e) => setForm({ ...form, expectedCompletionDate: e.target.value })} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white" />
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">Kickoff Meeting Date</label>
              <input type="date" value={form.kickoffMeetingDate} onChange={(e) => setForm({ ...form, kickoffMeetingDate: e.target.value })} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white" />
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">Active</label>
              <select value={String(form.active)} onChange={(e) => setForm({ ...form, active: e.target.value === "true" })} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white">
                <option value="true">Yes</option>
                <option value="false">No</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-gray-300">Notes</label>
              <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={4} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white" />
            </div>
          </div>
          <div className="mt-6 flex items-center justify-end gap-3">
            <button type="button" onClick={() => navigate("/client-onboardings")} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-gray-300 hover:bg-white/5">Cancel</button>
            <button type="submit" disabled={submitting} className="rounded-xl bg-[#2563eb] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-60">{submitting ? "Creating..." : "Create Onboarding"}</button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default CreateClientOnboardingPage;
