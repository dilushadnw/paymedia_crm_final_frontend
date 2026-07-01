import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { getClientOnboardingById, updateClientOnboarding, type ClientOnboardingUpdateRequest } from "../../services/clientOnboardingService";
import { getOrganizations, type OrganizationResponse } from "../../services/organizationService";
import { getPurchaseOrders, type PurchaseOrderSummaryResponse } from "../../services/purchaseOrderService";
import { getUsers, type UserResponse } from "../../services/userService";

const EditClientOnboardingPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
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
    if (!id) return;
    Promise.all([
      getOrganizations(0, 200),
      getPurchaseOrders(0, 200),
      getUsers(0, 200),
      getClientOnboardingById(id),
    ]).then(([orgRes, poRes, userRes, onboarding]) => {
      setOrganizations(orgRes.content);
      setPurchaseOrders(poRes.content);
      setManagers(userRes.content);
      setForm({
        onboardingNumber: onboarding.onboardingNumber,
        organizationId: onboarding.organizationId,
        purchaseOrderId: onboarding.purchaseOrderId,
        assignedManagerId: onboarding.assignedManagerId || "",
        status: onboarding.status as any,
        priority: onboarding.priority as any,
        startDate: onboarding.startDate || "",
        expectedCompletionDate: onboarding.expectedCompletionDate || "",
        kickoffMeetingDate: onboarding.kickoffMeetingDate || "",
        notes: onboarding.notes || "",
        active: onboarding.active,
      });
    }).catch(() => setError("Failed to load onboarding details.")).finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    setError(null);
    try {
      const payload: ClientOnboardingUpdateRequest = {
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
      const updated = await updateClientOnboarding(id, payload);
      navigate(`/client-onboardings/${updated.id}`);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to update onboarding.");
      setSubmitting(false);
    }
  };

  if (loading) {
    return <DashboardLayout pageTitle="Edit Client Onboarding"><div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-[#0d9488] border-t-transparent" /></div></DashboardLayout>;
  }

  return (
    <DashboardLayout pageTitle="Edit Client Onboarding">
      <div className="mx-auto max-w-3xl">
        {error && <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300"><AlertCircle size={16} />{error}</div>}
        <form onSubmit={handleSubmit} className="rounded-2xl border border-white/5 bg-[#15171e] p-6 shadow-2xl shadow-black/20">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="md:col-span-2"><label className="mb-2 block text-sm font-semibold text-gray-300">Onboarding Number</label><input value={form.onboardingNumber} onChange={(e) => setForm({ ...form, onboardingNumber: e.target.value })} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white" /></div>
            <div><label className="mb-2 block text-sm font-semibold text-gray-300">Organization</label><select value={form.organizationId} onChange={(e) => setForm({ ...form, organizationId: e.target.value })} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white">{organizations.map((org) => <option key={org.id} value={org.id}>{org.organizationName}</option>)}</select></div>
            <div><label className="mb-2 block text-sm font-semibold text-gray-300">Purchase Order</label><select value={form.purchaseOrderId} onChange={(e) => setForm({ ...form, purchaseOrderId: e.target.value })} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white">{purchaseOrders.map((po) => <option key={po.id} value={po.id}>{po.purchaseOrderNumber}</option>)}</select></div>
            <div><label className="mb-2 block text-sm font-semibold text-gray-300">Assigned Manager</label><select value={form.assignedManagerId} onChange={(e) => setForm({ ...form, assignedManagerId: e.target.value })} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white"><option value="">Unassigned</option>{managers.map((user) => <option key={user.id} value={user.id}>{user.fullName}</option>)}</select></div>
            <div><label className="mb-2 block text-sm font-semibold text-gray-300">Status</label><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as any })} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white">{['PENDING','IN_PROGRESS','WAITING_FOR_CLIENT','READY_FOR_PROJECT','COMPLETED','CANCELLED'].map((status) => <option key={status} value={status}>{status.replace(/_/g, ' ')}</option>)}</select></div>
            <div><label className="mb-2 block text-sm font-semibold text-gray-300">Priority</label><select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as any })} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white">{['LOW','MEDIUM','HIGH','URGENT'].map((priority) => <option key={priority} value={priority}>{priority}</option>)}</select></div>
            <div><label className="mb-2 block text-sm font-semibold text-gray-300">Start Date</label><input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white" /></div>
            <div><label className="mb-2 block text-sm font-semibold text-gray-300">Expected Completion</label><input type="date" value={form.expectedCompletionDate} onChange={(e) => setForm({ ...form, expectedCompletionDate: e.target.value })} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white" /></div>
            <div><label className="mb-2 block text-sm font-semibold text-gray-300">Kickoff Meeting Date</label><input type="date" value={form.kickoffMeetingDate} onChange={(e) => setForm({ ...form, kickoffMeetingDate: e.target.value })} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white" /></div>
            <div><label className="mb-2 block text-sm font-semibold text-gray-300">Active</label><select value={String(form.active)} onChange={(e) => setForm({ ...form, active: e.target.value === "true" })} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white"><option value="true">Yes</option><option value="false">No</option></select></div>
            <div className="md:col-span-2"><label className="mb-2 block text-sm font-semibold text-gray-300">Notes</label><textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={4} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white" /></div>
          </div>
          <div className="mt-6 flex items-center justify-end gap-3"><button type="button" onClick={() => navigate("/client-onboardings")} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-gray-300 hover:bg-white/5">Cancel</button><button type="submit" disabled={submitting} className="rounded-xl bg-[#0d9488] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0f766e] disabled:opacity-60">{submitting ? "Saving..." : "Save Changes"}</button></div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default EditClientOnboardingPage;
