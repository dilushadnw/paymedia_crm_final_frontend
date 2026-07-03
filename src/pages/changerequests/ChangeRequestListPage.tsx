import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarDays, ClipboardPenLine, FileClock, Filter, Plus, Search } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { getChangeRequests, type ChangeRequest, type ChangeRequestStatus } from "../../services/changeRequestService";

const currency = (value?: number) => new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR", maximumFractionDigits: 0 }).format(value ?? 0);

const ChangeRequestListPage: React.FC = () => {
  const [items, setItems] = useState<ChangeRequest[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ChangeRequestStatus | "">("");
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [totalPages, setTotalPages] = useState(1);

  const load = async () => {
    setLoading(true);
    try {
      const result = await getChangeRequests(page, 10, search, status || undefined);
      setItems(result.content ?? []);
      setTotalPages(result.totalPages || 1);
    } catch {
      setToast("Unable to load change requests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page, status]);

  return (
    <DashboardLayout pageTitle="Change Requests">
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-300">Project Delivery</p>
            <h1 className="mt-1 text-2xl font-bold text-white">Change Requests</h1>
            <p className="mt-1 text-sm text-gray-400">Assess renegotiations, budget deltas, project baseline impact, and revised invoicing.</p>
          </div>
          <Link to="/change-requests/new" className="btn-primary"><Plus size={16} /> Create Change Request</Link>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <Summary icon={<ClipboardPenLine size={18} />} label="Open Requests" value={String(items.filter((item) => !["APPROVED", "REJECTED"].includes(item.status)).length)} />
          <Summary icon={<FileClock size={18} />} label="Pending Financial Delta" value={currency(items.reduce((sum, item) => sum + (item.status === "APPROVED" ? 0 : item.impact?.financialDelta ?? 0), 0))} />
          <Summary icon={<CalendarDays size={18} />} label="Timeline Shift" value={`${items.reduce((sum, item) => sum + (item.impact?.timelineDeltaDays ?? 0), 0)} days`} />
        </div>

        <div className="rounded-xl border border-white/10 bg-[#15171e]">
          <div className="flex flex-col gap-3 border-b border-white/10 p-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-gray-400">
              <Search size={16} />
              <input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && load()} className="bg-transparent text-sm text-white outline-none" placeholder="Search request, project, or title" />
            </div>
            <label className="flex items-center gap-2 text-sm text-gray-400">
              <Filter size={16} />
              <select value={status} onChange={(e) => setStatus(e.target.value as ChangeRequestStatus | "")} className="input min-w-56">
                <option value="">All statuses</option>
                {["SUBMITTED", "IN_ASSESSMENT", "CLARIFICATION_REQUESTED", "APPROVED", "REJECTED"].map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}
              </select>
            </label>
          </div>

          {loading ? (
            <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-white/[0.03] text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Request</th>
                    <th className="px-4 py-3">Project</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Budget Impact</th>
                    <th className="px-4 py-3">Timeline</th>
                    <th className="px-4 py-3">Risk</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {items.map((item) => (
                    <tr key={item.id} className="text-gray-300">
                      <td className="px-4 py-4"><p className="font-semibold text-white">{item.requestNumber}</p><p className="text-xs text-gray-500">{item.title}</p></td>
                      <td className="px-4 py-4"><p>{item.projectName}</p><p className="text-xs text-gray-500">{item.organizationName}</p></td>
                      <td className="px-4 py-4"><StatusPill status={item.status} /></td>
                      <td className={`px-4 py-4 font-semibold ${(item.impact?.financialDelta ?? 0) >= 0 ? "text-teal-300" : "text-rose-300"}`}>{currency(item.impact?.financialDelta)}</td>
                      <td className="px-4 py-4">{item.impact?.timelineDeltaDays ?? 0} days</td>
                      <td className="px-4 py-4">{item.impact?.riskLevel ?? "LOW"}</td>
                      <td className="px-4 py-4"><Link to={`/change-requests/${item.id}`} className="btn-secondary"><ArrowUpRight size={15} /> Open</Link></td>
                    </tr>
                  ))}
                  {items.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-gray-500">No change requests found.</td></tr>}
                </tbody>
              </table>
            </div>
          )}
          <div className="flex items-center justify-between border-t border-white/10 p-4 text-sm text-gray-400">
            <span>Page {page + 1} of {totalPages}</span>
            <div className="flex gap-2">
              <button className="btn-secondary" onClick={() => setPage(Math.max(0, page - 1))}>Previous</button>
              <button className="btn-secondary" onClick={() => setPage(Math.min(totalPages - 1, page + 1))}>Next</button>
            </div>
          </div>
        </div>
      </div>
      {toast && <div className="fixed bottom-6 right-6 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-200">{toast}</div>}
    </DashboardLayout>
  );
};

const Summary = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) => (
  <div className="rounded-xl border border-white/10 bg-[#15171e] p-4">
    <div className="flex items-center gap-2 text-xs font-semibold text-gray-500"><span className="text-teal-400">{icon}</span>{label}</div>
    <p className="mt-2 text-2xl font-bold text-white">{value}</p>
  </div>
);

export const StatusPill = ({ status }: { status: ChangeRequestStatus }) => (
  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${status === "APPROVED" ? "bg-emerald-500/15 text-emerald-300" : status === "REJECTED" ? "bg-rose-500/15 text-rose-300" : "bg-teal-500/15 text-teal-300"}`}>
    {status.replaceAll("_", " ")}
  </span>
);

export default ChangeRequestListPage;
