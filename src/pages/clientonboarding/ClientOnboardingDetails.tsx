import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, CheckCircle2, ClipboardList, Edit, Trash2 } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { assignClientOnboardingManager, cancelClientOnboarding, completeClientOnboarding, deleteClientOnboarding, getClientOnboardingById, updateClientOnboardingStatus, type ClientOnboardingResponse, type OnboardingStatus } from "../../services/clientOnboardingService";
import { getUsers, type UserResponse } from "../../services/userService";

const STATUS_CONFIG: Record<OnboardingStatus, { label: string; className: string }> = {
  PENDING: { label: "Pending", className: "bg-slate-500/10 text-slate-300 border-slate-500/20" },
  IN_PROGRESS: { label: "In Progress", className: "bg-blue-500/10 text-blue-300 border-blue-500/20" },
  WAITING_FOR_CLIENT: { label: "Waiting for Client", className: "bg-amber-500/10 text-amber-300 border-amber-500/20" },
  READY_FOR_PROJECT: { label: "Ready for Project", className: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20" },
  COMPLETED: { label: "Completed", className: "bg-violet-500/10 text-violet-300 border-violet-500/20" },
  CANCELLED: { label: "Cancelled", className: "bg-rose-500/10 text-rose-300 border-rose-500/20" },
};

const formatDate = (value?: string) => {
  if (!value) return "—";
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
};

const ClientOnboardingDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<ClientOnboardingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [managers, setManagers] = useState<UserResponse[]>([]);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getClientOnboardingById(id)
      .then(setItem)
      .catch(() => setError("Failed to load client onboarding details."))
      .finally(() => setLoading(false));
    getUsers(0, 200).then((res) => setManagers(res.content)).catch(() => undefined);
  }, [id]);

  const handleStatusUpdate = async (status: OnboardingStatus) => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await updateClientOnboardingStatus(id, status);
      setItem(updated);
    } catch {
      setError("Failed to update status.");
    } finally {
      setSaving(false);
    }
  };

  const handleAssignManager = async (event: React.ChangeEvent<HTMLSelectElement>) => {
    if (!id) return;
    const managerId = event.target.value;
    if (!managerId) return;
    setSaving(true);
    try {
      const updated = await assignClientOnboardingManager(id, managerId);
      setItem(updated);
    } catch {
      setError("Failed to assign manager.");
    } finally {
      setSaving(false);
    }
  };

  const handleComplete = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await completeClientOnboarding(id);
      setItem(updated);
    } catch {
      setError("Failed to complete onboarding.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await cancelClientOnboarding(id);
      setItem(updated);
    } catch {
      setError("Failed to cancel onboarding.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    const confirmed = window.confirm("Delete this onboarding record? This cannot be undone.");
    if (!confirmed) return;
    setSaving(true);
    try {
      await deleteClientOnboarding(id);
      navigate("/client-onboardings");
    } catch {
      setError("Failed to delete onboarding.");
      setSaving(false);
    }
  };

  if (loading) {
    return <DashboardLayout pageTitle="Client Onboarding Detail"><div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-[#0d9488] border-t-transparent" /></div></DashboardLayout>;
  }

  if (error || !item) {
    return <DashboardLayout pageTitle="Client Onboarding Detail"><div className="py-20 text-center"><AlertTriangle size={32} className="mx-auto mb-3 text-rose-400" /><p className="text-gray-400">{error ?? "Client onboarding not found."}</p><button onClick={() => navigate("/client-onboardings")} className="mt-4 text-sm text-[#2dd4bf] hover:underline">← Back to onboarding</button></div></DashboardLayout>;
  }

  return (
    <DashboardLayout pageTitle={item.onboardingNumber}>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <button onClick={() => navigate("/client-onboardings")} className="mb-3 inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white"><ArrowLeft size={16} /> Back</button>
            <div className="flex items-center gap-3">
              <span className="rounded-xl bg-[#0d9488]/10 p-2 text-[#0d9488]"><ClipboardList size={20} /></span>
              <div>
                <h1 className="text-2xl font-bold text-white">{item.onboardingNumber}</h1>
                <p className="text-sm text-gray-400">{item.organizationName || "—"}</p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => navigate(`/client-onboardings/${item.id}/edit`)} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#1e2028] px-3 py-2 text-sm font-semibold text-white hover:bg-white/5"><Edit size={15} /> Edit</button>
            <button onClick={handleDelete} className="inline-flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-sm font-semibold text-rose-300 hover:bg-rose-500/20"><Trash2 size={15} /> Delete</button>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-2xl border border-white/5 bg-[#15171e] p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#2dd4bf]">Lifecycle</p>
                <h2 className="mt-2 text-xl font-bold text-white">Onboarding progress</h2>
              </div>
              <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${STATUS_CONFIG[item.status].className}`}>{STATUS_CONFIG[item.status].label}</span>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-white/5 bg-[#0f1117] p-4"><p className="text-xs uppercase tracking-widest text-gray-500">Purchase Order</p><p className="mt-1 font-semibold text-white">{item.purchaseOrderNumber || "—"}</p></div>
              <div className="rounded-xl border border-white/5 bg-[#0f1117] p-4"><p className="text-xs uppercase tracking-widest text-gray-500">Kickoff</p><p className="mt-1 font-semibold text-white">{formatDate(item.kickoffMeetingDate)}</p></div>
              <div className="rounded-xl border border-white/5 bg-[#0f1117] p-4"><p className="text-xs uppercase tracking-widest text-gray-500">Start Date</p><p className="mt-1 font-semibold text-white">{formatDate(item.startDate)}</p></div>
              <div className="rounded-xl border border-white/5 bg-[#0f1117] p-4"><p className="text-xs uppercase tracking-widest text-gray-500">Expected Completion</p><p className="mt-1 font-semibold text-white">{formatDate(item.expectedCompletionDate)}</p></div>
            </div>
            <div className="mt-6 rounded-xl border border-white/5 bg-[#0f1117] p-4">
              <p className="text-xs uppercase tracking-widest text-gray-500">Notes</p>
              <p className="mt-2 text-sm leading-6 text-gray-300">{item.notes || "No notes recorded yet."}</p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-2xl border border-white/5 bg-[#15171e] p-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#2dd4bf]">Actions</p>
              <div className="mt-4 space-y-3">
                <select defaultValue={item.assignedManagerId || ""} onChange={handleAssignManager} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white">
                  <option value="">Assign manager</option>
                  {managers.map((manager) => <option key={manager.id} value={manager.id}>{manager.fullName}</option>)}
                </select>
                <select value={item.status} onChange={(e) => handleStatusUpdate(e.target.value as OnboardingStatus)} className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white">
                  {(['PENDING','IN_PROGRESS','WAITING_FOR_CLIENT','READY_FOR_PROJECT','COMPLETED','CANCELLED'] as OnboardingStatus[]).map((status) => <option key={status} value={status}>{STATUS_CONFIG[status].label}</option>)}
                </select>
                <div className="flex gap-2">
                  <button onClick={handleComplete} disabled={saving} className="flex-1 rounded-xl bg-emerald-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"><CheckCircle2 size={15} className="mr-2 inline" />Complete</button>
                  <button onClick={handleCancel} disabled={saving} className="flex-1 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-2.5 text-sm font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-60">Cancel</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ClientOnboardingDetails;
