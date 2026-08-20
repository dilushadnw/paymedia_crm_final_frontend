import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  FileText,
  ArrowLeft,
  Calendar,
  ChevronRight,
  Plus
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  getProposalsByOpportunity,
  type ProposalResponse,
  type ProposalStatus,
} from "../../services/proposalService";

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

const ProposalHistoryPage: React.FC = () => {
  const { opportunityId } = useParams<{ opportunityId: string }>();
  const navigate = useNavigate();

  const [proposals, setProposals] = useState<ProposalResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!opportunityId) return;
    setLoading(true);
    getProposalsByOpportunity(opportunityId)
      .then(res => {
        // Backend sends DESC (newest first). User wants ASC (v1 onwards).
        setProposals(res.reverse());
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [opportunityId]);

  const oppName = proposals.length > 0 ? proposals[0].opportunityName : "Loading...";
  const orgName = proposals.length > 0 ? proposals[0].organizationName : "";

  return (
    <DashboardLayout pageTitle="Proposal History">
      <div className="flex flex-col h-full max-w-5xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/5 pb-6">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate("/proposals")}
              className="p-2 rounded-xl bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 transition"
            >
              <ArrowLeft size={20} />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">{oppName}</h1>
              <p className="text-gray-400 text-sm mt-1">
                Proposal Version History for <span className="text-white font-semibold">{orgName}</span>
              </p>
            </div>
          </div>
          
          <button
            onClick={() => navigate(`/proposals/new?opportunityId=${opportunityId}`)}
            className="flex items-center gap-2 bg-[#0d9488] hover:bg-[#0f766e] text-white px-4 py-2.5 rounded-xl font-semibold text-sm transition shadow-lg shadow-teal-900/20"
          >
            <Plus size={16} />
            Create New Proposal
          </button>
        </div>

        {/* Timeline */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-[#0d9488] border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : proposals.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 bg-[#15171e] border border-white/5 rounded-2xl">
            <FileText size={48} className="text-gray-600 mb-4" />
            <p className="text-gray-400 font-semibold">No proposals found for this opportunity.</p>
          </div>
        ) : (
          <div className="relative border-l border-white/10 ml-4 md:ml-8 space-y-10 pb-10">
            {proposals.map((p, idx) => (
              <div key={p.id} className="relative pl-8 md:pl-12 group cursor-pointer" onClick={() => navigate(`/proposals/${p.id}`)}>
                {/* Timeline Dot */}
                <div className="absolute -left-3 top-2 w-6 h-6 rounded-full bg-[#1e2028] border-2 border-[#0d9488] flex items-center justify-center z-10 group-hover:scale-125 transition-transform">
                  <div className="w-2 h-2 rounded-full bg-[#0d9488]" />
                </div>
                
                {/* Content Card */}
                <div className="bg-[#15171e] border border-white/5 group-hover:border-[#0d9488]/50 rounded-2xl p-6 transition shadow-sm relative overflow-hidden">
                  
                  {/* Version Number Background (Decorative) */}
                  <div className="absolute -right-4 -top-6 text-[100px] font-black text-white/[0.02] select-none pointer-events-none">
                    {p.version}
                  </div>

                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4 relative z-10">
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <span className="px-2.5 py-1 rounded bg-white/5 text-white text-xs font-bold font-mono border border-white/10">
                          {p.version}
                        </span>
                        <h3 className="text-lg font-bold text-white group-hover:text-[#0d9488] transition">
                          {p.proposalName}
                        </h3>
                      </div>
                      <p className="text-sm text-gray-500 font-mono">{p.proposalCode}</p>
                    </div>
                    <StatusBadge status={p.status} />
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 relative z-10">
                    <div className="flex items-center gap-2 text-sm text-gray-300">
                      <Calendar size={14} className="text-gray-500" />
                      {formatDate(p.createdAt)}
                    </div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                      <span className="text-[#0d9488] font-bold text-xs">LKR</span>
                      <span>{formatCurrency(p.totalValue)}</span>
                    </div>
                  </div>

                  {p.amendmentNotes && idx > 0 && (
                    <div className="mt-5 p-4 rounded-xl bg-amber-500/5 border border-amber-500/10 relative z-10">
                      <p className="text-xs font-bold text-amber-500 uppercase tracking-wider mb-1">Amendment Notes</p>
                      <p className="text-sm text-amber-200/70">{p.amendmentNotes}</p>
                    </div>
                  )}

                  <div className="mt-5 pt-4 border-t border-white/5 flex items-center justify-end text-sm text-[#0d9488] font-semibold opacity-0 group-hover:opacity-100 transition relative z-10">
                    View Document <ChevronRight size={16} className="ml-1" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ProposalHistoryPage;
