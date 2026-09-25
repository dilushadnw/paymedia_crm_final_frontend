import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Filter,
  Search,
  TrendingUp,
  TrendingDown,
  Users,
  Flame,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  getLeads,
  getLeadStats,
  deleteLead,
  type LeadResponse,
  type LeadStage,
  type LeadScore,
  type LeadStatsResponse,
} from "../../services/leadService";

// ── Badge helpers ─────────────────────────────────────────────────────────────

const STAGE_STYLES: Record<LeadStage, string> = {
  NEW: "bg-slate-500/15 text-slate-300 border-slate-500/20",
  QUALIFIED: "bg-blue-500/15 text-blue-300 border-blue-500/20",
  IN_DISCUSSION: "bg-violet-500/15 text-violet-300 border-violet-500/20",
  PROPOSAL_SENT: "bg-blue-500/15 text-blue-300 border-blue-500/20",
  WON: "bg-blue-500/15 text-blue-300 border-blue-500/20",
  LOST: "bg-rose-500/15 text-rose-300 border-rose-500/20",
  DORMANT: "bg-amber-500/15 text-amber-300 border-amber-500/20",
};

const STAGE_LABELS: Record<LeadStage, string> = {
  NEW: "New",
  QUALIFIED: "Qualified",
  IN_DISCUSSION: "In Discussion",
  PROPOSAL_SENT: "Proposal Sent",
  WON: "Won",
  LOST: "Lost",
  DORMANT: "Dormant",
};

const SCORE_STYLES: Record<LeadScore, string> = {
  HOT: "bg-rose-500/15 text-rose-300 border-rose-500/25",
  WARM: "bg-amber-500/15 text-amber-300 border-amber-500/25",
  COLD: "bg-sky-500/15 text-sky-300 border-sky-500/25",
};

const SOURCE_STYLES: Record<string, string> = {
  INBOUND: "bg-blue-500/10 text-blue-300 border-blue-500/20",
  REFERRAL: "bg-purple-500/10 text-purple-300 border-purple-500/20",
  EVENT: "bg-orange-500/10 text-orange-300 border-orange-500/20",
  OUTBOUND: "bg-blue-500/10 text-blue-300 border-blue-500/20",
};

const toLabel = (s?: string) =>
  s ? s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ") : "—";

// ── Component ─────────────────────────────────────────────────────────────────

