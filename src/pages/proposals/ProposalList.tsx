import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Search,
  DollarSign,
  TrendingUp,
  FolderOpen,
  ChevronRight,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  getGroupedProposals,
  getPipelineValue,
  type OpportunityProposalGroupResponse,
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

const formatPipeline = (val: number) => {
  if (val >= 1_000_000) return `LKR ${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000)     return `LKR ${(val / 1_000).toFixed(0)}K`;
  return `LKR ${val.toLocaleString()}`;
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

const ProposalList: React.FC = () => {
  const navigate = useNavigate();

  const [groups, setGroups] = useState<OpportunityProposalGroupResponse[]>([]);
  const [filteredGroups, setFilteredGroups] = useState<OpportunityProposalGroupResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [pipelineValue, setPipelineValue] = useState<number>(0);
  const [searchInput, setSearchInput] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [groupedData, pipelineData] = await Promise.all([
        getGroupedProposals(),
        getPipelineValue(),
      ]);
      setGroups(groupedData);
      setFilteredGroups(groupedData);
      setPipelineValue(pipelineData.data ?? 0);
    } catch (err) {
      console.error("Failed to load grouped proposals", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSearch = () => {
    const lower = searchInput.toLowerCase();
    setFilteredGroups(groups.filter(g => 
      g.opportunityName.toLowerCase().includes(lower) || 
      g.organizationName.toLowerCase().includes(lower)
    ));
  };

  return (
    <DashboardLayout pageTitle="Proposal Management">
      <div className="flex flex-col h-full space-y-6">

        {/* ── Header ─────────────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Proposal Management</h1>
            <p className="text-gray-400 text-sm mt-1">
              Track and manage proposals grouped by opportunity.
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

        {/* ── Pipeline Value Card ────────────────────────────────────── */}
        <div className="bg-[#15171e] border border-white/5 rounded-2xl p-6 inline-flex flex-col items-start min-w-[300px]">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-lg bg-[#0d9488]/10 flex items-center justify-center">
              <DollarSign size={16} className="text-[#0d9488]" />
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#10b981]/10 text-[#10b981] text-xs font-semibold">
              <TrendingUp size={12} />
              Active Pipeline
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
              placeholder="Search by Opportunity or Organization Name..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              className="w-full pl-11 pr-4 py-2.5 bg-transparent text-sm text-white placeholder-gray-500 focus:outline-none"
            />
          </div>
        </div>

        {/* ── Opportunities Grid ──────────────────────────────────────── */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-[#0d9488] border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : filteredGroups.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 bg-[#15171e] border border-white/5 rounded-2xl">
            <FolderOpen size={48} className="text-gray-600 mb-4" />
            <p className="text-gray-400 font-semibold">No opportunities with proposals found.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredGroups.map(group => {
              const latestProposal = group.proposals[group.proposals.length - 1]; // sorted ASC, so last is latest
              return (
                <div 
                  key={group.opportunityId} 
                  className="bg-[#15171e] border border-white/5 rounded-2xl p-6 hover:border-white/10 transition group cursor-pointer flex flex-col h-full relative"
                  onClick={() => navigate(`/proposals/grouped/${group.opportunityId}`)}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1 pr-4">
                      <h3 className="text-lg font-bold text-white mb-1 group-hover:text-[#0d9488] transition">{group.opportunityName}</h3>
                      <p className="text-sm text-gray-400">{group.organizationName}</p>
                    </div>
                    {latestProposal && <StatusBadge status={latestProposal.status} />}
                  </div>

                  <div className="mt-auto pt-6 border-t border-white/5 flex items-center justify-between">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Total Versions</p>
                      <p className="text-sm font-semibold text-white">{group.proposals.length} Version(s)</p>
                    </div>
                    
                    <button className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-gray-400 group-hover:bg-[#0d9488] group-hover:text-white transition">
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ProposalList;
