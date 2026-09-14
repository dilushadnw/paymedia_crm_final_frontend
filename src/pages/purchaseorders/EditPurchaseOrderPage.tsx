import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, Save } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  getPurchaseOrderById,
  updatePurchaseOrder,
  type PurchaseOrderUpdateRequest,
} from "../../services/purchaseOrderService";

const EditPurchaseOrderPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    title: "",
    description: "",
    amount: "",
    currency: "USD",
    issueDate: "",
    expiryDate: "",
    receivedDate: "",
    customerRemarks: "",
    internalRemarks: "",
  });

  // Load existing PO
  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getPurchaseOrderById(id)
      .then((po) => {
        setForm({
          title:           po.title          ?? "",
          description:     po.description    ?? "",
          amount:          po.amount != null ? String(po.amount) : "",
          currency:        po.currency       ?? "USD",
          issueDate:       po.issueDate      ?? "",
          expiryDate:      po.expiryDate     ?? "",
          receivedDate:    po.receivedDate   ?? "",
          customerRemarks: po.customerRemarks ?? "",
          internalRemarks: po.internalRemarks ?? "",
        });
      })
      .catch(() => setError("Failed to load purchase order."))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.title.trim()) {
      setError("Title is required.");
      return;
    }
    if (form.amount && Number(form.amount) <= 0) {
      setError("Amount must be greater than zero.");
      return;
    }
    if (form.issueDate && form.expiryDate && form.expiryDate < form.issueDate) {
      setError("Expiry date cannot be before issue date.");
      return;
    }

    setSubmitting(true);
    setError(null);

    const payload: PurchaseOrderUpdateRequest = {
      title:           form.title.trim()           || undefined,
      description:     form.description.trim()     || undefined,
      amount:          form.amount ? Number(form.amount) : undefined,
      currency:        form.currency               || undefined,
      issueDate:       form.issueDate              || undefined,
      expiryDate:      form.expiryDate             || undefined,
      receivedDate:    form.receivedDate           || undefined,
      customerRemarks: form.customerRemarks.trim() || undefined,
      internalRemarks: form.internalRemarks.trim() || undefined,
    };

    try {
      await updatePurchaseOrder(id!, payload);
      navigate(`/purchase-orders/${id}`);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to update purchase order.");
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout pageTitle="Edit Purchase Order">
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#2563eb] border-t-transparent" />
        </div>
      </DashboardLayout>
    );
  }

  if (error && !form.title) {
    return (
      <DashboardLayout pageTitle="Edit Purchase Order">
        <div className="py-20 text-center">
          <p className="text-rose-400">{error}</p>
          <button
            onClick={() => navigate("/purchase-orders")}
            className="mt-4 text-sm text-[#60a5fa] hover:underline"
          >
            Back to Purchase Orders
          </button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout pageTitle="Edit Purchase Order">
      <div className="mx-auto max-w-3xl">

        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => navigate(`/purchase-orders/${id}`)}
            className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition mb-4"
          >
            <ArrowLeft size={15} />
            Back to Purchase Order
          </button>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#60a5fa]">Edit</p>
          <h1 className="mt-2 text-2xl font-bold text-white">Edit Purchase Order</h1>
          <p className="mt-1 text-sm text-gray-400">
            Update the details of this purchase order.
          </p>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        <form
          id="form-edit-po"
          onSubmit={handleSubmit}
          className="rounded-2xl border border-white/5 bg-[#15171e] p-6 shadow-2xl shadow-black/20"
        >
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

            {/* Title */}
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-gray-300">
                PO Title <span className="text-rose-400">*</span>
              </label>
              <input
                id="input-edit-po-title"
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Purchase Order for Service Agreement"
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white placeholder-gray-600 outline-none transition focus:border-[#2563eb]"
              />
            </div>

            {/* Amount */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">Amount</label>
              <input
                id="input-edit-po-amount"
                type="number"
                min="0.01"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="0.00"
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white placeholder-gray-600 outline-none transition focus:border-[#2563eb]"
              />
            </div>

            {/* Currency */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">Currency</label>
              <select
                id="select-edit-po-currency"
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white outline-none transition focus:border-[#2563eb]"
              >
                {["USD", "EUR", "GBP", "AUD", "CAD", "SGD", "AED", "LKR"].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Issue Date */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">Issue Date</label>
              <input
                id="input-edit-po-issue-date"
                type="date"
                value={form.issueDate}
                onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white outline-none transition focus:border-[#2563eb]"
              />
            </div>

            {/* Expiry Date */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">Expiry Date</label>
              <input
                id="input-edit-po-expiry-date"
                type="date"
                value={form.expiryDate}
                onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white outline-none transition focus:border-[#2563eb]"
              />
            </div>

            {/* Received Date */}
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-gray-300">Received Date</label>
              <input
                id="input-edit-po-received-date"
                type="date"
                value={form.receivedDate}
                onChange={(e) => setForm({ ...form, receivedDate: e.target.value })}
                className="w-full rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white outline-none transition focus:border-[#2563eb]"
              />
            </div>

            {/* Description */}
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-gray-300">Description</label>
              <textarea
                id="textarea-edit-po-description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={3}
                placeholder="Brief description of this purchase order..."
                className="w-full resize-none rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white placeholder-gray-600 outline-none transition focus:border-[#2563eb]"
              />
            </div>

            {/* Customer Remarks */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">Customer Remarks</label>
              <textarea
                id="textarea-edit-po-customer-remarks"
                value={form.customerRemarks}
                onChange={(e) => setForm({ ...form, customerRemarks: e.target.value })}
                rows={3}
                placeholder="Notes from the customer..."
                className="w-full resize-none rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white placeholder-gray-600 outline-none transition focus:border-[#2563eb]"
              />
            </div>

            {/* Internal Remarks */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-300">Internal Remarks</label>
              <textarea
                id="textarea-edit-po-internal-remarks"
                value={form.internalRemarks}
                onChange={(e) => setForm({ ...form, internalRemarks: e.target.value })}
                rows={3}
                placeholder="Internal team notes..."
                className="w-full resize-none rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3 text-sm text-white placeholder-gray-600 outline-none transition focus:border-[#2563eb]"
              />
            </div>
          </div>

          {/* Submit */}
          <div className="mt-8 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate(`/purchase-orders/${id}`)}
              className="rounded-xl border border-white/10 px-5 py-2.5 text-sm font-semibold text-gray-300 transition hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              id="btn-save-po"
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563eb] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <Save size={15} />
              )}
              {submitting ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default EditPurchaseOrderPage;
