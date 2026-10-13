import React, { useEffect, useRef, useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import {

  AlertCircle,

  AlertTriangle,

  ArrowLeft,

  CheckCircle2,

  ChevronDown,

  Clock,

  FileText,

  Loader2,

  Plus,

  Trash2,

  Upload,

  X,

  Send,

} from "lucide-react";

import DashboardLayout from "../../layouts/DashboardLayout";

import {

  getMilestonesForProject,
  getMilestonesForPurchaseOrder,

  createMilestone,

  updateMilestoneStatus,

  uploadMilestoneInvoice,

  deleteMilestone,

  getMilestoneInvoiceFileBlobUrl,

  type PaymentMilestone,

  type PaymentMilestoneRequest,

  type MilestonePaymentStatus,

} from "../../services/paymentMilestoneService";

import { getProjectById, type ProjectResponse } from "../../services/projectLifecycleService";
import { getPurchaseOrders, type PurchaseOrderSummaryResponse } from "../../services/purchaseOrderService";

import { formatCurrency, normalizeCurrencyCode } from "../../utils/currency";



// ── Constants ──────────────────────────────────────────────────────────────────



const PAYMENT_STATUSES: MilestonePaymentStatus[] = [

  "PENDING",

  "INVOICED",

  "PARTIALLY_PAID",

  "PAID",

  "OVERDUE",

];



const STATUS_CONFIG: Record<

  MilestonePaymentStatus,

  { label: string; cls: string; icon: React.ReactNode }

> = {

  PENDING: {

    label: "Pending",

    cls: "bg-gray-500/10 text-gray-400 border border-gray-500/20",

    icon: <Clock size={11} />,

  },

  INVOICED: {

    label: "Invoiced",

    cls: "bg-blue-500/10 text-blue-400 border border-blue-500/20",

    icon: <FileText size={11} />,

  },

  PARTIALLY_PAID: {

    label: "Partially Paid",

    cls: "bg-amber-500/10 text-amber-400 border border-amber-500/20",

    icon: <CheckCircle2 size={11} />,

  },

  PAID: {

    label: "Received",

    cls: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",

    icon: <CheckCircle2 size={11} />,

  },

  OVERDUE: {

    label: "Overdue",

    cls: "bg-rose-500/10 text-rose-400 border border-rose-500/20",

    icon: <AlertCircle size={11} />,

  },

};



export type InvoiceStatus = "NOT_PREPARED" | "PREPARED" | "SENT_TO_CUSTOMER";

const INVOICE_STATUSES: InvoiceStatus[] = [
  "NOT_PREPARED",
  "PREPARED",
  "SENT_TO_CUSTOMER",
];

const INVOICE_STATUS_CONFIG: Record<
  InvoiceStatus,
  { label: string; cls: string; icon: React.ReactNode }
> = {
  NOT_PREPARED: {
    label: "Not Prepared",
    cls: "bg-gray-500/10 text-gray-400 border border-gray-500/20",
    icon: <FileText size={11} />,
  },
  PREPARED: {
    label: "Prepared",
    cls: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
    icon: <Clock size={11} />,
  },
  SENT_TO_CUSTOMER: {
    label: "Sent to Customer",
    cls: "bg-blue-500/10 text-blue-400 border border-blue-500/20",
    icon: <Send size={11} />,
  },
};

// Typical project deliverables — used as combobox suggestions; user can also type custom values

const DELIVERABLE_SUGGESTIONS = [

  "Project Kickoff",

  "Requirements Sign-off",

  "Design Approval",

  "Development Phase 1",

  "Development Phase 2",

  "UAT Completion",

  "Go-Live",

  "Handover",

  "Post Go-Live Support",

  "Project Closure",

];



// ── Helpers ────────────────────────────────────────────────────────────────────



const fmt = (val?: number, cur?: string) => formatCurrency(val, cur);



const today = () => new Date().toISOString().slice(0, 10);



// ── Invoice Modal ──────────────────────────────────────────────────────────────



interface InvoiceModalProps {

  milestone: PaymentMilestone;

  currency: string;

  onClose: () => void;

  onUploaded: (updated: PaymentMilestone) => void;

}



const InvoiceModal: React.FC<InvoiceModalProps> = ({ milestone, currency, onClose, onUploaded }) => {

  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({

    invoiceNumber: milestone.invoiceNumber ?? "",

    invoiceAmount: milestone.invoiceAmount?.toString() ?? milestone.amount.toString(),

    invoiceDate: milestone.invoiceDate ?? today(),

  });

  const [file, setFile] = useState<File | null>(null);

  const [uploading, setUploading] = useState(false);

  const [err, setErr] = useState<string | null>(null);



  const handleSubmit = async (e: React.FormEvent) => {

    e.preventDefault();

    if (!file) { setErr("Please select the invoice PDF file."); return; }

    if (!form.invoiceNumber.trim()) { setErr("Invoice number is required."); return; }



    setUploading(true);

    setErr(null);

    try {

      const updated = await uploadMilestoneInvoice(

        milestone.id,

        form.invoiceNumber.trim(),

        parseFloat(form.invoiceAmount),

        form.invoiceDate,

        file

      );

      onUploaded(updated);

    } catch (ex: any) {

      setErr(ex?.response?.data?.message ?? "Upload failed. Please try again.");

    } finally {

      setUploading(false);

    }

  };



  return (

    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">

      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#15171e] p-6 shadow-2xl">

        <div className="mb-5 flex items-center justify-between">

          <div>

            <h3 className="text-base font-semibold text-white">Upload Invoice</h3>

            <p className="text-xs text-gray-500 mt-0.5 truncate max-w-xs">{milestone.milestoneName}</p>

          </div>

          <button onClick={onClose} className="text-gray-500 hover:text-white transition">

            <X size={18} />

          </button>

        </div>



        {err && (

          <div className="mb-4 rounded-xl bg-rose-500/10 border border-rose-500/20 px-3 py-2 text-sm text-rose-300 flex items-center gap-2">

            <AlertCircle size={14} />

            {err}

          </div>

        )}



        <form onSubmit={handleSubmit} className="space-y-4">

          {/* Invoice Number */}

          <div>

            <label className="block text-xs font-medium text-gray-400 mb-1">Invoice Number *</label>

            <input

              type="text"

              value={form.invoiceNumber}

              onChange={(e) => setForm((f) => ({ ...f, invoiceNumber: e.target.value }))}

              placeholder="e.g. INV-2026-001"

              className="w-full rounded-xl border border-white/10 bg-[#0f1117] px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:border-blue-500/50 focus:outline-none focus:ring-1 focus:ring-blue-500/30"

            />

          </div>



          {/* Amount */}

          <div>

            <label className="block text-xs font-medium text-gray-400 mb-1">Invoice Amount ({currency}) *</label>

            <input

              type="number"

              min={0}

              step={0.01}

              value={form.invoiceAmount}

              onChange={(e) => setForm((f) => ({ ...f, invoiceAmount: e.target.value }))}

              className="w-full rounded-xl border border-white/10 bg-[#0f1117] px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:border-blue-500/50 focus:outline-none focus:ring-1 focus:ring-blue-500/30"

            />

          </div>



          {/* Invoice Date */}

          <div>

            <label className="block text-xs font-medium text-gray-400 mb-1">Invoice Date *</label>

            <input

              type="date"

              value={form.invoiceDate}

              onChange={(e) => setForm((f) => ({ ...f, invoiceDate: e.target.value }))}

              className="w-full rounded-xl border border-white/10 bg-[#0f1117] px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:border-blue-500/50 focus:outline-none focus:ring-1 focus:ring-blue-500/30 [color-scheme:dark]"

            />

          </div>



          {/* File upload */}

          <div>

            <label className="block text-xs font-medium text-gray-400 mb-1">Invoice PDF *</label>

            <input

              ref={fileRef}

              type="file"

              accept="application/pdf"

              className="hidden"

              onChange={(e) => setFile(e.target.files?.[0] ?? null)}

            />

            <button

              type="button"

              onClick={() => fileRef.current?.click()}

              className="flex w-full items-center gap-3 rounded-xl border border-dashed border-white/10 bg-[#0f1117] px-4 py-3 text-sm text-gray-400 transition hover:border-blue-500/40 hover:text-blue-400"

            >

              <Upload size={16} />

              {file ? (

                <span className="text-blue-400 truncate max-w-xs">{file.name}</span>

              ) : (

                "Click to select PDF file"

              )}

            </button>

          </div>



          <div className="flex gap-3 pt-2">

            <button

              type="button"

              onClick={onClose}

              className="flex-1 rounded-xl border border-white/10 py-2.5 text-sm text-gray-300 transition hover:bg-white/5"

            >

              Cancel

            </button>

            <button

              type="submit"

              disabled={uploading}

              className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"

            >

              {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}

              {uploading ? "Uploading…" : "Upload Invoice"}

            </button>

          </div>

        </form>

      </div>

    </div>

  );

};



// ── Add Milestone Modal ────────────────────────────────────────────────────────



interface AddMilestoneModalProps {
  projectId: string;
  purchaseOrderId?: string;
  currency: string;
  onClose: () => void;
  onCreated: (m: PaymentMilestone) => void;
}



// ── Deliverable Combobox ──────────────────────────────────────────────────────



interface DeliverableComboboxProps {

  value: string;

  onChange: (val: string) => void;

}



const DeliverableCombobox: React.FC<DeliverableComboboxProps> = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setQuery(value); }, [value]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const filtered = DELIVERABLE_SUGGESTIONS.filter((s) =>
    s.toLowerCase().includes(query.toLowerCase())
  );

  const showCustomOption = query.trim().length > 0 && !DELIVERABLE_SUGGESTIONS.some((s) => s.toLowerCase() === query.trim().toLowerCase());

  const select = (val: string) => {
    onChange(val);
    setQuery(val);
    setOpen(false);
  };

  return (
    <div ref={wrapRef} className="relative">
      <input
        type="text"
        value={query}
        placeholder="Type a custom deliverable or pick from list…"
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          onChange(e.target.value);
          setOpen(true);
        }}
        className="w-full rounded-xl border border-white/10 bg-[#0f1117] px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:border-blue-500/50 focus:outline-none focus:ring-1 focus:ring-blue-500/30 pr-8"
      />
      <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-500" />

      {open && (
        <div className="absolute left-0 top-full z-40 mt-1 w-full rounded-xl border border-white/10 bg-[#15171e] py-1 shadow-xl max-h-52 overflow-y-auto">
          {filtered.length > 0 ? (
            filtered.map((opt) => (
              <button
                key={opt}
                type="button"
                onMouseDown={(e) => { e.preventDefault(); select(opt); }}
                className={`flex w-full items-center gap-2 px-3 py-2 text-sm transition hover:bg-white/5 ${
                  opt === value ? "text-blue-400 font-medium" : "text-gray-300"
                }`}
              >
                {opt}
              </button>
            ))
          ) : (
            !showCustomOption && (
              <div className="px-3 py-2 text-sm text-gray-500">No matches found.</div>
            )
          )}
          
          {showCustomOption && (
            <button
              type="button"
              onMouseDown={(e) => { e.preventDefault(); select(query.trim()); }}
              className="flex w-full items-center gap-2 px-3 py-2 text-sm text-blue-400 hover:bg-white/5 border-t border-white/5 font-medium"
            >
              <Plus size={13} />
              Use "{query.trim()}"
            </button>
          )}
        </div>
      )}
    </div>
  );
};