const LeadList: React.FC = () => {
  const navigate = useNavigate();

  const [leads, setLeads] = useState<LeadResponse[]>([]);
  const [stats, setStats] = useState<LeadStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("");
  const [scoreFilter, setScoreFilter] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [error, setError] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  // ── Fetch ────────────────────────────────────────────────────────────────
  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const sortBy = sortOrder === "desc" ? "createdAt" : "fullName";
      const direction = sortOrder === "desc" ? "desc" : sortOrder;

      const data = await getLeads(
        page, 10, search || undefined,
        stageFilter || undefined,
        scoreFilter || undefined,
        undefined,
        sortBy,
        direction
      );
      setLeads(data.content);
      setTotalPages(data.totalPages);
      setTotalElements(data.totalElements);
    } catch {
      setError("Failed to fetch leads. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [page, search, stageFilter, scoreFilter, sortOrder]);

  const fetchStats = useCallback(async () => {
    try {
      const s = await getLeadStats();
      setStats(s);
    } catch { /* non-critical */ }
  }, []);

  useEffect(() => { fetchLeads(); }, [fetchLeads]);
  useEffect(() => { fetchStats(); }, [fetchStats]);

  // ── Actions ──────────────────────────────────────────────────────────────
  const handleDelete = async (id: string) => {
    try {
      await deleteLead(id);
      setDeleteConfirm(null);
      fetchLeads();
      fetchStats();
    } catch {
      setError("Failed to archive lead.");
    }
  };

  // ── Avatar initials ──────────────────────────────────────────────────────
  const initials = (name: string) =>
    name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  const avatarColor = (name: string) => {
    const colors = [
      "from-blue-500 to-cyan-600",
      "from-violet-500 to-purple-600",
      "from-rose-500 to-pink-600",
      "from-amber-500 to-orange-600",
      "from-blue-500 to-indigo-600",
    ];
    return colors[name.charCodeAt(0) % colors.length];
  };

  const pageStart = page * 10 + 1;
  const pageEnd = Math.min(page * 10 + leads.length, totalElements);

  return (
    <DashboardLayout pageTitle="Lead Management">
      <div className="max-w-7xl mx-auto">

        {/* ── Header ──────────────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Leads</h1>
            <p className="text-gray-500 mt-1 text-sm">
              Manage and track your sales pipeline
              {totalElements > 0 && (
                <span className="text-blue-400 font-semibold"> across {totalElements.toLocaleString()} active leads.</span>
              )}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              id="lead-filter-btn"
              onClick={() => setShowFilters((v) => !v)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all
                ${showFilters
                  ? "bg-blue-500/10 border-blue-500/40 text-blue-300"
                  : "bg-white/5 border-white/10 text-gray-300 hover:border-white/20 hover:text-white"}`}
            >
              <Filter size={15} />
              Filters
            </button>
            <button
              id="lead-add-btn"
              onClick={() => navigate("/leads/create")}
              className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl hover:bg-blue-500 transition active:scale-[0.98] shadow-lg shadow-blue-600/20 font-semibold text-sm"
            >
              <Plus size={16} />
              Add Lead
            </button>
          </div>
        </div>

        {/* ── Summary Cards ────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-gray-500 text-xs font-semibold uppercase tracking-widest">Total Leads</p>
              <div className="w-8 h-8 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <Users size={14} className="text-blue-400" />
              </div>
            </div>
            <p className="text-white text-3xl font-bold">{stats?.totalLeads.toLocaleString() ?? "—"}</p>
            <div className="flex items-center gap-1 mt-2">
              <TrendingUp size={13} className="text-blue-400" />
              <span className="text-blue-400 text-xs font-semibold">
                {stats?.newLeads ?? 0} new
              </span>
            </div>
          </div>

          <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-gray-500 text-xs font-semibold uppercase tracking-widest">Hot Leads</p>
              <div className="w-8 h-8 rounded-xl bg-rose-500/10 flex items-center justify-center">
                <Flame size={14} className="text-rose-400" />
              </div>
            </div>
            <p className="text-white text-3xl font-bold">{stats?.hotLeads ?? "—"}</p>
            <div className="flex items-center gap-1 mt-2">
              <span className="text-gray-500 text-xs">{stats?.warmLeads ?? 0} warm · {stats?.coldLeads ?? 0} cold</span>
            </div>
          </div>

          <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-gray-500 text-xs font-semibold uppercase tracking-widest">Won</p>
              <div className="w-8 h-8 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <TrendingUp size={14} className="text-blue-400" />
              </div>
            </div>
            <p className="text-white text-3xl font-bold">{stats?.wonLeads ?? "—"}</p>
            <div className="flex items-center gap-1 mt-2">
              <span className="text-blue-400 text-xs font-semibold">Converted</span>
            </div>
          </div>

          <div className="bg-[#15171e] border border-white/5 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-gray-500 text-xs font-semibold uppercase tracking-widest">Lost</p>
              <div className="w-8 h-8 rounded-xl bg-rose-500/10 flex items-center justify-center">
                <TrendingDown size={14} className="text-rose-400" />
              </div>
            </div>
            <p className="text-white text-3xl font-bold">{stats?.lostLeads ?? "—"}</p>
            <div className="flex items-center gap-1 mt-2">
              <span className="text-rose-400 text-xs font-semibold">Archived</span>
            </div>
          </div>
        </div>

        {/* ── Error ────────────────────────────────────────────────────── */}
        {error && (
          <div className="mb-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-2xl text-sm font-semibold">
            {error}
          </div>
        )}

        {/* ── Table Card ───────────────────────────────────────────────── */}
        <div className="bg-[#15171e] border border-white/5 rounded-3xl overflow-hidden shadow-xl">

          {/* Search + Filters bar */}
          <div className="p-5 border-b border-white/5 flex flex-col gap-3 bg-white/[0.01]">
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
              <div className="relative w-full sm:max-w-sm">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                <input
                  id="lead-search-input"
                  type="text"
                  placeholder="Search by name or email..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(0); }}
                  className="w-full pl-11 pr-4 py-2.5 bg-[#1e2028] border border-white/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm text-white placeholder-gray-600"
                />
              </div>
            </div>

            {showFilters && (
              <div className="flex flex-wrap gap-3 pt-1">
                <select
                  id="lead-stage-filter"
                  value={stageFilter}
                  onChange={(e) => { setStageFilter(e.target.value); setPage(0); }}
                  className="pl-4 pr-8 py-2 bg-[#1e2028] border border-white/5 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 appearance-none cursor-pointer"
                >
                  <option value="">All Stages</option>
                  <option value="NEW">New</option>
                  <option value="QUALIFIED">Qualified</option>
                  <option value="IN_DISCUSSION">In Discussion</option>
                  <option value="PROPOSAL_SENT">Proposal Sent</option>
                  <option value="WON">Won</option>
                  <option value="LOST">Lost</option>
                  <option value="DORMANT">Dormant</option>
                </select>

                <select
                  id="lead-score-filter"
                  value={scoreFilter}
                  onChange={(e) => { setScoreFilter(e.target.value); setPage(0); }}
                  className="pl-4 pr-8 py-2 bg-[#1e2028] border border-white/5 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 appearance-none cursor-pointer"
                >
                  <option value="">All Scores</option>
                  <option value="HOT">Hot 🔥</option>
                  <option value="WARM">Warm</option>
                  <option value="COLD">Cold</option>
                </select>
                
                <select
                  value={sortOrder}
                  onChange={(e) => { setSortOrder(e.target.value as "desc" | "asc"); setPage(0); }}
                  className="pl-4 pr-8 py-2 bg-[#1e2028] border border-white/5 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 appearance-none cursor-pointer"
                >
                  <option value="desc">Newest First</option>
                  <option value="asc">A to Z</option>
                </select>

                {(stageFilter || scoreFilter) && (
                  <button
                    onClick={() => { setStageFilter(""); setScoreFilter(""); setPage(0); }}
                    className="px-3 py-2 text-xs text-rose-400 hover:text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-xl transition"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white/[0.02] border-b border-white/5 text-[10px] uppercase tracking-wider text-gray-500 font-bold">
                  <th className="px-6 py-4">Company / Lead Name</th>
                  <th className="px-6 py-4">Primary Contact</th>
                  <th className="px-6 py-4">Lead Stage</th>
                  <th className="px-6 py-4">Score</th>
                  <th className="px-6 py-4">Source</th>
                  <th className="px-6 py-4">Owner</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-16 text-center">
                      <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-solid border-blue-500 border-r-transparent" />
                      <p className="mt-3 text-sm text-gray-500">Loading leads...</p>
                    </td>
                  </tr>
                ) : leads.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-16 text-center">
                      <Users size={32} className="mx-auto text-gray-600 mb-3" />
                      <p className="text-sm text-gray-500">No leads found.</p>
                      <button
                        onClick={() => navigate("/leads/create")}
                        className="mt-4 text-blue-400 text-sm hover:underline"
                      >
                        + Add your first lead
                      </button>
                    </td>
                  </tr>
                ) : (
                  leads.map((lead) => (
                    <tr
                      key={lead.id}
                      className="hover:bg-white/[0.02] transition-colors group"
                    >
                      {/* Company / Lead Name */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`h-10 w-10 rounded-2xl bg-gradient-to-br ${avatarColor(lead.fullName)} flex items-center justify-center text-white font-bold text-sm shadow-sm shrink-0`}
                          >
                            {initials(lead.fullName)}
                          </div>
                          <div>
                            <button
                              id={`lead-name-${lead.id}`}
                              onClick={() => navigate(`/leads/${lead.id}`)}
                              className="text-sm font-semibold text-white hover:text-blue-400 transition text-left"
                            >
                              {lead.fullName}
                            </button>
                            {lead.organizationName && (
                              <div className="text-xs text-gray-500 mt-0.5">{lead.organizationName}</div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Primary Contact info */}
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-300">{lead.email || "—"}</div>
                        <div className="text-xs text-gray-500 mt-0.5">{lead.phoneNumber || ""}</div>
                      </td>

                      {/* Lead Stage */}
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border ${STAGE_STYLES[lead.leadStage]}`}>
                          {STAGE_LABELS[lead.leadStage]}
                        </span>
                      </td>

                      {/* Score */}
                      <td className="px-6 py-4">
                        {lead.score ? (
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border ${SCORE_STYLES[lead.score]}`}>
                            {toLabel(lead.score)}
                          </span>
                        ) : <span className="text-gray-600 text-xs">—</span>}
                      </td>

                      {/* Source */}
                      <td className="px-6 py-4">
                        {lead.source ? (
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border ${SOURCE_STYLES[lead.source] || "bg-white/5 text-gray-400 border-white/10"}`}>
                            {toLabel(lead.source)}
                          </span>
                        ) : <span className="text-gray-600 text-xs">—</span>}
                      </td>

                      {/* Owner avatar */}
                      <td className="px-6 py-4">
                        {lead.ownerName ? (
                          <div className="flex items-center gap-2">
                            <div className={`h-8 w-8 rounded-full bg-gradient-to-br ${avatarColor(lead.ownerName)} flex items-center justify-center text-white font-bold text-xs`}>
                              {initials(lead.ownerName)}
                            </div>
                            <span className="text-xs text-gray-400 hidden lg:block">{lead.ownerName}</span>
                          </div>
                        ) : (
                          <span className="text-gray-600 text-xs">Unassigned</span>
                        )}
                      </td>

                      {/* Actions menu */}
                      <td className="px-6 py-4 text-right relative">
                        <button
                          id={`lead-menu-${lead.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenu(openMenu === lead.id ? null : lead.id);
                          }}
                          className="p-2 rounded-lg text-gray-500 hover:text-white hover:bg-white/10 transition"
                        >
                          <MoreVertical size={16} />
                        </button>

                        {openMenu === lead.id && (
                          <div
                            className="absolute right-6 top-12 z-50 bg-[#1e2028] border border-white/10 rounded-xl shadow-2xl py-1 w-44"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              onClick={() => { navigate(`/leads/${lead.id}`); setOpenMenu(null); }}
                              className="w-full text-left px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5 hover:text-white transition"
                            >
                              View Details
                            </button>
                            <button
                              onClick={() => { navigate(`/leads/${lead.id}/edit`); setOpenMenu(null); }}
                              className="w-full text-left px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5 hover:text-white transition"
                            >
                              Edit Lead
                            </button>
                            <div className="border-t border-white/5 my-1" />
                            <button
                              onClick={() => { setDeleteConfirm(lead.id); setOpenMenu(null); }}
                              className="w-full text-left px-4 py-2.5 text-sm text-rose-400 hover:bg-rose-500/10 transition"
                            >
                              Archive Lead
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {!loading && totalPages > 0 && (
            <div className="px-6 py-4 border-t border-white/5 flex items-center justify-between bg-white/[0.01]">
              <span className="text-xs text-gray-500">
                Showing{" "}
                <span className="font-semibold text-white">{pageStart}</span> to{" "}
                <span className="font-semibold text-white">{pageEnd}</span> of{" "}
                <span className="font-semibold text-white">{totalElements.toLocaleString()}</span> leads
              </span>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0}
                  className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed transition"
                >
                  <ChevronLeft size={16} />
                </button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  const pg = Math.max(0, Math.min(page - 2, totalPages - 5)) + i;
                  return (
                    <button
                      key={pg}
                      onClick={() => setPage(pg)}
                      className={`w-8 h-8 rounded-lg text-xs font-semibold transition
                        ${pg === page
                          ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
                          : "text-gray-400 hover:bg-white/5 hover:text-white"}`}
                    >
                      {pg + 1}
                    </button>
                  );
                })}
                <button
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={page === totalPages - 1}
                  className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed transition"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Click-away to close menu ──────────────────────────────────── */}
      {openMenu && (
        <div className="fixed inset-0 z-40" onClick={() => setOpenMenu(null)} />
      )}

      {/* ── Archive Confirm Modal ─────────────────────────────────────── */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-[#1a1d26] border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-white font-bold text-lg mb-2">Archive Lead?</h3>
            <p className="text-gray-400 text-sm mb-6">
              This lead will be soft-deleted and hidden from the pipeline. It can be
              recovered from the database if needed.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-300 bg-white/5 border border-white/10 hover:bg-white/10 transition"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-500 transition"
              >
                Archive
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default LeadList;
