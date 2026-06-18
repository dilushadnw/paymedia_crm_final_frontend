import React, { useEffect, useRef, useState } from "react";
import { X, Search, ChevronDown } from "lucide-react";
import {
  createOpportunity,
  type OpportunityCreateRequest,
} from "../../services/opportunityService";
import {
  getOrganizations,
  type OrganizationResponse,
} from "../../services/organizationService";

// ── Currency options ──────────────────────────────────────────────────────────
const CURRENCIES = [
  { code: "USD", label: "USD - US Dollar" },
  { code: "EUR", label: "EUR - Euro" },
  { code: "GBP", label: "GBP - British Pound" },
  { code: "LKR", label: "LKR - Sri Lankan Rupee" },
  { code: "SGD", label: "SGD - Singapore Dollar" },
  { code: "AUD", label: "AUD - Australian Dollar" },
];

const PROJECT_TYPES = [
  "Mobile Application",
  "Web Platform",
  "Enterprise Software",
  "API Integration",
  "Cloud Migration",
  "Data Analytics",
  "Security Audit",
  "Consulting",
];

// ── Props ─────────────────────────────────────────────────────────────────────
interface NewOpportunityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  currentUserName?: string;
}

const inputCls =
  "w-full px-4 py-2.5 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600 transition-all text-sm text-gray-800 placeholder-gray-400";

const labelCls = "block text-sm font-medium text-gray-700 mb-1.5";

