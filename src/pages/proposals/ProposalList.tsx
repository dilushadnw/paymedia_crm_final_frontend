import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  FileText,
  DollarSign,
  TrendingUp,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  getProposals,
  getPipelineValue,
  deleteProposal,
  type ProposalResponse,
  type ProposalStatus,
} from "../../services/proposalService";

// ── Status Badge Config ───────────────────────────────────────────────────────

const STATUS_CONFIG: Record<
  ProposalStatus,
  { label: string; dot: string; bg: string; text: string; border: string }
> = {
  DRAFT:        { label: "Draft",        dot: "bg-slate-400",   bg: "bg-slate-500/10",   text: "text-slate-300",  border: "border-slate-500/20" },
  UNDER_REVIEW: { label: "Negotiating",  dot: "bg-amber-400",   bg: "bg-amber-500/10",   text: "text-amber-300",  border: "border-amber-500/20" },
  APPROVED:     { label: "Approved",     dot: "bg-teal-400",    bg: "bg-teal-500/10",    text: "text-teal-300",   border: "border-teal-500/20" },
  SUBMITTED:    { label: "Sent",         dot: "bg-blue-400",    bg: "bg-blue-500/10",    text: "text-blue-300",   border: "border-blue-500/20" },
  REVISED:      { label: "Revised",      dot: "bg-violet-400",  bg: "bg-violet-500/10",  text: "text-violet-300", border: "border-violet-500/20" },
  ACCEPTED:     { label: "Accepted",     dot: "bg-emerald-400", bg: "bg-emerald-500/10", text: "text-emerald-300",border: "border-emerald-500/20" },
  REJECTED:     { label: "Rejected",     dot: "bg-rose-400",    bg: "bg-rose-500/10",    text: "text-rose-300",   border: "border-rose-500/20" },
  WON:          { label: "Won",          dot: "bg-emerald-400", bg: "bg-emerald-500/10", text: "text-emerald-300",border: "border-emerald-500/20" },
  LOST:         { label: "Lost",         dot: "bg-gray-500",    bg: "bg-gray-500/10",    text: "text-gray-400",   border: "border-gray-500/20" },
};

