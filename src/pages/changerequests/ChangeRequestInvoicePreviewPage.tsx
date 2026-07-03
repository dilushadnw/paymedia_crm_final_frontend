import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Send } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { getChangeRequest, type ChangeRequest } from "../../services/changeRequestService";
import { dispatchInvoice } from "../../services/billingService";

const currency = (value?: number) => new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR", maximumFractionDigits: 2 }).format(value ?? 0);

const ChangeRequestInvoicePreviewPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<ChangeRequest | null>(null);
  const [memo, setMemo] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    getChangeRequest(id).then((data) => { setItem(data); setMemo(data.invoiceRevisions[0]?.previewNote ?? ""); }).catch(() => setToast("Unable to load invoice preview."));
  }, [id]);

  const revision = item?.invoiceRevisions?.[0];
  const subtotal = revision?.revisedTotal ?? item?.impact?.financialDelta ?? 0;
  const totals = useMemo(() => {
    const tax = Math.max(0, subtotal) * 0.15;
    return { subtotal, tax, nbt: Math.max(0, subtotal) * 0.02, total: subtotal + tax + Math.max(0, subtotal) * 0.02 };
  }, [subtotal]);

  const dispatch = async () => {
    if (!revision?.revisedInvoiceId) {
      setToast("Approve the change request first to generate a revised invoice.");
      return;
    }
    try {
      await dispatchInvoice(revision.revisedInvoiceId);
      setToast("Revised invoice dispatched to the client portal.");
    } catch (error: any) {
      setToast(error?.response?.data?.message ?? "Failed to dispatch revised invoice.");
    }
  };

  return (
    <DashboardLayout pageTitle="Updated Invoice Preview">
      <div className="mx-auto grid max-w-6xl gap-5 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div>
          <Link to={`/change-requests/${id}`} className="text-sm text-teal-300">Back to change request</Link>
          <h1 className="mt-2 text-2xl font-bold text-white">Invoice Preview</h1>
          <div className="mt-5 rounded-xl border border-white/10 bg-[#eef4ff] p-6 text-slate-900">
            <div className="rounded-lg bg-white p-8 shadow-sm">
              <div className="mb-8 flex justify-between">
                <div><p className="text-2xl font-bold text-teal-700">PayMedia</p><p className="text-sm text-slate-500">128 Enterprise Way</p><p className="text-sm text-slate-500">Financial District</p></div>
                <div className="text-right"><p className="text-2xl font-bold">INVOICE</p><p className="text-sm text-slate-500">{revision?.revisedInvoiceNumber ?? "Draft revised preview"}</p></div>
              </div>
              <div className="mb-8 grid grid-cols-2 gap-6 text-sm">
                <div><p className="text-xs font-bold uppercase text-slate-400">Billed To</p><p className="mt-1 font-bold">{item?.organizationName ?? "Client"}</p><p className="text-slate-500">{item?.projectName}</p></div>
                <div className="text-right"><p className="text-xs font-bold uppercase text-slate-400">Change Request</p><p className="mt-1 font-bold">{item?.requestNumber}</p><p className="text-slate-500">{item?.status.replaceAll("_", " ")}</p></div>
              </div>
              <table className="w-full text-sm">
                <thead className="bg-slate-100 text-xs uppercase text-slate-500"><tr><th className="px-2 py-2 text-left">Milestone / Description</th><th className="px-2 py-2 text-right">Qty</th><th className="px-2 py-2 text-right">Unit Price</th><th className="px-2 py-2 text-right">Amount</th></tr></thead>
                <tbody><tr className="border-b border-slate-100"><td className="px-2 py-4">{item?.title ?? "Approved financial change"}</td><td className="px-2 py-4 text-right">1</td><td className="px-2 py-4 text-right">{currency(subtotal)}</td><td className="px-2 py-4 text-right">{currency(subtotal)}</td></tr></tbody>
              </table>
              <div className="ml-auto mt-6 w-64 space-y-2 text-sm">
                <div className="flex justify-between"><span>Subtotal</span><span>{currency(totals.subtotal)}</span></div>
                <div className="flex justify-between"><span>VAT (15%)</span><span>{currency(totals.tax)}</span></div>
                <div className="flex justify-between"><span>NBT (2%)</span><span>{currency(totals.nbt)}</span></div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-lg font-bold text-teal-700"><span>Total Due</span><span>{currency(totals.total)}</span></div>
              </div>
              <p className="mt-10 text-center text-xs text-slate-400">Preview reflects approved change request financial impact before dispatch.</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#15171e] p-5">
          <h2 className="text-lg font-bold text-white">Billing Workbench</h2>
          <p className="mt-1 text-sm text-gray-400">Verify revised invoice metadata before dispatching to the client portal.</p>
          <Field label="Billing Cycle Start"><input className="input" type="date" /></Field>
          <Field label="Billing Cycle End"><input className="input" type="date" /></Field>
          <Field label="Payment Due Date"><input className="input" type="date" /></Field>
          <Field label="Internal Memo"><textarea className="input min-h-28 resize-none" value={memo} onChange={(e) => setMemo(e.target.value)} /></Field>
          <div className="mt-8 flex justify-end border-t border-white/10 pt-4"><button onClick={dispatch} className="btn-primary">Approve & Dispatch Invoice <Send size={15} /></button></div>
        </div>
      </div>
      {toast && <div className="fixed bottom-6 right-6 rounded-lg border border-teal-500/30 bg-teal-500/10 px-4 py-3 text-sm font-semibold text-teal-200">{toast}</div>}
    </DashboardLayout>
  );
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => <label className="mt-5 block"><span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</span>{children}</label>;

export default ChangeRequestInvoicePreviewPage;
