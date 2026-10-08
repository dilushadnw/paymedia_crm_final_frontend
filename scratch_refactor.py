import os
import re

file_path = 'c:/Users/ASUS VIVOBOOK/Desktop/crm 1/paymedia-icgr3-2026-crm-front-end/src/pages/payment/ProjectPaymentDetailPage.tsx'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# We need to extract the PaymentTrackingSection logic from ProjectPaymentDetailPage.
# Let's find where ProjectPaymentDetailPage starts.
start_idx = content.find('const ProjectPaymentDetailPage: React.FC = () => {')
if start_idx == -1:
    print('Could not find ProjectPaymentDetailPage')
    exit(1)

# I will write a script to replace the bottom half of the file with the extracted component.
# Actually, it's easier to just append PaymentTrackingSection to the end of the file and export it.
# Wait, PaymentTrackingSection needs to manage milestones state, which is currently managed in ProjectPaymentDetailPage.

payment_tracking_section = '''
export const PaymentTrackingSection: React.FC<{
  projectId: string;
  totalValue: number;
  projectCurrency: string;
}> = ({ projectId, totalValue, projectCurrency }) => {
  const [milestones, setMilestones] = useState<PaymentMilestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [invoiceTarget, setInvoiceTarget] = useState<PaymentMilestone | null>(null);
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId) return;
    setLoading(true);
    getMilestonesForProject(projectId)
      .then(setMilestones)
      .catch(() => {})
      .finally(() => setLoading(false));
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
            {milestones.length} milestone{milestones.length !== 1 ? "s" : ""} · each linked to a project deliverable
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
                <tr key={m.id} className={	ransition-colors hover:bg-white/[0.02] }>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      {isOverdue && <AlertCircle size={14} className="shrink-0 text-rose-400" />}
                      <div>
                        <p className={ont-medium }>{m.milestoneName}</p>
                        {m.notes && <p className="text-xs text-gray-500 truncate max-w-[160px]">{m.notes}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-gray-300">{m.deliverableName ?? <span className="text-gray-600 italic">Not linked</span>}</td>
                  <td className="px-5 py-4 text-right font-medium text-white">{formatCurrency(m.amount, projectCurrency)}</td>
                  <td className="px-5 py-4 text-center">
                    {m.dueDate ? (
                      <span className={	ext-xs }>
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
                          {m.invoiceDate ? new Date(m.invoiceDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : ""} · {formatCurrency(m.invoiceAmount, projectCurrency)}
                        </p>
                        {m.invoiceFileName && (
                          <button onClick={() => void handleViewInvoice(m.id)} className="block text-[10px] text-gray-400 hover:text-blue-400 hover:underline truncate max-w-[140px] text-left mt-0.5" title="View/Download Invoice PDF">
                            ?? {m.invoiceFileName}
                          </button>
                        )}
                        <button onClick={() => setInvoiceTarget(m)} className="text-[10px] text-blue-500 hover:underline block mt-0.5">Replace</button>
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
                  <span className={	ext-xs font-semibold }>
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
        <AddMilestoneModal projectId={projectId} currency={projectCurrency} onClose={() => setShowAddModal(false)} onCreated={handleMilestoneCreated} />
      )}
      {invoiceTarget && (
        <InvoiceModal milestone={invoiceTarget} currency={projectCurrency} onClose={() => setInvoiceTarget(null)} onUploaded={handleInvoiceUploaded} />
      )}
    </div>
  );
};
'''

content = content + '\n\n' + payment_tracking_section

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Appended PaymentTrackingSection")