const formatCurrency = (val?: number) => {
  if (val == null) return "—";
  return val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const formatPipeline = (val: number) => {
  if (val >= 1_000_000) return `LKR ${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000)     return `LKR ${(val / 1_000).toFixed(0)}K`;
  return `LKR ${val.toLocaleString()}`;
};

const formatDate = (date?: string) => {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-US", {
    month: "short", day: "2-digit", year: "numeric",
  });
};

const StatusBadge: React.FC<{ status: ProposalStatus }> = ({ status }) => {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.DRAFT;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
};

const ActionMenu: React.FC<{
  onView: () => void;
  onDelete: () => void;
}> = ({ onView, onDelete }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative flex justify-center">
      <button
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-white/10 transition"
      >
        <MoreVertical size={16} />
      </button>
      {open && (
        <div className="absolute right-0 top-8 z-30 bg-[#1e2028] border border-white/10 rounded-xl shadow-xl py-1 w-32 text-sm">
          <button
            onClick={() => { onView(); setOpen(false); }}
            className="w-full text-left px-4 py-2 text-gray-300 hover:bg-white/5 hover:text-white transition"
          >
            View
          </button>
          <div className="border-t border-white/5 my-1" />
          <button
            onClick={() => { onDelete(); setOpen(false); }}
            className="w-full text-left px-4 py-2 text-rose-400 hover:bg-rose-500/10 transition"
          >
            Archive
          </button>
        </div>
      )}
    </div>
  );
};

const ProposalList: React.FC = () => {
  const navigate = useNavigate();

  const [proposals, setProposals] = useState<ProposalResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [pipelineValue, setPipelineValue] = useState<number>(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const PAGE_SIZE = 10;

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [pageData, pipelineData] = await Promise.all([
        getProposals(currentPage, PAGE_SIZE, search || undefined, statusFilter || undefined),
        getPipelineValue(),
      ]);
      setProposals(pageData.content);
      setTotalPages(pageData.totalPages);
      setTotalItems(pageData.totalElements);
      setPipelineValue(pipelineData.data ?? 0);
    } catch (err) {
      console.error("Failed to load proposals", err);
    } finally {
      setLoading(false);
    }
  }, [currentPage, search, statusFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSearch = () => {
    setCurrentPage(0);
    setSearch(searchInput);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to archive this proposal?")) return;
    try {
      await deleteProposal(id);
      fetchData();
    } catch (err) {
      alert("Failed to archive proposal");
    }
  };

  return (
    <DashboardLayout pageTitle="Proposal Management">
      <div className="flex flex-col h-full space-y-6">

        {/* ── Header ─────────────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Proposal Management</h1>
            <p className="text-gray-400 text-sm mt-1">
              Track, manage and optimize your business proposals.
            </p>
          </div>
          <button
            onClick={() => navigate("/proposals/new")}
            className="flex items-center gap-2 bg-[#0d9488] hover:bg-[#0f766e] text-white px-4 py-2.5 rounded-xl font-semibold text-sm transition shadow-lg shadow-teal-900/20"
          >
            <Plus size={16} />
            Create New Proposal
          </button>
        </div>

        {/* ── Pipeline Value Card (Matching Mockup 1) ────────────────── */}
        <div className="bg-[#15171e] border border-white/5 rounded-2xl p-6 inline-flex flex-col items-start min-w-[300px]">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-lg bg-[#0d9488]/10 flex items-center justify-center">
              <DollarSign size={16} className="text-[#0d9488]" />
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#10b981]/10 text-[#10b981] text-xs font-semibold">
              <TrendingUp size={12} />
              +12% vs last month
            </div>
          </div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-1">
            Total Pipeline Value
          </p>
          <p className="text-3xl font-extrabold text-white">
            {formatPipeline(pipelineValue)}
          </p>
        </div>

        {/* ── Search & Filters ────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center gap-3 bg-[#15171e] p-2 rounded-2xl border border-white/5">
          <div className="relative flex-1 min-w-[280px]">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              placeholder="Search by Client Name or Proposal ID..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              className="w-full pl-11 pr-4 py-2.5 bg-transparent text-sm text-white placeholder-gray-500 focus:outline-none"
            />
          </div>
          
          <div className="h-6 w-px bg-white/10 hidden sm:block"></div>

          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(0); }}
            className="px-4 py-2.5 bg-transparent text-sm text-gray-300 focus:outline-none cursor-pointer border-none"
          >
            <option value="" className="bg-[#1e2028]">All Statuses</option>
            {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
              <option key={key} value={key} className="bg-[#1e2028]">{cfg.label}</option>
            ))}
          </select>

          <div className="h-6 w-px bg-white/10 hidden sm:block"></div>

          <button className="flex items-center gap-2 px-4 py-2.5 text-sm text-gray-400 hover:text-white transition">
            <Filter size={16} />
            More Filters
          </button>
        </div>

        {/* ── Table ───────────────────────────────────────────────────── */}
        <div className="bg-[#15171e] border border-white/5 rounded-2xl overflow-hidden flex-1">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="px-5 py-4 text-xs font-semibold text-gray-400">Proposal ID</th>
                  <th className="px-5 py-4 text-xs font-semibold text-gray-400">Organisation Name</th>
                  <th className="px-5 py-4 text-xs font-semibold text-gray-400">Project Type</th>
                  <th className="px-5 py-4 text-xs font-semibold text-gray-400">Total Value (LKR)</th>
                  <th className="px-5 py-4 text-xs font-semibold text-gray-400">Status</th>
                  <th className="px-5 py-4 text-xs font-semibold text-gray-400">Expiry Date</th>
                  <th className="px-5 py-4 text-xs font-semibold text-gray-400 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="text-center py-12">
                      <div className="w-6 h-6 border-2 border-[#0d9488] border-t-transparent rounded-full animate-spin mx-auto"></div>
                    </td>
                  </tr>
                ) : proposals.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-16">
                      <FileText size={32} className="mx-auto text-gray-600 mb-3" />
                      <p className="text-gray-400 text-sm">No proposals found.</p>
                    </td>
                  </tr>
                ) : (
                  proposals.map((p) => (
                    <tr key={p.id} className="hover:bg-white/[0.02] transition group">
                      <td className="px-5 py-4">
                        <button
                          onClick={() => navigate(`/proposals/${p.id}`)}
                          className="text-[#0d9488] hover:underline font-semibold text-sm"
                        >
                          {p.proposalCode}
                        </button>
                      </td>
                      <td className="px-5 py-4">
                        <span className="text-sm font-semibold text-white">{p.organizationName || "—"}</span>
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-400">
                        {p.proposalName}
                      </td>
                      <td className="px-5 py-4 text-sm font-semibold text-white">
                        {formatCurrency(p.totalValue)}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="text-sm text-gray-400">
                          {formatDate(p.expiryDate)}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <ActionMenu
                          onView={() => navigate(`/proposals/${p.id}`)}
                          onDelete={() => handleDelete(p.id)}
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {!loading && proposals.length > 0 && (
            <div className="flex items-center justify-between px-5 py-4 border-t border-white/5">
              <p className="text-xs text-gray-500">
                Showing {currentPage * PAGE_SIZE + 1} to {Math.min((currentPage + 1) * PAGE_SIZE, totalItems)} of {totalItems} proposals
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  disabled={currentPage === 0}
                  onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                  className="p-1.5 rounded-lg border border-white/10 text-gray-400 hover:text-white hover:bg-white/10 disabled:opacity-30 transition"
                >
                  <ChevronLeft size={16} />
                </button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  const p = Math.max(0, currentPage - 2) + i;
                  if (p >= totalPages) return null;
                  return (
                    <button
                      key={p}
                      onClick={() => setCurrentPage(p)}
                      className={`w-8 h-8 rounded-lg text-sm font-semibold border transition ${
                        p === currentPage
                          ? "bg-[#0d9488] border-[#0d9488] text-white"
                          : "border-white/10 text-gray-400 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      {p + 1}
                    </button>
                  );
                })}
                <button
                  disabled={currentPage >= totalPages - 1}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
                  className="p-1.5 rounded-lg border border-white/10 text-gray-400 hover:text-white hover:bg-white/10 disabled:opacity-30 transition"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ProposalList;