// ── Component ─────────────────────────────────────────────────────────────────
const NewOpportunityModal: React.FC<NewOpportunityModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  currentUserName = "Assigned Owner",
}) => {
  const [form, setForm] = useState<OpportunityCreateRequest>({
    opportunityName: "",
    projectType: "",
    organizationId: undefined,
    currency: "USD",
    targetValue: undefined,
    expectedCloseDate: undefined,
    ownerId: undefined,
  });

  const [errors, setErrors]           = useState<Record<string, string>>({});
  const [submitting, setSubmitting]   = useState(false);
  const [apiError, setApiError]       = useState<string | null>(null);
  const [orgSearch, setOrgSearch]     = useState("");
  const [orgResults, setOrgResults]   = useState<OrganizationResponse[]>([]);
  const [selectedOrg, setSelectedOrg] = useState<OrganizationResponse | null>(null);
  const [showOrgDropdown, setShowOrgDropdown] = useState(false);
  const orgRef = useRef<HTMLDivElement>(null);

  // Load organizations on search change
  useEffect(() => {
    if (!isOpen) return;
    getOrganizations(0, 20, orgSearch || undefined)
      .then((r) => setOrgResults(r.content))
      .catch(() => {});
  }, [orgSearch, isOpen]);

  // Click-away for org dropdown
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (orgRef.current && !orgRef.current.contains(e.target as Node)) {
        setShowOrgDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // Reset on close
  useEffect(() => {
    if (!isOpen) {
      setForm({ opportunityName: "", projectType: "", currency: "USD" });
      setErrors({});
      setApiError(null);
      setSelectedOrg(null);
      setOrgSearch("");
    }
  }, [isOpen]);

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!form.opportunityName?.trim()) errs.opportunityName = "Opportunity name is required";
    if (!form.currency) errs.currency = "Currency is required";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setApiError(null);
    try {
      await createOpportunity({
        ...form,
        opportunityName: form.opportunityName.trim(),
        targetValue: form.targetValue ? Number(form.targetValue) : undefined,
      });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setApiError(axiosErr.response?.data?.message ?? "Failed to create opportunity.");
    } finally {
      setSubmitting(false);
    }
  };

  const set = <K extends keyof OpportunityCreateRequest>(
    key: K,
    value: OpportunityCreateRequest[K]
  ) => setForm((f) => ({ ...f, [key]: value }));

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">

        {/* Header */}
        <div className="flex items-start justify-between p-6 pb-4 border-b border-gray-100">
          <div>
            <h2 className="text-xl font-bold text-gray-900">New Opportunity</h2>
            <p className="text-sm text-gray-500 mt-0.5">
              Define potential deal parameters and assign ownership.
            </p>
          </div>
          <button
            id="close-opp-modal-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <form id="new-opp-form" onSubmit={handleSubmit} noValidate>
          <div className="p-6 space-y-5">

            {apiError && (
              <div className="bg-red-50 border border-red-200 text-red-600 text-sm p-3 rounded-lg">
                {apiError}
              </div>
            )}

            {/* Row 1 — Opportunity Name + Project Type */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>
                  Opportunity Name
                </label>
                <input
                  id="opp-name-input"
                  type="text"
                  placeholder="e.g., Q4 Enterprise Expansion"
                  value={form.opportunityName}
                  onChange={(e) => set("opportunityName", e.target.value)}
                  className={inputCls + (errors.opportunityName ? " border-red-400 ring-red-400/20" : "")}
                />
                {errors.opportunityName && (
                  <p className="mt-1 text-xs text-red-500">{errors.opportunityName}</p>
                )}
              </div>

              <div>
                <label className={labelCls}>Project Type</label>
                <div className="relative">
                  <select
                    id="opp-project-type-select"
                    value={form.projectType ?? ""}
                    onChange={(e) => set("projectType", e.target.value || undefined)}
                    className={inputCls + " appearance-none pr-8 cursor-pointer"}
                  >
                    <option value="">Select type...</option>
                    {PROJECT_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                  <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Row 2 — Organization + Currency */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Organization</label>
                <div className="relative" ref={orgRef}>
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      id="opp-org-search"
                      type="text"
                      placeholder="Find organization"
                      value={selectedOrg ? selectedOrg.organizationName : orgSearch}
                      onFocus={() => { setSelectedOrg(null); setShowOrgDropdown(true); }}
                      onChange={(e) => {
                        setOrgSearch(e.target.value);
                        setSelectedOrg(null);
                        set("organizationId", undefined);
                        setShowOrgDropdown(true);
                      }}
                      className={inputCls + " pl-9"}
                    />
                  </div>
                  {showOrgDropdown && orgResults.length > 0 && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                      {orgResults.map((org) => (
                        <button
                          key={org.id}
                          type="button"
                          onClick={() => {
                            setSelectedOrg(org);
                            set("organizationId", org.id);
                            setShowOrgDropdown(false);
                          }}
                          className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-teal-50 hover:text-teal-700 transition"
                        >
                          {org.organizationName}
                          {org.industrySector && (
                            <span className="ml-2 text-xs text-gray-400">{org.industrySector}</span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className={labelCls}>
                  Currency <span className="text-xs text-gray-400 uppercase tracking-wide ml-1">required</span>
                </label>
                <div className="relative">
                  <select
                    id="opp-currency-select"
                    value={form.currency}
                    onChange={(e) => set("currency", e.target.value)}
                    className={inputCls + " appearance-none pr-8 cursor-pointer" + (errors.currency ? " border-red-400" : "")}
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>{c.label}</option>
                    ))}
                  </select>
                  <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Row 3 — Target Value + Expected Close Date */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Target Value</label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 bg-gray-100 border border-r-0 border-gray-200 rounded-l-lg text-sm text-gray-500 font-medium">
                    {form.currency || "USD"}
                  </span>
                  <input
                    id="opp-value-input"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={form.targetValue ?? ""}
                    onChange={(e) =>
                      set("targetValue", e.target.value ? Number(e.target.value) : undefined)
                    }
                    className="flex-1 px-4 py-2.5 bg-white border border-gray-200 rounded-r-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600 transition-all text-sm text-gray-800"
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>Expected Close Date</label>
                <input
                  id="opp-close-date-input"
                  type="date"
                  value={form.expectedCloseDate ?? ""}
                  onChange={(e) => set("expectedCloseDate", e.target.value || undefined)}
                  className={inputCls + " cursor-pointer"}
                />
              </div>
            </div>

            {/* Row 4 — Assigned Sales Owner */}
            <div>
              <label className={labelCls}>Assigned Sales Owner</label>
              <div className="flex items-center gap-3 px-4 py-2.5 bg-white border border-gray-200 rounded-lg">
                <div className="h-8 w-8 rounded-full bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center text-white font-bold text-xs shrink-0">
                  {currentUserName.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
                </div>
                <span className="text-sm text-gray-700 font-medium flex-1">{currentUserName}</span>
                <ChevronDown size={14} className="text-gray-400" />
              </div>
              <p className="mt-1 text-xs text-gray-400">
                Assigned to the currently logged-in user by default.
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3">
            <button
              type="button"
              id="opp-cancel-btn"
              onClick={onClose}
              className="px-5 py-2.5 rounded-lg text-sm font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              id="opp-create-btn"
              disabled={submitting}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-md shadow-teal-600/20"
            >
              {submitting ? "Creating..." : "+ Create Opportunity"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NewOpportunityModal;