// ── Add Milestone Modal ────────────────────────────────────────────────────────



const AddMilestoneModal: React.FC<AddMilestoneModalProps> = ({ projectId, purchaseOrderId, currency, onClose, onCreated }) => {

  const [form, setForm] = useState<Omit<PaymentMilestoneRequest, "projectId" | "purchaseOrderId">>({

    milestoneName: "",

    deliverableName: "",

    amount: 0,

    dueDate: "",

    notes: "",

  });

  const [saving, setSaving] = useState(false);

  const [err, setErr] = useState<string | null>(null);



  const handleSubmit = async (e: React.FormEvent) => {

    e.preventDefault();

    if (!form.milestoneName.trim()) { setErr("Milestone name is required."); return; }

    if (!form.deliverableName?.trim()) { setErr("Please link this milestone to a deliverable."); return; }

    if (!form.amount || form.amount <= 0) { setErr("Amount must be greater than 0."); return; }



    setSaving(true);

    setErr(null);

    try {

      const created = await createMilestone({ ...form, projectId, purchaseOrderId });

      onCreated(created);

    } catch (ex: any) {

      setErr(ex?.response?.data?.message ?? "Failed to create milestone.");

    } finally {

      setSaving(false);

    }

  };



  return (

    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">

      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#15171e] p-6 shadow-2xl">

        <div className="mb-5 flex items-center justify-between">

          <div>

            <h3 className="text-base font-semibold text-white">Add Payment Milestone</h3>

            <p className="text-xs text-gray-500 mt-0.5">Link to a project deliverable</p>

          </div>

          <button onClick={onClose} className="text-gray-500 hover:text-white transition">

            <X size={18} />

          </button>

        </div>



        {err && (

          <div className="mb-4 rounded-xl bg-rose-500/10 border border-rose-500/20 px-3 py-2 text-sm text-rose-300 flex items-center gap-2">

            <AlertCircle size={14} />

            {err}

          </div>

        )}



        <form onSubmit={handleSubmit} className="space-y-4">

          {/* Milestone Name */}

          <div>

            <label className="block text-xs font-medium text-gray-400 mb-1">Milestone Name *</label>

            <input

              type="text"

              value={form.milestoneName}

              onChange={(e) => setForm((f) => ({ ...f, milestoneName: e.target.value }))}

              placeholder="e.g. Phase 1 Payment"

              className="w-full rounded-xl border border-white/10 bg-[#0f1117] px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:border-blue-500/50 focus:outline-none focus:ring-1 focus:ring-blue-500/30"

            />

          </div>



          {/* Deliverable Link — combobox (type or pick from suggestions) */}

          <div>

            <label className="block text-xs font-medium text-gray-400 mb-1">

              Linked Deliverable *

            </label>

            <DeliverableCombobox

              value={form.deliverableName ?? ""}

              onChange={(val) => setForm((f) => ({ ...f, deliverableName: val }))}

            />

            <p className="mt-1 text-[10px] text-gray-600">

              Pick a standard deliverable or type to add a custom one

            </p>

          </div>



          {/* Amount + Due Date */}

          <div className="grid grid-cols-2 gap-3">

            <div>

              <label className="block text-xs font-medium text-gray-400 mb-1">Amount ({currency}) *</label>

              <input

                type="number"

                min={0}

                step={0.01}

                value={form.amount || ""}

                onChange={(e) => setForm((f) => ({ ...f, amount: parseFloat(e.target.value) || 0 }))}

                placeholder="0.00"

                className="w-full rounded-xl border border-white/10 bg-[#0f1117] px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:border-blue-500/50 focus:outline-none focus:ring-1 focus:ring-blue-500/30"

              />

            </div>

            <div>

              <label className="block text-xs font-medium text-gray-400 mb-1">Due Date</label>

              <input

                type="date"

                value={form.dueDate ?? ""}

                onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}

                className="w-full rounded-xl border border-white/10 bg-[#0f1117] px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:border-blue-500/50 focus:outline-none focus:ring-1 focus:ring-blue-500/30 [color-scheme:dark]"

              />

            </div>

          </div>



          {/* Notes */}

          <div>

            <label className="block text-xs font-medium text-gray-400 mb-1">Notes</label>

            <textarea

              value={form.notes ?? ""}

              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}

              rows={2}

              placeholder="Optional notes…"

              className="w-full resize-none rounded-xl border border-white/10 bg-[#0f1117] px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:border-blue-500/50 focus:outline-none focus:ring-1 focus:ring-blue-500/30"

            />

          </div>



          <div className="flex gap-3 pt-2">

            <button

              type="button"

              onClick={onClose}

              className="flex-1 rounded-xl border border-white/10 py-2.5 text-sm text-gray-300 transition hover:bg-white/5"

            >

              Cancel

            </button>

            <button

              type="submit"

              disabled={saving}

              className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"

            >

              {saving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}

              {saving ? "Creating…" : "Add Milestone"}

            </button>

          </div>

        </form>

      </div>

    </div>

  );

};



