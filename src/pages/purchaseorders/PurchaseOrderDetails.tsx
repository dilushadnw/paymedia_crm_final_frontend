import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle,
  ChevronDown,
  ClipboardList,
  CloudUpload,
  CreditCard,
  Download,
  Edit,
  Eye,
  FileText,
  Lock,
  Printer,
  Share2,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { usePermissions } from "../../hooks/usePermissions";
import {
  deletePurchaseOrder,
  getPurchaseOrderById,
  getPurchaseOrderFileBlobUrl,
  updatePurchaseOrderStatus,
  uploadPurchaseOrderFile,
  type PurchaseOrderResponse,
  type PurchaseOrderStatus,
} from "../../services/purchaseOrderService";
import { PaymentTrackingSection } from "../payment/ProjectPaymentDetailPage";

// ── Helpers ───────────────────────────────────────────────────────────────────

const formatDate = (value?: string) => {
  if (!value) return "—";
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const formatCurrency = (amount?: number, currency?: string) => {
  if (amount == null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency ?? "USD",
    minimumFractionDigits: 2,
  }).format(amount);
};

const daysUntil = (date?: string) => {
  if (!date) return null;
  const end = new Date(`${date}T00:00:00`);
  const now = new Date();
  return Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
};

// ── Status Config ─────────────────────────────────────────────────────────────

type StatusConfig = {
  label: string;
  dot: string;
  bg: string;
  text: string;
  border: string;
};

const STATUS_CONFIG: Record<PurchaseOrderStatus, StatusConfig> = {
  DRAFT:        { label: "Draft",        dot: "bg-slate-400",   bg: "bg-slate-500/10",   text: "text-slate-300",  border: "border-slate-500/20" },
  RECEIVED:     { label: "Received",     dot: "bg-blue-400",    bg: "bg-blue-500/10",    text: "text-blue-300",   border: "border-blue-500/20" },
  UNDER_REVIEW: { label: "Under Review", dot: "bg-amber-400",   bg: "bg-amber-500/10",   text: "text-amber-300",  border: "border-amber-500/20" },
  APPROVED:     { label: "Approved",     dot: "bg-blue-400", bg: "bg-blue-500/10", text: "text-blue-300",border: "border-blue-500/20" },
  REJECTED:     { label: "Rejected",     dot: "bg-rose-400",    bg: "bg-rose-500/10",    text: "text-rose-300",   border: "border-rose-500/20" },
  EXPIRED:      { label: "Expired",      dot: "bg-orange-400",  bg: "bg-orange-500/10",  text: "text-orange-300", border: "border-orange-500/20" },
  CONVERTED:    { label: "Converted",    dot: "bg-violet-400",  bg: "bg-violet-500/10",  text: "text-violet-300", border: "border-violet-500/20" },
};

// Statuses the user can transition to (linear workflow)
const STATUS_TRANSITIONS: Partial<Record<PurchaseOrderStatus, PurchaseOrderStatus[]>> = {
  DRAFT:        ["RECEIVED", "REJECTED"],
  RECEIVED:     ["UNDER_REVIEW", "REJECTED"],
  UNDER_REVIEW: ["APPROVED", "REJECTED"],
  APPROVED:     ["REJECTED"],
};

// ── Toast ─────────────────────────────────────────────────────────────────────

