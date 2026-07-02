import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Banknote,
  CheckCircle2,
  Download,
  FilePlus2,
  FileText,
  Receipt,
  Search,
  Send,
  ShieldCheck,
  Upload,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { getProjects, type ProjectSummaryResponse } from "../../services/projectLifecycleService";
import { getPurchaseOrderById } from "../../services/purchaseOrderService";
import {
  createBillingRecord,
  dispatchInvoice,
  generateInvoice,
  getBillingRecords,
  getFinancialSummary,
  getInvoicePayments,
  getInvoices,
  reconcilePayment,
  recordPayment,
  uploadPaymentProof,
  type BillingFrequency,
  type BillingRecord,
  type FinancialSummary,
  type Invoice,
  type Payment,
} from "../../services/billingService";

type Tab = "new" | "tracker" | "workbench" | "reconcile";
type Toast = { message: string; type: "success" | "error" };

const currency = (value?: number, code = "LKR") =>
  new Intl.NumberFormat("en-LK", { style: "currency", currency: code, maximumFractionDigits: 2 }).format(value ?? 0);

const today = () => new Date().toISOString().slice(0, 10);

const addDays = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

const BillingModulePage: React.FC = () => {
  const [params] = useSearchParams();
  const [tab, setTab] = useState<Tab>(params.get("tab") === "tracker" ? "tracker" : "new");
  const [projects, setProjects] = useState<ProjectSummaryResponse[]>([]);
  const [records, setRecords] = useState<BillingRecord[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [summary, setSummary] = useState<FinancialSummary | null>(null);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [recordForm, setRecordForm] = useState({
    projectId: "",
    poReferenceNumber: "",
    poValue: "",
    totalProjectAmount: "",
    advancePayment: "",
    currency: "LKR",
    startDate: today(),
    endDate: "",
    billingFrequency: "MONTHLY" as BillingFrequency,
    projectManagerName: "",
  });

  const [invoiceForm, setInvoiceForm] = useState({
    billingRecordId: "",
    billingCycleStart: today(),
    billingCycleEnd: addDays(30),
    dueDate: addDays(15),
    discountAmount: 0,
    taxRate: 15,
    internalMemo: "",
    itemDescription: "Project milestone billing",
    quantity: 1,
    unitPrice: 0,
  });

  const [paymentForm, setPaymentForm] = useState({
    invoiceId: "",
    payerName: "",
    bankReference: "",
    amount: 0,
    paymentDate: today(),
  });

  const selectedInvoice = useMemo(
    () => invoices.find((invoice) => invoice.id === (selectedInvoiceId || paymentForm.invoiceId)),
    [invoices, selectedInvoiceId, paymentForm.invoiceId]
  );

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const refresh = async () => {
    setLoading(true);
    try {
      const [projectPage, recordPage, invoicePage, financialSummary] = await Promise.all([
        getProjects(0, 500),
        getBillingRecords(page, 10, search),
        getInvoices(0, 50),
        getFinancialSummary(),
      ]);
      setProjects(projectPage.content ?? []);
      setRecords(recordPage.content ?? []);
      setInvoices(invoicePage.content ?? []);
      setSummary(financialSummary);
      const defaultInvoice = selectedInvoiceId || invoicePage.content?.[0]?.id || "";
      setSelectedInvoiceId(defaultInvoice);
      setPaymentForm((current) => ({ ...current, invoiceId: current.invoiceId || defaultInvoice }));
    } catch {
      showToast("Unable to load billing data.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, [page]);

  useEffect(() => {
    const purchaseOrderId = params.get("purchaseOrderId");
    if (!purchaseOrderId) return;
    getPurchaseOrderById(purchaseOrderId)
      .then((po) => {
        setRecordForm((current) => ({
          ...current,
          poReferenceNumber: po.purchaseOrderNumber,
          poValue: po.amount != null ? String(po.amount) : "",
          totalProjectAmount: po.amount != null ? String(po.amount) : "",
          currency: po.currency ?? "LKR",
        }));
      })
      .catch(() => undefined);
  }, [params]);

  useEffect(() => {
    if (!selectedInvoiceId) return;
    getInvoicePayments(selectedInvoiceId)
      .then(setPayments)
      .catch(() => setPayments([]));
  }, [selectedInvoiceId]);

  const handleProjectSelect = (projectId: string) => {
    const project = projects.find((item) => item.id === projectId);
    setRecordForm((current) => ({
      ...current,
      projectId,
      poReferenceNumber: current.poReferenceNumber || project?.purchaseOrderNumber || "",
    }));
  };

  const handleCreateRecord = async (event: React.FormEvent) => {
    event.preventDefault();
    const poValue = Number(recordForm.poValue || 0);
    const totalProjectAmount = Number(recordForm.totalProjectAmount || 0);
    const advancePayment = Number(recordForm.advancePayment || 0);
    if (!recordForm.projectId || totalProjectAmount <= 0) {
      showToast("Select a project and enter a valid total amount.", "error");
      return;
    }
    setSaving(true);
    try {
      const record = await createBillingRecord({
        ...recordForm,
        poValue,
        totalProjectAmount,
        advancePayment,
      });
      showToast("Billing record created.");
      setTab("tracker");
      setInvoiceForm((current) => ({ ...current, billingRecordId: record.id, unitPrice: record.outstandingAmount || record.totalProjectAmount }));
      await refresh();
    } catch (error: any) {
      showToast(error?.response?.data?.message ?? "Failed to create billing record.", "error");
    } finally {
      setSaving(false);
    }
  };

  const previewTotals = useMemo(() => {
    const subtotal = invoiceForm.quantity * invoiceForm.unitPrice;
    const taxable = Math.max(0, subtotal - invoiceForm.discountAmount);
    const tax = taxable * (invoiceForm.taxRate / 100);
    return { subtotal, tax, total: taxable + tax };
  }, [invoiceForm]);

  const handleGenerateInvoice = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!invoiceForm.billingRecordId || invoiceForm.unitPrice <= 0) {
      showToast("Select a billing record and enter an invoice amount.", "error");
      return;
    }
    setSaving(true);
    try {
      const invoice = await generateInvoice({
        billingRecordId: invoiceForm.billingRecordId,
        billingCycleStart: invoiceForm.billingCycleStart,
        billingCycleEnd: invoiceForm.billingCycleEnd,
        dueDate: invoiceForm.dueDate,
        discountAmount: invoiceForm.discountAmount,
        taxRate: invoiceForm.taxRate,
        internalMemo: invoiceForm.internalMemo,
        items: [{ description: invoiceForm.itemDescription, quantity: invoiceForm.quantity, unitPrice: invoiceForm.unitPrice }],
      });
      showToast("Invoice generated.");
      setSelectedInvoiceId(invoice.id);
      setPaymentForm((current) => ({ ...current, invoiceId: invoice.id, amount: invoice.outstandingAmount }));
      await refresh();
    } catch (error: any) {
      showToast(error?.response?.data?.message ?? "Failed to generate invoice.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleRecordPayment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!paymentForm.invoiceId || !paymentForm.payerName || paymentForm.amount <= 0) {
      showToast("Choose an invoice, payer, and valid amount.", "error");
      return;
    }
    setSaving(true);
    try {
      const payment = await recordPayment(paymentForm);
      setSelectedInvoiceId(payment.invoiceId);
      showToast("Payment recorded.");
      await refresh();
      setTab("reconcile");
    } catch (error: any) {
      showToast(error?.response?.data?.message ?? "Failed to record payment.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleUploadProof = async (payment: Payment, file?: File) => {
    if (!file) return;
    setSaving(true);
    try {
      await uploadPaymentProof(payment.id, file);
      showToast("Bank slip uploaded.");
      setPayments(await getInvoicePayments(payment.invoiceId));
    } catch (error: any) {
      showToast(error?.response?.data?.message ?? "Failed to upload proof.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleReconcile = async (payment: Payment) => {
    if (!window.confirm("Execute reconciliation and issue receipt?")) return;
    setSaving(true);
    try {
      const reconciled = await reconcilePayment(payment.id, {
        bankReference: payment.bankReference,
        reconciledAmount: payment.amount,
        settlementDate: today(),
      });
      showToast(`Receipt ${reconciled.receipt?.receiptNumber ?? ""} issued.`);
      setPayments(await getInvoicePayments(payment.invoiceId));
      await refresh();
    } catch (error: any) {
      showToast(error?.response?.data?.message ?? "Failed to reconcile payment.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout pageTitle="Payment Tracking">
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Payment Billing Tracker</h1>
            <p className="mt-1 text-sm text-gray-400">Real-time fiscal oversight for strategic project milestones.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              ["new", "New Billing Entry", FilePlus2],
              ["tracker", "Tracker", Banknote],
              ["workbench", "Workbench", FileText],
              ["reconcile", "Reconciliation", ShieldCheck],
            ].map(([key, label, Icon]) => (
              <button
                key={key as string}
                onClick={() => setTab(key as Tab)}
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  tab === key ? "bg-teal-500 text-white" : "border border-white/10 text-gray-300 hover:bg-white/5"
                }`}
              >
                <Icon size={16} />
                {label as string}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <StatCard icon={<Banknote size={18} />} label="Total Amount" value={currency(summary?.totalAmount)} />
          <StatCard icon={<CheckCircle2 size={18} />} label="Total Paid Amount" value={currency(summary?.paidAmount)} accent="text-emerald-300" />
          <StatCard icon={<Receipt size={18} />} label="Total Outstanding" value={currency(summary?.outstandingAmount)} accent="text-amber-300" />
        </div>

        {loading ? (
          <div className="flex h-64 items-center justify-center rounded-xl border border-white/10 bg-[#15171e]">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
          </div>
        ) : (
          <>
            {tab === "new" && (
              <form onSubmit={handleCreateRecord} className="rounded-xl border border-white/10 bg-[#15171e] p-5">
                <SectionTitle icon={<FilePlus2 size={18} />} title="New Billing Entry" />
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Project Selection">
                    <select value={recordForm.projectId} onChange={(e) => handleProjectSelect(e.target.value)} className="input">
                      <option value="">Select an active project</option>
                      {projects.map((project) => (
                        <option key={project.id} value={project.id}>
                          {project.projectName} ({project.projectNumber})
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="PO Reference Number">
                    <input value={recordForm.poReferenceNumber} onChange={(e) => setRecordForm({ ...recordForm, poReferenceNumber: e.target.value })} className="input" />
                  </Field>
                  <Field label="PO Value">
                    <input type="number" min="0" value={recordForm.poValue} onChange={(e) => setRecordForm({ ...recordForm, poValue: e.target.value })} className="input" />
                  </Field>
                  <Field label="Total Project Amount">
                    <input type="number" min="0" value={recordForm.totalProjectAmount} onChange={(e) => setRecordForm({ ...recordForm, totalProjectAmount: e.target.value })} className="input" />
                  </Field>
                  <Field label="Advance Payment">
                    <input type="number" min="0" value={recordForm.advancePayment} onChange={(e) => setRecordForm({ ...recordForm, advancePayment: e.target.value })} className="input" />
                  </Field>
                  <Field label="Billing Frequency">
                    <select value={recordForm.billingFrequency} onChange={(e) => setRecordForm({ ...recordForm, billingFrequency: e.target.value as BillingFrequency })} className="input">
                      <option value="MONTHLY">Monthly</option>
                      <option value="QUARTERLY">Quarterly</option>
                      <option value="MILESTONE">Milestone</option>
                      <option value="ONE_TIME">One Time</option>
                    </select>
                  </Field>
                  <Field label="Start Date">
                    <input type="date" value={recordForm.startDate} onChange={(e) => setRecordForm({ ...recordForm, startDate: e.target.value })} className="input" />
                  </Field>
                  <Field label="End Date">
                    <input type="date" value={recordForm.endDate} onChange={(e) => setRecordForm({ ...recordForm, endDate: e.target.value })} className="input" />
                  </Field>
                  <Field label="Project Manager">
                    <input value={recordForm.projectManagerName} onChange={(e) => setRecordForm({ ...recordForm, projectManagerName: e.target.value })} className="input" />
                  </Field>
                </div>
                <ActionBar>
                  <button disabled={saving} className="btn-primary">Create Billing Record</button>
                </ActionBar>
              </form>
            )}

            {tab === "tracker" && (
              <div className="rounded-xl border border-white/10 bg-[#15171e]">
                <div className="flex flex-col gap-3 border-b border-white/10 p-4 md:flex-row md:items-center md:justify-between">
                  <SectionTitle icon={<Banknote size={18} />} title="Payment Billing Tracker" />
                  <div className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-gray-400">
                    <Search size={16} />
                    <input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && refresh()} className="bg-transparent text-sm text-white outline-none" placeholder="Search records" />
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-sm">
                    <thead className="bg-white/[0.03] text-xs uppercase text-gray-500">
                      <tr>
                        <th className="px-4 py-3">Active Project</th>
                        <th className="px-4 py-3">PO Value</th>
                        <th className="px-4 py-3">Total Amount</th>
                        <th className="px-4 py-3">Paid Amount</th>
                        <th className="px-4 py-3">Outstanding</th>
                        <th className="px-4 py-3">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {records.map((record) => (
                        <tr key={record.id} className="text-gray-300">
                          <td className="px-4 py-4">
                            <p className="font-semibold text-white">{record.projectName}</p>
                            <p className="text-xs text-gray-500">{record.organizationName}</p>
                          </td>
                          <td className="px-4 py-4">{currency(record.poValue, record.currency)}</td>
                          <td className="px-4 py-4">{currency(record.totalProjectAmount, record.currency)}</td>
                          <td className="px-4 py-4 text-emerald-300">{currency(record.paidAmount, record.currency)}</td>
                          <td className="px-4 py-4 text-amber-300">{currency(record.outstandingAmount, record.currency)}</td>
                          <td className="px-4 py-4">
                            <button onClick={() => { setInvoiceForm({ ...invoiceForm, billingRecordId: record.id, unitPrice: record.outstandingAmount || record.totalProjectAmount }); setTab("workbench"); }} className="btn-secondary">
                              Invoice
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex items-center justify-between border-t border-white/10 p-4 text-sm text-gray-400">
                  <span>Page {page + 1}</span>
                  <div className="flex gap-2">
                    <button onClick={() => setPage(Math.max(0, page - 1))} className="btn-secondary">Previous</button>
                    <button onClick={() => setPage(page + 1)} className="btn-secondary">Next</button>
                  </div>
                </div>
              </div>
            )}

            {tab === "workbench" && (
              <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(360px,480px)]">
                <InvoicePreview invoice={selectedInvoice} previewTotals={previewTotals} />
                <form onSubmit={handleGenerateInvoice} className="rounded-xl border border-white/10 bg-[#15171e] p-5">
                  <SectionTitle icon={<FileText size={18} />} title="Invoice Workbench" />
                  <Field label="Billing Record">
                    <select value={invoiceForm.billingRecordId} onChange={(e) => setInvoiceForm({ ...invoiceForm, billingRecordId: e.target.value })} className="input">
                      <option value="">Select billing record</option>
                      {records.map((record) => <option key={record.id} value={record.id}>{record.projectName}</option>)}
                    </select>
                  </Field>
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label="Billing Cycle Start"><input type="date" value={invoiceForm.billingCycleStart} onChange={(e) => setInvoiceForm({ ...invoiceForm, billingCycleStart: e.target.value })} className="input" /></Field>
                    <Field label="Billing Cycle End"><input type="date" value={invoiceForm.billingCycleEnd} onChange={(e) => setInvoiceForm({ ...invoiceForm, billingCycleEnd: e.target.value })} className="input" /></Field>
                  </div>
                  <Field label="Payment Due Date"><input type="date" value={invoiceForm.dueDate} onChange={(e) => setInvoiceForm({ ...invoiceForm, dueDate: e.target.value })} className="input" /></Field>
                  <Field label="Milestone / Description"><input value={invoiceForm.itemDescription} onChange={(e) => setInvoiceForm({ ...invoiceForm, itemDescription: e.target.value })} className="input" /></Field>
                  <div className="grid gap-4 md:grid-cols-3">
                    <Field label="Quantity"><input type="number" min="1" value={invoiceForm.quantity} onChange={(e) => setInvoiceForm({ ...invoiceForm, quantity: Number(e.target.value) })} className="input" /></Field>
                    <Field label="Unit Price"><input type="number" min="0" value={invoiceForm.unitPrice} onChange={(e) => setInvoiceForm({ ...invoiceForm, unitPrice: Number(e.target.value) })} className="input" /></Field>
                    <Field label="Tax Rate %"><input type="number" min="0" value={invoiceForm.taxRate} onChange={(e) => setInvoiceForm({ ...invoiceForm, taxRate: Number(e.target.value) })} className="input" /></Field>
                  </div>
                  <Field label="Custom Adjustments / Discounts">
                    <input type="number" value={invoiceForm.discountAmount} onChange={(e) => setInvoiceForm({ ...invoiceForm, discountAmount: Number(e.target.value) })} className="input" />
                  </Field>
                  <Field label="Internal Memo">
                    <textarea value={invoiceForm.internalMemo} onChange={(e) => setInvoiceForm({ ...invoiceForm, internalMemo: e.target.value })} className="input min-h-24 resize-none" />
                  </Field>
                  <ActionBar>
                    <button disabled={saving} className="btn-primary">Generate Invoice</button>
                    {selectedInvoice && (
                      <>
                        <button type="button" onClick={() => dispatchInvoice(selectedInvoice.id).then(refresh)} className="btn-secondary"><Send size={15} /> Dispatch</button>
                        <a href={getPdfHref(selectedInvoice.id)} target="_blank" rel="noreferrer" className="btn-secondary"><Download size={15} /> PDF</a>
                      </>
                    )}
                  </ActionBar>
                </form>
              </div>
            )}

            {tab === "reconcile" && (
              <div className="grid gap-5 lg:grid-cols-[380px_minmax(0,1fr)]">
                <form onSubmit={handleRecordPayment} className="rounded-xl border border-white/10 bg-[#15171e] p-5">
                  <SectionTitle icon={<Receipt size={18} />} title="Record Payment" />
                  <Field label="Invoice">
                    <select value={paymentForm.invoiceId} onChange={(e) => { setPaymentForm({ ...paymentForm, invoiceId: e.target.value }); setSelectedInvoiceId(e.target.value); }} className="input">
                      <option value="">Select invoice</option>
                      {invoices.map((invoice) => <option key={invoice.id} value={invoice.id}>{invoice.invoiceNumber} - {currency(invoice.outstandingAmount)}</option>)}
                    </select>
                  </Field>
                  <Field label="Payer"><input value={paymentForm.payerName} onChange={(e) => setPaymentForm({ ...paymentForm, payerName: e.target.value })} className="input" /></Field>
                  <Field label="Bank Reference / Transaction ID"><input value={paymentForm.bankReference} onChange={(e) => setPaymentForm({ ...paymentForm, bankReference: e.target.value })} className="input" /></Field>
                  <Field label="Amount Received"><input type="number" min="0" max={selectedInvoice?.outstandingAmount} value={paymentForm.amount} onChange={(e) => setPaymentForm({ ...paymentForm, amount: Number(e.target.value) })} className="input" /></Field>
                  <Field label="Settlement Date"><input type="date" value={paymentForm.paymentDate} onChange={(e) => setPaymentForm({ ...paymentForm, paymentDate: e.target.value })} className="input" /></Field>
                  <ActionBar><button disabled={saving} className="btn-primary">Record Payment</button></ActionBar>
                </form>
                <div className="rounded-xl border border-white/10 bg-[#15171e] p-5">
                  <SectionTitle icon={<ShieldCheck size={18} />} title="Invoice Reconciliation Panel" />
                  {selectedInvoice && (
                    <div className="mb-4 grid gap-3 md:grid-cols-3">
                      <StatCard label="Total Outstanding" value={currency(selectedInvoice.outstandingAmount)} compact />
                      <StatCard label="Payer" value={paymentForm.payerName || "Awaiting payer"} compact />
                      <StatCard label="Status" value={selectedInvoice.status.replace("_", " ")} compact />
                    </div>
                  )}
                  <input ref={fileInputRef} type="file" accept=".pdf,image/png,image/jpeg" className="hidden" />
                  <div className="space-y-3">
                    {payments.length === 0 && <p className="rounded-lg border border-dashed border-white/10 p-8 text-center text-sm text-gray-500">No payments recorded for this invoice.</p>}
                    {payments.map((payment) => (
                      <div key={payment.id} className="rounded-lg border border-white/10 p-4">
                        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                          <div>
                            <p className="font-semibold text-white">{payment.payerName}</p>
                            <p className="text-sm text-gray-400">{currency(payment.amount)} - {payment.status.replace("_", " ")}</p>
                            {payment.receipt && <p className="text-xs text-emerald-300">Receipt {payment.receipt.receiptNumber}</p>}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <label className="btn-secondary cursor-pointer">
                              <Upload size={15} /> Upload Slip
                              <input type="file" accept=".pdf,image/png,image/jpeg" className="hidden" onChange={(e) => handleUploadProof(payment, e.target.files?.[0])} />
                            </label>
                            <button disabled={payment.status === "RECONCILED" || saving} onClick={() => handleReconcile(payment)} className="btn-primary" type="button">
                              <ShieldCheck size={15} /> Execute Reconciliation
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {toast && <div className={`fixed bottom-6 right-6 rounded-lg border px-4 py-3 text-sm font-semibold shadow-xl ${toast.type === "success" ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200" : "border-rose-500/30 bg-rose-500/10 text-rose-200"}`}>{toast.message}</div>}
    </DashboardLayout>
  );
};

const getPdfHref = (invoiceId: string) => {
  const base = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080";
  return `${base}/api/billing/invoices/${invoiceId}/pdf`;
};

const SectionTitle = ({ icon, title }: { icon: React.ReactNode; title: string }) => (
  <div className="mb-4 flex items-center gap-2 text-lg font-bold text-white">
    <span className="text-teal-400">{icon}</span>
    {title}
  </div>
);

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="mb-4 block">
    <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</span>
    {children}
  </label>
);

const ActionBar = ({ children }: { children: React.ReactNode }) => (
  <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-white/10 pt-4">{children}</div>
);

const StatCard = ({ icon, label, value, accent = "text-white", compact = false }: { icon?: React.ReactNode; label: string; value: string; accent?: string; compact?: boolean }) => (
  <div className={`rounded-xl border border-white/10 bg-[#15171e] ${compact ? "p-3" : "p-4"}`}>
    <div className="flex items-center gap-2 text-xs font-semibold text-gray-500">
      {icon && <span className="text-teal-400">{icon}</span>}
      {label}
    </div>
    <p className={`mt-2 font-bold ${compact ? "text-lg" : "text-2xl"} ${accent}`}>{value}</p>
  </div>
);

const InvoicePreview = ({ invoice, previewTotals }: { invoice?: Invoice; previewTotals: { subtotal: number; tax: number; total: number } }) => (
  <div className="rounded-xl border border-white/10 bg-[#eef4ff] p-5 text-slate-900">
    <div className="mb-5 flex items-start justify-between">
      <div>
        <p className="text-xl font-bold text-teal-700">PayMedia</p>
        <p className="text-sm text-slate-500">128 Enterprise Way</p>
      </div>
      <div className="text-right">
        <p className="text-xl font-bold">INVOICE</p>
        <p className="text-sm text-slate-500">{invoice?.invoiceNumber ?? "Draft Preview"}</p>
      </div>
    </div>
    <div className="rounded-lg bg-white p-5 shadow-sm">
      <div className="mb-5 grid grid-cols-2 gap-4 text-sm">
        <div>
          <p className="text-xs font-bold uppercase text-slate-400">Billed To</p>
          <p className="mt-1 font-bold">{invoice ? "Client Account" : "Selected project client"}</p>
        </div>
        <div className="text-right">
          <p className="text-xs font-bold uppercase text-slate-400">Payment Due</p>
          <p className="mt-1 font-bold">{invoice?.dueDate ?? "Pending"}</p>
        </div>
      </div>
      <div className="border-y border-slate-200 py-3 text-sm">
        <div className="flex justify-between">
          <span>{invoice?.items?.[0]?.description ?? "Project milestone billing"}</span>
          <span>{currency(invoice?.subtotal ?? previewTotals.subtotal)}</span>
        </div>
      </div>
      <div className="ml-auto mt-5 w-56 space-y-2 text-sm">
        <div className="flex justify-between"><span>Subtotal</span><span>{currency(invoice?.subtotal ?? previewTotals.subtotal)}</span></div>
        <div className="flex justify-between"><span>Tax</span><span>{currency(invoice?.taxAmount ?? previewTotals.tax)}</span></div>
        <div className="flex justify-between border-t border-slate-200 pt-2 text-lg font-bold text-teal-700"><span>Total Due</span><span>{currency(invoice?.totalAmount ?? previewTotals.total)}</span></div>
      </div>
    </div>
  </div>
);

export default BillingModulePage;