// ── Status Dropdown Cell ───────────────────────────────────────────────────────



interface StatusDropdownProps {

  milestone: PaymentMilestone;

  onChange: (updated: PaymentMilestone) => void;

}



const StatusDropdown: React.FC<StatusDropdownProps> = ({ milestone, onChange }) => {

  const [open, setOpen] = useState(false);

  const [loading, setLoading] = useState(false);

  const ref = useRef<HTMLDivElement>(null);

  const cfg = STATUS_CONFIG[milestone.paymentStatus];



  useEffect(() => {

    const handler = (e: MouseEvent) => {

      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);

    };

    document.addEventListener("mousedown", handler);

    return () => document.removeEventListener("mousedown", handler);

  }, []);



  const handleSelect = async (status: MilestonePaymentStatus) => {

    setOpen(false);

    if (status === milestone.paymentStatus) return;

    setLoading(true);

    try {

      const updated = await updateMilestoneStatus(milestone.id, status);

      onChange(updated);

    } catch {

      // silently fail — user can retry

    } finally {

      setLoading(false);

    }

  };



  return (

    <div ref={ref} className="relative">

      <button

        onClick={() => setOpen((o) => !o)}

        disabled={loading}

        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition hover:opacity-80 ${cfg.cls}`}

      >

        {loading ? <Loader2 size={10} className="animate-spin" /> : cfg.icon}

        {cfg.label}

        <ChevronDown size={10} className={`transition-transform ${open ? "rotate-180" : ""}`} />

      </button>



      {open && (

        <div className="absolute left-0 top-full z-30 mt-1 w-44 rounded-xl border border-white/10 bg-[#15171e] py-1 shadow-xl">

          {PAYMENT_STATUSES.map((s) => {

            const sc = STATUS_CONFIG[s];

            return (

              <button

                key={s}

                onClick={() => void handleSelect(s)}

                className={`flex w-full items-center gap-2 px-3 py-2 text-xs transition hover:bg-white/5 ${

                  s === milestone.paymentStatus ? "text-white font-semibold" : "text-gray-400"

                }`}

              >

                <span className={`flex h-5 w-5 items-center justify-center rounded-full border ${sc.cls}`}>

                  {sc.icon}

                </span>

                {sc.label}

              </button>

            );

          })}

        </div>

      )}

    </div>

  );

};



// ── Invoice Status Dropdown Cell ─────────────────────────────────────────────

interface InvoiceStatusDropdownProps {
  milestone: PaymentMilestone;
  onChange: (updated: PaymentMilestone) => void;
}

const InvoiceStatusDropdown: React.FC<InvoiceStatusDropdownProps> = ({ milestone, onChange }) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const status = milestone.invoiceStatus || "NOT_PREPARED";
  const cfg = INVOICE_STATUS_CONFIG[status];

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleSelect = async (newStatus: InvoiceStatus) => {
    setOpen(false);
    if (newStatus === status) return;
    setLoading(true);
    try {
      onChange({ ...milestone, invoiceStatus: newStatus });
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  };

  return (
    <div ref={ref} className="relative mt-1">
      <button
        onClick={() => setOpen((o) => !o)}
        disabled={loading}
        className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium transition hover:opacity-80 ${cfg.cls}`}
      >
        {loading ? <Loader2 size={8} className="animate-spin" /> : cfg.icon}
        {cfg.label}
        <ChevronDown size={8} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-30 mt-1 w-36 rounded-xl border border-white/10 bg-[#15171e] py-1 shadow-xl">
          {INVOICE_STATUSES.map((s) => {
            const sc = INVOICE_STATUS_CONFIG[s];
            return (
              <button
                key={s}
                onClick={() => void handleSelect(s)}
                className={`flex w-full items-center gap-2 px-3 py-1.5 text-[10px] transition hover:bg-white/5 ${
                  s === status ? "text-white font-semibold" : "text-gray-400"
                }`}
              >
                <span className={`flex h-4 w-4 items-center justify-center rounded-full border ${sc.cls}`}>
                  {sc.icon}
                </span>
                {sc.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ── Main Page ──────────────────────────────────────────────────────────────────



const ProjectPaymentDetailPage: React.FC = () => {

  const { projectId } = useParams<{ projectId: string }>();

  const navigate = useNavigate();



  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [milestones, setMilestones] = useState<PaymentMilestone[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderSummaryResponse[]>([]);
  const [selectedPOId, setSelectedPOId] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [invoiceTarget, setInvoiceTarget] = useState<PaymentMilestone | null>(null);
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);

  const load = async () => {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    try {
      const [proj, ms, poPage] = await Promise.all([
        getProjectById(projectId),
        getMilestonesForProject(projectId),
        getPurchaseOrders(0, 100, undefined, undefined, undefined, undefined, undefined, projectId).catch(() => ({ content: [] })),
      ]);
      setProject(proj);
      setMilestones(ms);
      setPurchaseOrders(poPage.content || []);
    } catch {
      setError("Unable to load project payment details.");
    } finally {
      setLoading(false);
    }
  };



  useEffect(() => {

    void load();

  }, [projectId]);



  const handleMilestoneCreated = (m: PaymentMilestone) => {

    setMilestones((ms) => [...ms, m]);

    setShowAddModal(false);

  };



  const handleStatusChange = (updated: PaymentMilestone) => {

    setMilestones((ms) => ms.map((m) => (m.id === updated.id ? updated : m)));

  };



  const handleInvoiceUploaded = (updated: PaymentMilestone) => {

    setMilestones((ms) => ms.map((m) => (m.id === updated.id ? updated : m)));

    setInvoiceTarget(null);

  };



  const handleDelete = async (id: string) => {

    if (!window.confirm("Delete this payment milestone?")) return;

    setDeleteLoading(id);

    try {

      await deleteMilestone(id);

      setMilestones((ms) => ms.filter((m) => m.id !== id));

    } catch {

      // silently handle

    } finally {

      setDeleteLoading(null);

    }

  };



  const handleViewInvoice = async (milestoneId: string) => {

    try {

      const url = await getMilestoneInvoiceFileBlobUrl(milestoneId);

      window.open(url, "_blank");

    } catch {

      alert("Failed to load invoice file.");

    }

  };



  // ── Filtered milestones & derived totals by PO ───────────────────────────
  const selectedPO = purchaseOrders.find((p) => p.id === selectedPOId);

  const displayedMilestones = milestones.filter((m) => {
    if (selectedPOId === "ALL") return true;
    return m.purchaseOrderId === selectedPOId;
  });

  const totalValue = selectedPO
    ? (selectedPO.amount ?? displayedMilestones.reduce((sum, m) => sum + m.amount, 0))
    : (project?.purchaseOrderAmount ?? milestones.reduce((sum, m) => sum + m.amount, 0));

  const totalInvoiced = displayedMilestones.reduce((sum, m) => sum + (m.invoiceAmount ?? 0), 0);

  // Received = sum of milestone amounts whose status is PAID or PARTIALLY_PAID
  const totalReceived = displayedMilestones
    .filter((m) => m.paymentStatus === "PAID" || m.paymentStatus === "PARTIALLY_PAID")
    .reduce((sum, m) => sum + m.amount, 0);

  // Accounting guard: flag when invoiced amount exceeds the contracted project/PO value
  const isOverInvoiced = totalValue > 0 && totalInvoiced > totalValue;

  const overdueMs = displayedMilestones.filter((m) => m.overdue || m.paymentStatus === "OVERDUE");

  const projectCurrency = normalizeCurrencyCode(selectedPO?.currency || project?.purchaseOrderCurrency);



  // ── Loading skeleton ────────────────────────────────────────────────────────

  if (loading) {

    return (

      <DashboardLayout pageTitle="Payment Details">

        <div className="space-y-6">

          <div className="h-8 w-64 animate-pulse rounded-xl bg-white/5" />

          <div className="h-36 animate-pulse rounded-2xl bg-white/5" />

          <div className="h-64 animate-pulse rounded-2xl bg-white/5" />

        </div>

      </DashboardLayout>

    );

  }



  if (error || !project) {

    return (

      <DashboardLayout pageTitle="Payment Details">

        <div className="py-20 text-center">

          <AlertTriangle size={32} className="mx-auto mb-3 text-rose-400" />

          <p className="text-gray-400">{error ?? "Project not found."}</p>

          <button

            onClick={() => navigate("/payment-tracking")}

            className="mt-4 text-sm text-blue-400 hover:underline"

          >

            ← Back to Payment Tracking

          </button>

        </div>

      </DashboardLayout>

    );

  }



  return (

    <DashboardLayout pageTitle={`${project.projectName} · Payments`}>

      <div className="space-y-6">



        {/* ── Back navigation ── */}

        <button

          onClick={() => navigate("/payment-tracking")}

          className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition"

        >

          <ArrowLeft size={14} />

          Payment Tracking

        </button>



        {/* ── Overdue Alert Banner ── */}

        {overdueMs.length > 0 && (

          <div className="flex items-start gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm">

            <AlertCircle size={16} className="mt-0.5 shrink-0 text-rose-400" />

            <div>

              <p className="font-semibold text-rose-300">

                {overdueMs.length} Overdue Milestone{overdueMs.length > 1 ? "s" : ""}

              </p>

              <p className="text-rose-400/80 text-xs mt-0.5">

                {overdueMs.map((m) => m.milestoneName).join(" · ")}

              </p>

            </div>

          </div>

        )}



        {/* ── Project Header Card ── */}

        <div className="rounded-2xl border border-white/5 bg-[#15171e] p-5">

          <div className="flex flex-wrap items-start justify-between gap-4">

            <div>

              <h1 className="text-xl font-bold text-white">{project.projectName}</h1>

              <p className="text-xs text-gray-500 mt-0.5">{project.projectNumber}</p>

            </div>

            <span

              className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wider ${

                project.status === "ACTIVE"

                  ? "border-blue-500/20 bg-blue-500/10 text-blue-400"

                  : "border-gray-500/20 bg-gray-500/10 text-gray-400"

              }`}

            >

              {project.status}

            </span>

          </div>



          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">

            {/* Organisation */}

            <div>

              <p className="text-[10px] uppercase tracking-wider text-gray-600">Organisation</p>

              <p className="text-sm font-medium text-white mt-0.5">

                {project.organizationName ?? "—"}

              </p>

            </div>



            {/* Purchase Order (cross-reference) */}

            <div>

              <p className="text-[10px] uppercase tracking-wider text-gray-600">PO Reference</p>

              <p className="text-sm font-medium text-blue-300 mt-0.5">

                {project.purchaseOrderNumber ?? "—"}

              </p>

            </div>



            {/* Agreement (cross-reference) */}

            <div>

              <p className="text-[10px] uppercase tracking-wider text-gray-600">Agreement</p>

              <p className="text-sm font-medium text-indigo-300 mt-0.5">

                {project.agreementCode ?? "—"}

              </p>

            </div>



            {/* Project Manager */}

            <div>

              <p className="text-[10px] uppercase tracking-wider text-gray-600">Project Manager</p>

              <p className="text-sm font-medium text-white mt-0.5">

                {project.projectManagerName ?? "—"}

              </p>

            </div>

          </div>



          {/* Summary row — 4 cols: Value · Invoiced · Received · Overdue */}

          <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-[#0f1117] p-4 sm:grid-cols-4">

            {/* Contract Value */}

            <div className="text-center">

              <p className="text-xs text-gray-500">Contract Value</p>

              <p className="text-lg font-bold text-white mt-0.5">{fmt(totalValue, projectCurrency)}</p>

            </div>



            {/* Invoiced */}

            <div className="text-center border-white/5 sm:border-x">

              <p className="text-xs text-gray-500">Invoiced</p>

              <p className={`text-lg font-bold mt-0.5 ${isOverInvoiced ? "text-rose-400" : "text-blue-300"}`}>

                {fmt(totalInvoiced, projectCurrency)}

              </p>

              {isOverInvoiced && (

                <span className="inline-flex items-center gap-1 mt-1 rounded-full bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 text-[10px] font-semibold text-rose-400">

                  <AlertCircle size={9} /> Exceeds contract

                </span>

              )}

            </div>



            {/* ── Received (PAID + PARTIALLY_PAID milestones) ── */}

            <div className="text-center border-white/5 sm:border-r">

              <p className="text-xs text-gray-500">Received</p>

              <p className={`text-lg font-bold mt-0.5 ${

                totalReceived > 0 ? "text-emerald-400" : "text-gray-500"

              }`}>

                {fmt(totalReceived, projectCurrency)}

              </p>

              {totalReceived > 0 && (

                <span className="inline-flex items-center gap-1 mt-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">

                  <CheckCircle2 size={9} />

                  {milestones.filter((m) => m.paymentStatus === "PAID" || m.paymentStatus === "PARTIALLY_PAID").length} milestone{milestones.filter((m) => m.paymentStatus === "PAID" || m.paymentStatus === "PARTIALLY_PAID").length !== 1 ? "s" : ""}

                </span>

              )}

            </div>



            {/* Overdue */}

            <div className="text-center">

              <p className="text-xs text-gray-500">Overdue</p>

              <p className={`text-lg font-bold mt-0.5 ${overdueMs.length > 0 ? "text-rose-400" : "text-emerald-400"}`}>

                {overdueMs.length}

              </p>

            </div>

          </div>

        </div>



        {/* ── Purchase Order Switcher Tabs (when project has POs) ── */}
        {purchaseOrders.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 mr-2">
              Purchase Order:
            </span>
            <button
              onClick={() => setSelectedPOId("ALL")}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedPOId === "ALL"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "border border-white/10 bg-[#15171e] text-gray-400 hover:text-white"
              }`}
            >
              All POs ({purchaseOrders.length})
            </button>
            {purchaseOrders.map((po) => (
              <button
                key={po.id}
                onClick={() => setSelectedPOId(po.id)}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  selectedPOId === po.id
                    ? "bg-blue-600 text-white shadow-sm"
                    : "border border-white/10 bg-[#15171e] text-gray-400 hover:text-white"
                }`}
              >
                <span>{po.purchaseOrderNumber}</span>
                <span className="text-[10px] opacity-75">
                  ({fmt(po.amount ?? 0, po.currency)})
                </span>
              </button>
            ))}
          </div>
        )}

        {/* ── Milestone Table ── */}

        <div className="rounded-2xl border border-white/5 bg-[#15171e]">

          {/* Table header */}

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 px-5 py-4">

            <div>

              <h2 className="text-base font-semibold text-white">
                {selectedPO
                  ? `Payment Plan for ${selectedPO.purchaseOrderNumber}`
                  : "Configurable Payment Plan"}
              </h2>

              <p className="text-xs text-gray-500 mt-0.5">

                {displayedMilestones.length} milestone{displayedMilestones.length !== 1 ? "s" : ""} · each linked to a project deliverable

              </p>

            </div>

            <button

              onClick={() => setShowAddModal(true)}

              className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"

            >

              <Plus size={14} />

              Add Payment Milestone

            </button>

          </div>



          {/* Table */}

          <div className="overflow-x-auto">

            <table className="w-full text-sm">

              <thead>

                <tr className="border-b border-white/5 text-left">

                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500">Milestone</th>

                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500">Deliverable</th>

                  <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">Amount</th>

                  <th className="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">Due Date</th>

                  <th className="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">Status</th>

                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500">Invoice</th>

                  <th className="px-5 py-3" />

                </tr>

              </thead>

              <tbody className="divide-y divide-white/[0.03]">

                {displayedMilestones.map((m) => {

                  const isOverdue = m.overdue || m.paymentStatus === "OVERDUE";



                  return (

                    <tr

                      key={m.id}

                      className={`transition-colors hover:bg-white/[0.02] ${

                        isOverdue ? "border-l-2 border-l-rose-500" : ""

                      }`}

                    >

                      {/* Milestone name */}

                      <td className="px-5 py-4">

                        <div className="flex items-center gap-2">

                          {isOverdue && (

                            <AlertCircle size={14} className="shrink-0 text-rose-400" />

                          )}

                          <div>

                            <p className={`font-medium ${isOverdue ? "text-rose-300" : "text-white"}`}>

                              {m.milestoneName}

                            </p>

                            {m.notes && (

                              <p className="text-xs text-gray-500 truncate max-w-[160px]">{m.notes}</p>

                            )}

                          </div>

                        </div>

                      </td>



                      {/* Deliverable */}

                      <td className="px-5 py-4 text-gray-300">

                        {m.deliverableName ?? (

                          <span className="text-gray-600 italic">Not linked</span>

                        )}

                      </td>



                      {/* Amount */}

                      <td className="px-5 py-4 text-right font-medium text-white">

                        {fmt(m.amount, projectCurrency)}

                      </td>



                      {/* Due date */}

                      <td className="px-5 py-4 text-center">

                        {m.dueDate ? (

                          <span className={`text-xs ${isOverdue ? "text-rose-400 font-semibold" : "text-gray-400"}`}>

                            {new Date(m.dueDate).toLocaleDateString("en-GB", {

                              day: "2-digit",

                              month: "short",

                              year: "numeric",

                            })}

                          </span>

                        ) : (

                          <span className="text-gray-600">—</span>

                        )}

                      </td>



                      {/* Status dropdown */}

                      <td className="px-5 py-4 text-center">

                        <StatusDropdown milestone={m} onChange={handleStatusChange} />

                      </td>



                      {/* Invoice info + upload button */}

                      <td className="px-5 py-4">

                        {m.invoiceNumber ? (

                          <div className="space-y-0.5">

                            <p className="text-xs font-semibold text-blue-300">{m.invoiceNumber}</p>

                            <p className="text-xs text-gray-500">

                              {m.invoiceDate

                                ? new Date(m.invoiceDate).toLocaleDateString("en-GB", {

                                    day: "2-digit",

                                    month: "short",

                                    year: "numeric",

                                  })

                                : ""}{" "}

                              · {fmt(m.invoiceAmount, projectCurrency)}

                            </p>

                            {m.invoiceFileName && (

                              <button

                                onClick={() => void handleViewInvoice(m.id)}

                                className="block text-[10px] text-gray-400 hover:text-blue-400 hover:underline truncate max-w-[140px] text-left mt-0.5"

                                title="View/Download Invoice PDF"

                              >

                                📎 {m.invoiceFileName}

                              </button>

                            )}

                            <button

                              onClick={() => setInvoiceTarget(m)}

                              className="text-[10px] text-blue-500 hover:underline block mt-0.5"

                            >

                              Replace

                            </button>

                          </div>

                        ) : (

                          <button

                            onClick={() => setInvoiceTarget(m)}

                            className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-gray-300 transition hover:border-blue-500/40 hover:text-blue-400"

                          >

                            <Upload size={12} />

                            Upload Invoice

                          </button>

                        )}

                      </td>



                      {/* Delete */}

                      <td className="px-5 py-4 text-right">

                        <button

                          onClick={() => void handleDelete(m.id)}

                          disabled={deleteLoading === m.id}

                          className="text-gray-600 transition hover:text-rose-400 disabled:opacity-40"

                          title="Delete milestone"

                        >

                          {deleteLoading === m.id ? (

                            <Loader2 size={14} className="animate-spin" />

                          ) : (

                            <Trash2 size={14} />

                          )}

                        </button>

                      </td>

                    </tr>

                  );

                })}



                {displayedMilestones.length === 0 && (

                  <tr>

                    <td colSpan={7} className="px-5 py-16 text-center text-sm text-gray-500">

                      <FileText size={32} className="mx-auto mb-3 text-gray-700" />

                      No payment milestones yet.{" "}

                      <button

                        onClick={() => setShowAddModal(true)}

                        className="text-blue-400 hover:underline"

                      >

                        Add the first one.

                      </button>

                    </td>

                  </tr>

                )}

              </tbody>



              {/* Footer totals */}

              {displayedMilestones.length > 0 && (

                <tfoot className="border-t border-white/5 bg-[#0f1117]/40">

                  <tr>

                    <td colSpan={2} className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">

                      Totals

                    </td>

                    {/* Amount column — sum of milestone amounts */}

                    <td className="px-5 py-3 text-right font-bold text-white">

                      {fmt(displayedMilestones.reduce((s, m) => s + m.amount, 0), projectCurrency)}

                    </td>

                    {/* Due Date column — empty */}

                    <td />

                    {/* Status column — received count badge */}

                    <td className="px-5 py-4 text-center">

                      {totalReceived > 0 && (

                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">

                          <CheckCircle2 size={9} /> Received: {fmt(totalReceived, projectCurrency)}

                        </span>

                      )}

                    </td>

                    {/* Invoice column — invoiced total + warning */}

                    <td className="px-5 py-3">

                      <span className={`text-xs font-semibold ${isOverInvoiced ? "text-rose-400" : "text-blue-300"}`}>

                        Invoiced: {fmt(totalInvoiced, projectCurrency)}

                      </span>

                      {isOverInvoiced && (

                        <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-rose-500/10 border border-rose-500/20 px-1.5 py-0.5 text-[9px] font-bold text-rose-400">

                          <AlertCircle size={8} /> Over contract

                        </span>

                      )}

                    </td>

                    <td />

                  </tr>

                </tfoot>

              )}

            </table>

          </div>

        </div>

      </div>



      {/* ── Modals ── */}

      {showAddModal && projectId && (

        <AddMilestoneModal

          projectId={projectId}

          purchaseOrderId={selectedPOId !== "ALL" ? selectedPOId : (purchaseOrders.length === 1 ? purchaseOrders[0].id : undefined)}

          currency={projectCurrency}

          onClose={() => setShowAddModal(false)}

          onCreated={handleMilestoneCreated}

        />

      )}



      {invoiceTarget && (

        <InvoiceModal

          milestone={invoiceTarget}

          currency={projectCurrency}

          onClose={() => setInvoiceTarget(null)}

          onUploaded={handleInvoiceUploaded}

        />

      )}

    </DashboardLayout>

  );

};



export default ProjectPaymentDetailPage;



export const PaymentTrackingSection: React.FC<{
  projectId: string;
  purchaseOrderId?: string;
  totalValue: number;
  projectCurrency: string;
}> = ({ projectId, purchaseOrderId, totalValue, projectCurrency }) => {
  const [milestones, setMilestones] = useState<PaymentMilestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [invoiceTarget, setInvoiceTarget] = useState<PaymentMilestone | null>(null);
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId && !purchaseOrderId) return;
    setLoading(true);
    const fetcher = purchaseOrderId
      ? getMilestonesForPurchaseOrder(purchaseOrderId)
      : getMilestonesForProject(projectId);
    fetcher
      .then(setMilestones)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [projectId, purchaseOrderId]);

  const handleMilestoneCreated = (m: PaymentMilestone) => {
    setMilestones((ms) => [...ms, m]);
    setShowAddModal(false);
  };
  const handleStatusChange = (updated: PaymentMilestone) => {
    setMilestones((ms) => ms.map((m) => (m.id === updated.id ? updated : m)));
  };
  const handleInvoiceUploaded = (updated: PaymentMilestone) => {
    setMilestones((ms) => ms.map((m) => (m.id === updated.id ? updated : m)));
    setInvoiceTarget(null);
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this payment milestone?")) return;
    setDeleteLoading(id);
    try {
      await deleteMilestone(id);
      setMilestones((ms) => ms.filter((m) => m.id !== id));
    } catch {
    } finally {
      setDeleteLoading(null);
    }
  };
  const handleViewInvoice = async (milestoneId: string) => {
    try {
      const url = await getMilestoneInvoiceFileBlobUrl(milestoneId);
      window.open(url, "_blank");
    } catch {
      alert("Failed to load invoice file.");
    }
  };

  const totalInvoiced = milestones.reduce((sum, m) => sum + (m.invoiceAmount ?? 0), 0);
  const totalReceived = milestones
    .filter((m) => m.paymentStatus === "PAID" || m.paymentStatus === "PARTIALLY_PAID")
    .reduce((sum, m) => sum + m.amount, 0);
  const isOverInvoiced = totalValue > 0 && totalInvoiced > totalValue;

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-white/5" />;
  }

  return (
    <div className="rounded-2xl border border-white/5 bg-[#15171e]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-white">Configurable Payment Plan</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            {milestones.length} milestone{milestones.length !== 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          <Plus size={14} />
          Add Payment Milestone
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/5 text-left">
              <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500">Milestone</th>
              <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500">Deliverable</th>
              <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">Amount</th>
              <th className="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">Due Date</th>
              <th className="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">Status</th>
              <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500">Invoice</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.03]">
            {milestones.map((m) => {
              const isOverdue = m.overdue || m.paymentStatus === "OVERDUE";
              return (
                <tr key={m.id} className={`transition-colors hover:bg-white/[0.02] ${isOverdue ? "border-l-2 border-l-rose-500" : ""}`}>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      {isOverdue && <AlertCircle size={14} className="shrink-0 text-rose-400" />}
                      <div>
                        <p className={`font-medium ${isOverdue ? "text-rose-300" : "text-white"}`}>{m.milestoneName}</p>
                        {m.notes && <p className="text-xs text-gray-500 truncate max-w-[160px]">{m.notes}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-gray-300">{m.deliverableName ?? <span className="text-gray-600 italic">Not linked</span>}</td>
                  <td className="px-5 py-4 text-right font-medium text-white">{formatCurrency(m.amount, projectCurrency)}</td>
                  <td className="px-5 py-4 text-center">
                    {m.dueDate ? (
                      <span className={`text-xs ${isOverdue ? "text-rose-400 font-semibold" : "text-gray-400"}`}>
                        {new Date(m.dueDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                      </span>
                    ) : <span className="text-gray-600">—</span>}
                  </td>
                  <td className="px-5 py-4 text-center">
                    <StatusDropdown milestone={m} onChange={handleStatusChange} />
                  </td>
                  <td className="px-5 py-4">
                    {m.invoiceNumber ? (
                      <div className="space-y-0.5">
                        <p className="text-xs font-semibold text-blue-300">{m.invoiceNumber}</p>
                        <p className="text-xs text-gray-500">
                          {m.invoiceDate ? new Date(m.invoiceDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : ""} - {formatCurrency(m.invoiceAmount, projectCurrency)}
                        </p>
                        {m.invoiceFileName && (
                          <button onClick={() => void handleViewInvoice(m.id)} className="block text-[10px] text-gray-400 hover:text-blue-400 hover:underline truncate max-w-[140px] text-left mt-0.5" title="View/Download Invoice PDF">
                            📎 {m.invoiceFileName}
                          </button>
                        )}
                        <button onClick={() => setInvoiceTarget(m)} className="text-[10px] text-blue-500 hover:underline block mt-0.5 mb-1">Replace</button>
                        <InvoiceStatusDropdown milestone={m} onChange={handleStatusChange} />
                      </div>
                    ) : (
                      <button onClick={() => setInvoiceTarget(m)} className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-gray-300 transition hover:border-blue-500/40 hover:text-blue-400">
                        <Upload size={12} /> Upload Invoice
                      </button>
                    )}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button onClick={() => void handleDelete(m.id)} disabled={deleteLoading === m.id} className="text-gray-600 transition hover:text-rose-400 disabled:opacity-40" title="Delete milestone">
                      {deleteLoading === m.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                    </button>
                  </td>
                </tr>
              );
            })}
            {milestones.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-16 text-center text-sm text-gray-500">
                  <FileText size={32} className="mx-auto mb-3 text-gray-700" />
                  No payment milestones yet. <button onClick={() => setShowAddModal(true)} className="text-blue-400 hover:underline">Add the first one.</button>
                </td>
              </tr>
            )}
          </tbody>
          {milestones.length > 0 && (
            <tfoot className="border-t border-white/5 bg-[#0f1117]/40">
              <tr>
                <td colSpan={2} className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Totals</td>
                <td className="px-5 py-3 text-right font-bold text-white">{formatCurrency(milestones.reduce((s, m) => s + m.amount, 0), projectCurrency)}</td>
                <td />
                <td className="px-5 py-4 text-center">
                  {totalReceived > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                      <CheckCircle2 size={9} /> Received: {formatCurrency(totalReceived, projectCurrency)}
                    </span>
                  )}
                </td>
                <td className="px-5 py-3">
                  <span className={`text-xs font-semibold ${isOverInvoiced ? "text-rose-400" : "text-blue-300"}`}>
                    Invoiced: {formatCurrency(totalInvoiced, projectCurrency)}
                  </span>
                  {isOverInvoiced && (
                    <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-rose-500/10 border border-rose-500/20 px-1.5 py-0.5 text-[9px] font-bold text-rose-400">
                      <AlertCircle size={8} /> Over contract
                    </span>
                  )}
                </td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {showAddModal && (
        <AddMilestoneModal projectId={projectId} purchaseOrderId={purchaseOrderId} currency={projectCurrency} onClose={() => setShowAddModal(false)} onCreated={handleMilestoneCreated} />
      )}
      {invoiceTarget && (
        <InvoiceModal milestone={invoiceTarget} currency={projectCurrency} onClose={() => setInvoiceTarget(null)} onUploaded={handleInvoiceUploaded} />
      )}
    </div>
  );
};