const Toast: React.FC<{ message: string; type: "success" | "error" | "info" }> = ({ message, type }) => {
  const colors = {
    success: "bg-blue-500/10 border-blue-500/30 text-blue-300",
    error:   "bg-rose-500/10 border-rose-500/30 text-rose-300",
    info:    "bg-blue-500/10 border-blue-500/30 text-blue-300",
  };
  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm font-semibold shadow-2xl ${colors[type]}`}>
      <Check size={16} />
      {message}
    </div>
  );
};

// ── Status Dropdown ───────────────────────────────────────────────────────────

const StatusMenu: React.FC<{
  current: PurchaseOrderStatus;
  onUpdate: (s: PurchaseOrderStatus) => void;
  saving: boolean;
}> = ({ current, onUpdate, saving }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const transitions = STATUS_TRANSITIONS[current] ?? [];

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  if (transitions.length === 0) return null;

  return (
    <div ref={ref} className="relative">
      <button
        id="btn-update-status"
        onClick={() => setOpen((v) => !v)}
        disabled={saving}
        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1e2028] border border-white/10 text-white hover:bg-white/5 text-sm font-semibold transition disabled:opacity-50"
      >
        Update Status
        <ChevronDown size={16} className={`text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-30 bg-[#1e2028] border border-white/10 rounded-xl shadow-2xl py-1 w-52">
          {transitions.map((s) => {
            const cfg = STATUS_CONFIG[s];
            return (
              <button
                key={s}
                id={`btn-set-status-${s.toLowerCase()}`}
                onClick={() => { onUpdate(s); setOpen(false); }}
                className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-2.5 ${cfg.text} hover:bg-white/5 transition`}
              >
                <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                {cfg.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ── Main Component ────────────────────────────────────────────────────────────

const PurchaseOrderDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { hasAnyPermission, isAdmin } = usePermissions();

  // Can this user perform write actions on POs?
  const canEdit   = isAdmin() || hasAnyPermission(["PURCHASE_ORDER_UPDATE", "MANAGE_PURCHASE_ORDERS"]);
  const canUpload = isAdmin() || hasAnyPermission(["PURCHASE_ORDER_UPLOAD",  "MANAGE_PURCHASE_ORDERS"]);
  const canDelete = isAdmin() || hasAnyPermission(["PURCHASE_ORDER_DELETE",  "MANAGE_PURCHASE_ORDERS"]);
  const isViewOnly = !canEdit && !canUpload && !canDelete;

  const [po, setPo] = useState<PurchaseOrderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState(false);

  // Upload state
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // ── Load PO ──────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getPurchaseOrderById(id)
      .then(setPo)
      .catch(() => setError("Failed to load purchase order details."))
      .finally(() => setLoading(false));
  }, [id]);

  // ── Load PDF ─────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!po?.poFilePath) return;
    let active = true;
    setPdfLoading(true);
    getPurchaseOrderFileBlobUrl(po.id)
      .then((url) => {
        if (active) { setPdfBlobUrl(url); setPdfError(false); }
        else URL.revokeObjectURL(url);
      })
      .catch(() => { if (active) setPdfError(true); })
      .finally(() => { if (active) setPdfLoading(false); });

    return () => {
      active = false;
      if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
    };
  }, [po?.poFilePath]);

  // ── Status Update ─────────────────────────────────────────────────────────

  const handleStatusUpdate = useCallback(async (status: PurchaseOrderStatus) => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await updatePurchaseOrderStatus(id, status);
      setPo(updated);
      showToast(`Status updated to ${STATUS_CONFIG[status].label}`, "success");
    } catch {
      showToast("Failed to update status.", "error");
    } finally {
      setSaving(false);
    }
  }, [id]);

  // ── File Upload ───────────────────────────────────────────────────────────

  const handleFileUpload = useCallback(async (file: File) => {
    if (!id || !po) return;
    if (!file.type.includes("pdf")) {
      showToast("Only PDF files are accepted.", "error");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      showToast("File must be smaller than 25 MB.", "error");
      return;
    }
    setUploading(true);
    try {
      const updated = await uploadPurchaseOrderFile(id, file);
      setPo(updated);
      // Reload PDF
      if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
      const url = await getPurchaseOrderFileBlobUrl(id);
      setPdfBlobUrl(url);
      setPdfError(false);
      showToast("PDF uploaded successfully.", "success");
    } catch {
      showToast("Failed to upload file.", "error");
    } finally {
      setUploading(false);
    }
  }, [id, po, pdfBlobUrl]);

  // ── Convert to Agreement ─────────────────────────────────────────────────

  // ── Delete ────────────────────────────────────────────────────────────────

  const handleDelete = useCallback(async () => {
    if (!id) return;
    const confirmed = window.confirm("Delete this Purchase Order? This cannot be undone.");
    if (!confirmed) return;
    setSaving(true);
    try {
      await deletePurchaseOrder(id);
      showToast("Purchase Order deleted.", "info");
      setTimeout(() => navigate("/purchase-orders"), 800);
    } catch (err: any) {
      showToast(err?.response?.data?.message ?? "Failed to delete.", "error");
      setSaving(false);
    }
  }, [id, navigate]);

  // ── Render states ─────────────────────────────────────────────────────────

  if (loading) {
    return (
      <DashboardLayout pageTitle="Purchase Order Detail">
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#2563eb] border-t-transparent" />
        </div>
      </DashboardLayout>
    );
  }

  if (error || !po) {
    return (
      <DashboardLayout pageTitle="Purchase Order Detail">
        <div className="py-20 text-center">
          <AlertTriangle size={32} className="mx-auto mb-3 text-rose-400" />
          <p className="text-gray-400">{error ?? "Purchase Order not found."}</p>
          <button
            onClick={() => navigate("/purchase-orders")}
            className="mt-4 text-sm text-[#60a5fa] hover:underline"
          >
            ← Back to Purchase Orders
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const statusCfg = STATUS_CONFIG[po.status] ?? STATUS_CONFIG.DRAFT;
  const remainingDays = daysUntil(po.expiryDate);
  const isConverted = po.status === "CONVERTED";
  const isApproved  = po.status === "APPROVED";

  return (
    <DashboardLayout pageTitle="Purchase Order Detail">
      <div className="space-y-5">

        {/* ── Breadcrumb ───────────────────────────────────────────────────── */}
        <button
          onClick={() => navigate("/purchase-orders")}
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition"
        >
          <ArrowLeft size={15} />
          Back to Purchase Orders
        </button>

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="flex flex-col gap-4 border-b border-white/5 pb-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="hidden rounded-xl bg-[#2563eb]/10 p-3 text-[#2563eb] sm:flex">
              <ClipboardList size={24} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-white">
                  {po.purchaseOrderNumber}
                </h1>
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${statusCfg.dot}`} />
                  {statusCfg.label}
                </span>
              </div>
              <p className="mt-1 text-sm text-gray-300 font-medium">{po.title}</p>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-400">
                {po.organizationName && <span>🏢 {po.organizationName}</span>}
                {po.projectName ? <span>📁 {po.projectName}</span> : po.opportunityName ? <span>🎯 {po.opportunityName}</span> : null}
                {remainingDays !== null && po.status !== "CONVERTED" && po.status !== "EXPIRED" && (
                  <span className={`inline-flex items-center gap-1 ${remainingDays < 7 ? "text-rose-400" : remainingDays < 30 ? "text-amber-400" : ""}`}>
                    <CalendarClock size={13} />
                    {remainingDays >= 0
                      ? `Expires in ${remainingDays} day${remainingDays === 1 ? "" : "s"}`
                      : `Expired ${Math.abs(remainingDays)} day${Math.abs(remainingDays) === 1 ? "" : "s"} ago`}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-3">

            {/* View-Only badge */}
            {isViewOnly && (
              <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400 text-xs font-semibold">
                <Eye size={13} />
                View Only
              </span>
            )}

            {/* Edit — requires PURCHASE_ORDER_UPDATE */}
            {canEdit && !isConverted && (
              <button
                id="btn-edit-po"
                onClick={() => navigate(`/purchase-orders/${id}/edit`)}
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-gray-300 transition hover:bg-white/5"
              >
                <Edit size={15} />
                Edit
              </button>
            )}

            {/* Upload PDF — requires PURCHASE_ORDER_UPLOAD */}
            {canUpload && !isConverted && (
              <button
                id="btn-upload-pdf"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-gray-300 transition hover:bg-white/5 disabled:opacity-50"
              >
                {uploading ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-400 border-t-transparent" /> : <Upload size={15} />}
                {uploading ? "Uploading..." : "Upload PDF"}
              </button>
            )}
            <input
              ref={inputRef}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileUpload(f); }}
            />

            {/* Status update — requires edit permission */}
            {canEdit && !isConverted && (
              <StatusMenu current={po.status} onUpdate={handleStatusUpdate} saving={saving} />
            )}

            {/* Open Payment Tracking — visible to all who can view */}
            {isApproved && !isConverted && (
              <button
                id="btn-open-payment-tracking"
                onClick={() => navigate(po.projectId ? `/payment-tracking/${po.projectId}` : "/payment-tracking")}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2563eb] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#1d4ed8] disabled:opacity-50 shadow-lg shadow-blue-900/30"
              >
                <CreditCard size={15} />
                Open Payment Tracking
              </button>
            )}

            {/* Delete — requires PURCHASE_ORDER_DELETE */}
            {canDelete && !isConverted && (
              <button
                id="btn-delete-po"
                onClick={handleDelete}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 px-4 py-2.5 text-sm font-semibold text-rose-400 transition hover:bg-rose-500/10 disabled:opacity-50"
              >
                <Trash2 size={15} />
                Delete
              </button>
            )}
          </div>
        </div>

        {/* ── Converted Banner ─────────────────────────────────────────────── */}
        {isConverted && po.convertedAgreementId && (
          <div className="flex items-center justify-between rounded-xl border border-violet-500/20 bg-violet-500/10 px-4 py-3">
            <div className="flex items-center gap-2 text-sm text-violet-300">
              <CheckCircle size={16} />
              This Purchase Order has been converted to an Agreement.
            </div>
            <button
              onClick={() => navigate(`/agreements/${po.convertedAgreementId}`)}
              className="text-sm font-semibold text-violet-400 hover:underline"
            >
              View Agreement →
            </button>
          </div>
        )}

        {/* ── Meta Grid ────────────────────────────────────────────────────── */}
        <div className="grid gap-3 rounded-2xl border border-white/5 bg-[#15171e] p-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetaField label="Amount" value={formatCurrency(po.amount, po.currency)} highlight />
          <MetaField label="Currency" value={po.currency ?? "—"} />
          <MetaField label="Issue Date" value={formatDate(po.issueDate)} />
          <MetaField label="Expiry Date" value={formatDate(po.expiryDate)} />
          <MetaField label="Received Date" value={formatDate(po.receivedDate)} />
          <MetaField label="Organization" value={po.organizationName ?? "—"} />
          {po.projectId ? (
            <MetaField label="Project" value={po.projectName ?? "—"} />
          ) : (
            <MetaField label="Opportunity" value={po.opportunityName ?? "—"} />
          )}
          <MetaField label="Source Proposal" value={po.proposalCode ?? "—"} />
          {po.approvedByName && <MetaField label="Approved By" value={po.approvedByName} />}
          {po.approvedDate && <MetaField label="Approved Date" value={formatDate(po.approvedDate)} />}
        </div>

        {/* ── Remarks ──────────────────────────────────────────────────────── */}
        {(po.customerRemarks || po.internalRemarks) && (
          <div className="grid gap-3 sm:grid-cols-2">
            {po.customerRemarks && (
              <div className="rounded-xl border border-white/5 bg-[#15171e] p-4">
                <p className="mb-1 text-xs font-bold uppercase tracking-widest text-gray-500">Customer Remarks</p>
                <p className="text-sm text-gray-300">{po.customerRemarks}</p>
              </div>
            )}
            {po.internalRemarks && (
              <div className="rounded-xl border border-white/5 bg-[#15171e] p-4">
                <p className="mb-1 text-xs font-bold uppercase tracking-widest text-gray-500">Internal Remarks</p>
                <p className="text-sm text-gray-300">{po.internalRemarks}</p>
              </div>
            )}
          </div>
        )}

        {/* ── Payment Tracking Section ───────────────────────────────────────── */}
        {po.projectId && !isConverted && (
          <div className="mt-8 mb-8">
            <PaymentTrackingSection
              projectId={po.projectId}
              purchaseOrderId={po.id}
              totalValue={po.amount}
              projectCurrency={po.currency || "USD"}
            />
          </div>
        )}

        {/* ── PDF Viewer ───────────────────────────────────────────────────── */}
        <div className="overflow-hidden rounded-2xl border border-white/5 bg-[#15171e]">
          {/* PDF toolbar */}
          <div className="flex items-center justify-between border-b border-white/5 bg-[#1e2028] px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-300">
              <FileText size={16} className="text-[#60a5fa]" />
              {po.poFileName ?? "Purchase Order Document"}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => window.print()}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-white/5 hover:text-white"
                title="Print"
              >
                <Printer size={17} />
              </button>
              {pdfBlobUrl && (
                <>
                  <a
                    href={pdfBlobUrl}
                    download={po.poFileName ?? "purchase-order.pdf"}
                    className="rounded-lg p-2 text-gray-400 transition hover:bg-white/5 hover:text-white"
                    title="Download"
                  >
                    <Download size={17} />
                  </a>
                  <a
                    href={pdfBlobUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg p-2 text-gray-400 transition hover:bg-white/5 hover:text-white"
                    title="Open in new tab"
                  >
                    <Share2 size={17} />
                  </a>
                </>
              )}
            </div>
          </div>

          {/* PDF body */}
          <div className="min-h-[600px] bg-[#0f1117]">
            {pdfLoading ? (
              <div className="flex min-h-[600px] items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#2563eb] border-t-transparent" />
              </div>
            ) : pdfBlobUrl && !pdfError ? (
              <iframe src={pdfBlobUrl} title="Purchase Order PDF" className="h-[650px] w-full border-0" />
            ) : (
              /* Drop zone when no file */
              <div
                onDragOver={(e) => { if (!canUpload || isConverted) return; e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); if (!canUpload || isConverted) return; const f = e.dataTransfer.files[0]; if (f) handleFileUpload(f); }}
                onClick={() => canUpload && !isConverted && inputRef.current?.click()}
                className={`flex min-h-[600px] flex-col items-center justify-center p-10 text-center transition ${
                  canUpload && !isConverted ? "cursor-pointer" : "cursor-default"
                } ${dragging ? "bg-[#2563eb]/5" : ""}`}
              >
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
                  {pdfError ? (
                    <XCircle size={32} className="text-rose-500" />
                  ) : isViewOnly ? (
                    <Lock size={32} className="text-gray-600" />
                  ) : (
                    <CloudUpload size={32} className="text-gray-500" />
                  )}
                </div>
                <p className="font-semibold text-white">
                  {pdfError ? "Failed to load PDF" : "No PDF Document Attached"}
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  {isViewOnly
                    ? "You have view-only access. Contact an admin to upload a document."
                    : pdfError
                    ? "Try uploading the file again."
                    : !isConverted
                    ? "Click or drag & drop a PDF file here to attach it."
                    : ""}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* ── Audit Info ───────────────────────────────────────────────────── */}
        <div className="flex flex-wrap gap-4 text-xs text-gray-500 pt-1">
          <span>Created {new Date(po.createdAt).toLocaleString()}</span>
          <span>Last updated {new Date(po.updatedAt).toLocaleString()}</span>
        </div>

      </div>

      {toast && <Toast message={toast.message} type={toast.type} />}
    </DashboardLayout>
  );
};

// ── Meta Field ────────────────────────────────────────────────────────────────

const MetaField: React.FC<{ label: string; value: string; highlight?: boolean }> = ({ label, value, highlight }) => (
  <div>
    <p className="text-xs uppercase tracking-widest text-gray-500">{label}</p>
    <p className={`mt-1 font-semibold ${highlight ? "text-[#60a5fa] text-lg" : "text-white"}`}>{value}</p>
  </div>
);

export default PurchaseOrderDetails;
