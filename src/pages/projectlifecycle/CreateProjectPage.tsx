import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import { createProject, type ProjectRequest } from "../../services/projectLifecycleService";
import { getOpportunities, type OpportunityResponse } from "../../services/opportunityService";
import { getUsers, type UserResponse } from "../../services/userService";

/** Shape of the optional router state passed from ProposalDetails → Create Project */
interface CreateProjectRouterState {
  opportunityId?: string;
  organizationId?: string;
  proposalId?: string;
  opportunityName?: string;
  organizationName?: string;
}

const CreateProjectPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Router state injected by ProposalDetails "Create Project" button (may be undefined)
  const routerState = (location.state ?? {}) as CreateProjectRouterState;

  const [opportunities, setOpportunities] = useState<OpportunityResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(false);

  // Initialise form — pre-fill from router state when available
  const [form, setForm] = useState<ProjectRequest>({
    projectNumber: "",
    projectName: "",
    organizationId: routerState.organizationId ?? "",
    opportunityId:  routerState.opportunityId  ?? "",
    proposalId:     routerState.proposalId,
    status: "PLANNED",
    active: true,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Tracks display names for read-only fields when pre-filled from router state
  const [prefilled] = useState({
    opportunityName: routerState.opportunityName ?? "",
    organizationName: routerState.organizationName ?? "",
  });

  // Derived: selected opportunity from the dropdown list (used when NOT pre-filled)
  const selectedOpportunity =
    opportunities.find((o) => o.id === form.opportunityId) ?? null;

  // ── Data loading ────────────────────────────────────────────────────────────
  useEffect(() => {
    getOpportunities(0, 200).then((res) => setOpportunities(res.content)).catch(() => undefined);
    getUsers(0, 200).then((res) => setUsers(res.content)).catch(() => undefined);
  }, []);

  // When opportunities list loads, back-fill organizationId from the selected
  // opportunity in case the router state didn't include it.
  useEffect(() => {
    if (!form.opportunityId || form.organizationId) return;
    const opp = opportunities.find((o) => o.id === form.opportunityId);
    if (opp?.organizationId) {
      setForm((prev) => ({ ...prev, organizationId: opp.organizationId! }));
    }
  }, [opportunities]);

  // ── Handlers ────────────────────────────────────────────────────────────────
  const handleOpportunityChange = (opportunityId: string) => {
    const opp = opportunities.find((o) => o.id === opportunityId);
    setForm((prev) => ({
      ...prev,
      opportunityId,
      organizationId: opp?.organizationId ?? "",
      // Clear proposalId if the user manually changes the opportunity
      proposalId: undefined,
    }));
    setErrors((prev) => ({ ...prev, opportunityId: "", organizationId: "" }));
  };

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (!form.projectNumber.trim()) nextErrors.projectNumber = "Project number is required";
    if (!form.projectName.trim())   nextErrors.projectName   = "Project name is required";
    if (!form.opportunityId)        nextErrors.opportunityId = "Opportunity is required";
    if (!form.organizationId)       nextErrors.organizationId = "Organization could not be determined — select a valid opportunity";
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
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  // ── Display helpers ─────────────────────────────────────────────────────────
  // When pre-filled from router state, show the name sent via state.
  // Once the opportunities list loads, prefer the fresh name from the list.
  const displayOpportunityName =
    selectedOpportunity?.opportunityName ?? prefilled.opportunityName;

  const displayOrganizationName =
    selectedOpportunity?.organizationName ?? prefilled.organizationName;

  const isPrefilledFromProposal = Boolean(routerState.proposalId);

  return (
    <DashboardLayout pageTitle="Create Project">
      <div className="mx-auto max-w-3xl rounded-2xl border border-white/5 bg-[#15171e] p-6">
        <h1 className="text-2xl font-bold text-white">Create Project</h1>
        <p className="mt-1 text-sm text-gray-400">
          {isPrefilledFromProposal
            ? "Opportunity and Organization have been pre-filled from the selected proposal."
            : "Select an Opportunity first — the linked Organization will be filled automatically."}
          {" "}You can attach an Agreement and Purchase Order later from the project detail page.
        </p>

        {/* Banner when navigated from a Proposal */}
        {isPrefilledFromProposal && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-xs text-emerald-300">
            <span className="font-semibold">✓</span>
            Proposal linked — this project will be associated with the winning proposal.
          </div>
        )}

        {message && (
          <div className={`mt-4 rounded-xl px-4 py-3 text-sm ${message.type === "success" ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"}`}>
            {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">

          {/* ── Opportunity ───────────────────────────────────────────── */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">
              Opportunity <span className="text-rose-400">*</span>
              {isPrefilledFromProposal && (
                <span className="ml-2 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 uppercase tracking-wider">
                  Pre-filled
                </span>
              )}
            </label>
            {isPrefilledFromProposal ? (
              /* Read-only when coming from a proposal */
              <input
                readOnly
                value={displayOpportunityName}
                className="w-full cursor-not-allowed rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-gray-300 opacity-80"
              />
            ) : (
              <select
                value={form.opportunityId}
                onChange={(e) => handleOpportunityChange(e.target.value)}
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white"
              >
                <option value="">Select opportunity</option>
                {opportunities.map((opp) => (
                  <option key={opp.id} value={opp.id}>
                    {opp.opportunityName}
                    {opp.organizationName ? ` — ${opp.organizationName}` : ""}
                  </option>
                ))}
              </select>
            )}
            <div className="mt-1 min-h-[1.25rem] text-sm text-rose-400">{errors.opportunityId || ""}</div>
          </div>

          {/* ── Organization (always read-only — auto-filled) ─────────── */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">
              Organization
              <span className="ml-2 rounded-full bg-teal-500/10 px-2 py-0.5 text-[10px] font-semibold text-teal-300 uppercase tracking-wider">
                Auto-filled
              </span>
            </label>
            <input
              readOnly
              value={displayOrganizationName}
              placeholder="Will be filled from the selected opportunity"
              className="w-full cursor-not-allowed rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-gray-400 opacity-70"
            />
            <div className="mt-1 min-h-[1.25rem] text-sm text-rose-400">{errors.organizationId || ""}</div>
          </div>

          {/* ── Project Number ────────────────────────────────────────── */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">
              Project Number <span className="text-rose-400">*</span>
            </label>
            <input
              value={form.projectNumber}
              onChange={(e) => updateField("projectNumber", e.target.value)}
              className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white"
              placeholder="e.g. PRJ-2026-001"
            />
            <div className="mt-1 min-h-[1.25rem] text-sm text-rose-400">{errors.projectNumber || ""}</div>
          </div>

          {/* ── Project Name ──────────────────────────────────────────── */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">
              Project Name <span className="text-rose-400">*</span>
            </label>
            <input
              value={form.projectName}
              onChange={(e) => updateField("projectName", e.target.value)}
              className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white"
              placeholder="Enter project name"
            />
            <div className="mt-1 min-h-[1.25rem] text-sm text-rose-400">{errors.projectName || ""}</div>
          </div>

          {/* ── Project Manager (optional) ────────────────────────────── */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">
              Project Manager
            </label>
            <select
              value={form.projectManagerId ?? ""}
              onChange={(e) => updateField("projectManagerId", e.target.value || undefined)}
              className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white"
            >
              <option value="">Select project manager (optional)</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>{user.fullName}</option>
              ))}
            </select>
          </div>

          {/* ── Start Date ───────────────────────────────────────────── */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">Start Date</label>
            <input
              type="date"
              value={form.startDate ?? ""}
              onChange={(e) => updateField("startDate", e.target.value)}
              className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white"
            />
          </div>

          {/* ── Target Completion Date ────────────────────────────────── */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">Target Completion Date</label>
            <input
              type="date"
              value={form.targetCompletionDate ?? ""}
              onChange={(e) => updateField("targetCompletionDate", e.target.value)}
              className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white"
            />
          </div>

          {/* ── Status ───────────────────────────────────────────────── */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">Status</label>
            <select
              value={form.status ?? "PLANNED"}
              onChange={(e) => updateField("status", e.target.value as any)}
              className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white"
            >
              <option value="PLANNED">Planned</option>
              <option value="ACTIVE">Active</option>
              <option value="ON_HOLD">On Hold</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          {/* ── Description ──────────────────────────────────────────── */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">Description</label>
            <textarea
              value={form.description ?? ""}
              onChange={(e) => updateField("description", e.target.value)}
              className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white"
              rows={4}
              placeholder="Enter a brief project description"
            />
          </div>

          {/* ── Hint ─────────────────────────────────────────────────── */}
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-xs text-amber-300">
            💡 Agreement and Purchase Order can be linked after creating the project from the Project Detail page.
          </div>

          {/* ── Actions ──────────────────────────────────────────────── */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate(routerState.proposalId ? -1 as any : "/projects")}
              className="rounded-xl border border-white/10 px-4 py-2 text-sm text-gray-300 hover:bg-white/5 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-[#0d9488] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0d9488]/80 transition disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Creating..." : "Create Project"}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default CreateProjectPage;
