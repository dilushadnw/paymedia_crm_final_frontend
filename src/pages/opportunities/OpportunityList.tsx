import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Calendar,
  Filter,
  Target,
  DollarSign,
  MoreVertical,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  getOpportunities,
  deleteOpportunity,
  type OpportunityResponse,
  type OpportunityStage,
} from "../../services/opportunityService";
import { useAuth } from "../../context/AuthContext";
import NewOpportunityModal from "./NewOpportunityModal";

// ── Stage column config ───────────────────────────────────────────────────────

type KanbanColumn = {
  stage: OpportunityStage;
  label: string;
  color: string;
  headerColor: string;
};

const COLUMNS: KanbanColumn[] = [
  {
    stage: "QUALIFICATION",
    label: "Qualification",
    color: "border-teal-500/30",
    headerColor: "text-teal-400",
  },
  {
    stage: "PROPOSAL_IN_PROGRESS",
    label: "Proposal In-Progress",
    color: "border-violet-500/30",
    headerColor: "text-violet-400",
  },
  {
    stage: "PROPOSAL_SENT",
    label: "Proposal Sent",
    color: "border-blue-500/30",
    headerColor: "text-blue-400",
  },
  {
    stage: "NEGOTIATION",
    label: "Negotiation",
    color: "border-amber-500/30",
    headerColor: "text-amber-400",
  },
  {
    stage: "CLOSED_WON",
    label: "Closed Won",
    color: "border-emerald-500/30",
    headerColor: "text-emerald-400",
  },
  {
    stage: "CLOSED_LOST",
    label: "Closed Lost",
    color: "border-rose-500/30",
    headerColor: "text-rose-400",
  },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

const formatValue = (val?: number, currency = "USD") => {
  if (val == null) return "—";
  if (val >= 1_000_000) return `${currency} ${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000)     return `${currency} ${(val / 1_000).toFixed(0)}K`;
  return `${currency} ${val.toLocaleString()}`;
};

const formatDate = (date?: string) => {
  if (!date) return null;
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
};

const initials = (name: string) =>
  name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

const avatarColor = (name: string) => {
  const colors = [
    "from-teal-500 to-cyan-600",
    "from-violet-500 to-purple-600",
    "from-rose-500 to-pink-600",
    "from-amber-500 to-orange-600",
    "from-blue-500 to-indigo-600",
  ];
  return colors[name.charCodeAt(0) % colors.length];
};

// ── Badge for source / new opp ────────────────────────────────────────────────
const Badge: React.FC<{ text: string; color: string }> = ({ text, color }) => (
  <span
    className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${color}`}
  >
    {text}
  </span>
);

// ── Opportunity Card ──────────────────────────────────────────────────────────
const OppCard: React.FC<{
  opp: OpportunityResponse;
  onView: () => void;
  onDelete: () => void;
}> = ({ opp, onView, onDelete }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const isNew = (() => {
    const diff = Date.now() - new Date(opp.createdAt).getTime();
    return diff < 24 * 60 * 60 * 1000 * 3; // within 3 days
  })();

  return (
    <div className="bg-[#15171e] border border-white/5 rounded-2xl p-4 hover:border-white/10 transition-all hover:shadow-lg hover:shadow-black/30 group relative">
      {/* Badges */}
      <div className="flex items-center gap-2 mb-2.5 flex-wrap">
        {isNew && <Badge text="New Opp" color="bg-teal-500/10 text-teal-400 border-teal-500/20" />}
        {opp.projectType && (
          <Badge
            text={opp.projectType.split(" ")[0]}
            color="bg-blue-500/10 text-blue-400 border-blue-500/20"
          />
        )}
        {opp.leadId && (
          <Badge text="From Lead" color="bg-purple-500/10 text-purple-400 border-purple-500/20" />
        )}
      </div>

      {/* Name + Org */}
      <button
        id={`opp-name-${opp.id}`}
        onClick={onView}
        className="text-left w-full mb-0.5"
      >
        <h3 className="text-sm font-bold text-white hover:text-teal-400 transition leading-tight">
          {opp.opportunityName}
        </h3>
      </button>
      {opp.organizationName && (
        <p className="text-xs text-teal-400 mb-3">{opp.organizationName}</p>
      )}

      {/* Target Value */}
      <div className="mb-3">
        <p className="text-[10px] text-gray-500 uppercase font-bold tracking-widest mb-0.5">
          Target Value
        </p>
        <p className="text-lg font-extrabold text-teal-400 leading-tight">
          {formatValue(opp.targetValue, opp.currency)}
        </p>
      </div>

      {/* Footer — Owner avatar + close date */}
      <div className="flex items-center justify-between">
        {opp.ownerName ? (
          <div
            className={`h-7 w-7 rounded-full bg-gradient-to-br ${avatarColor(opp.ownerName)} flex items-center justify-center text-white font-bold text-[10px] shadow`}
            title={opp.ownerName}
          >
            {initials(opp.ownerName)}
          </div>
        ) : (
          <div className="h-7 w-7 rounded-full bg-white/10 flex items-center justify-center">
            <Target size={12} className="text-gray-500" />
          </div>
        )}

        {opp.expectedCloseDate && (
          <div className="flex items-center gap-1 text-[11px] text-gray-500">
            <Calendar size={11} />
            <span>{formatDate(opp.expectedCloseDate)}</span>
          </div>
        )}
      </div>

      {/* Actions menu */}
      <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition">
        <button
          onClick={(e) => { e.stopPropagation(); setMenuOpen((v) => !v); }}
          className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-white/10 transition"
        >
          <MoreVertical size={14} />
        </button>
        {menuOpen && (
          <div className="absolute right-0 top-8 z-20 bg-[#1e2028] border border-white/10 rounded-xl shadow-2xl py-1 w-36">
            <button
              onClick={() => { onView(); setMenuOpen(false); }}
              className="w-full text-left px-4 py-2 text-xs text-gray-300 hover:bg-white/5 hover:text-white transition"
            >
              View Details
            </button>
            <div className="border-t border-white/5 my-1" />
            <button
              onClick={() => { onDelete(); setMenuOpen(false); }}
              className="w-full text-left px-4 py-2 text-xs text-rose-400 hover:bg-rose-500/10 transition"
            >
              Archive
            </button>
          </div>
        )}
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
      )}
    </div>
  );
};

// ── Main Component ────────────────────────────────────────────────────────────

const OpportunityList: React.FC = () => {
  const navigate = useNavigate();
  const { userEmail } = useAuth();

  const [opportunities, setOpportunities] = useState<OpportunityResponse[]>([]);
  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState<string | null>(null);
  const [showModal, setShowModal]         = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [search, setSearch]               = useState("");
  const [showFilter, setShowFilter]       = useState(false);
  const [stageFilter, setStageFilter]     = useState("");

  const fetchOpportunities = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getOpportunities(
        0, 200,
        search || undefined,
        stageFilter || undefined
      );
      setOpportunities(data.content);
    } catch {
      setError("Failed to load opportunities.");
    } finally {
      setLoading(false);
    }
  }, [search, stageFilter]);

  useEffect(() => { fetchOpportunities(); }, [fetchOpportunities]);

  const handleDelete = async (id: string) => {
    try {
      await deleteOpportunity(id);
      setDeleteConfirm(null);
      fetchOpportunities();
    } catch {
      setError("Failed to archive opportunity.");
    }
  };

  // Group by stage for Kanban
  const byStage = (stage: OpportunityStage) =>
    opportunities.filter((o) => o.stage === stage);

  const visibleColumns = stageFilter
    ? COLUMNS.filter((c) => c.stage === stageFilter)
    : COLUMNS;

  return (
    <DashboardLayout pageTitle="Opportunity Management">
      <div className="h-full flex flex-col">

        {/* ── Header ────────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 shrink-0">
          <div>
            <h1 className="text-2xl font-bold text-white">Opportunities</h1>
            <p className="text-gray-500 text-sm mt-1">
              Manage your enterprise sales pipeline and deal flow.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              id="opp-filter-btn"
              onClick={() => setShowFilter((v) => !v)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all
                ${showFilter
                  ? "bg-teal-500/10 border-teal-500/40 text-teal-300"
                  : "bg-white/5 border-white/10 text-gray-300 hover:border-white/20 hover:text-white"}`}
            >
              <Filter size={15} />
              Filter
            </button>
            <button
              id="opp-new-btn"
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 bg-teal-600 text-white px-5 py-2.5 rounded-xl hover:bg-teal-500 transition active:scale-[0.98] shadow-lg shadow-teal-600/20 font-semibold text-sm"
            >
              <Plus size={16} />
              New Opportunity
            </button>
          </div>
        </div>

        {/* Filter bar */}
        {showFilter && (
          <div className="mb-4 flex flex-wrap gap-3 shrink-0">
            <input
              type="text"
              placeholder="Search opportunities..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="px-4 py-2 bg-[#15171e] border border-white/5 rounded-xl text-sm text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition w-64"
            />
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="px-4 py-2 bg-[#15171e] border border-white/5 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 appearance-none cursor-pointer"
            >
              <option value="">All Stages</option>
              {COLUMNS.map((c) => (
                <option key={c.stage} value={c.stage}>{c.label}</option>
              ))}
            </select>
            {(search || stageFilter) && (
              <button
                onClick={() => { setSearch(""); setStageFilter(""); }}
                className="px-3 py-2 text-xs text-rose-400 hover:text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-xl transition"
              >
                Clear
              </button>
            )}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mb-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-2xl text-sm font-semibold shrink-0">
            {error}
          </div>
        )}

        {/* ── Kanban Board ───────────────────────────────────────── */}
        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-solid border-teal-500 border-r-transparent" />
          </div>
        ) : (
          <div className="flex-1 overflow-x-auto pb-4">
            <div className="flex gap-4 h-full min-w-max">
              {visibleColumns.map((col) => {
                const cards = byStage(col.stage);
                return (
                  <div key={col.stage} className="w-72 flex flex-col flex-shrink-0">
                    {/* Column Header */}
                    <div className={`flex items-center justify-between mb-3 px-1 ${col.headerColor}`}>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-widest">
                          {col.label}
                        </span>
                        <span className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center text-[10px] font-bold text-white">
                          {cards.length}
                        </span>
                      </div>
                      <button className="p-1 rounded text-gray-600 hover:text-gray-400 transition">
                        <MoreVertical size={14} />
                      </button>
                    </div>

                    {/* Cards */}
                    <div className="space-y-3 flex-1 overflow-y-auto pr-1">
                      {cards.length === 0 ? (
                        <div className={`border-2 border-dashed ${col.color} rounded-2xl p-6 text-center`}>
                          <DollarSign size={20} className={`mx-auto mb-2 ${col.headerColor} opacity-40`} />
                          <p className="text-xs text-gray-600">No opportunities</p>
                        </div>
                      ) : (
                        cards.map((opp) => (
                          <OppCard
                            key={opp.id}
                            opp={opp}
                            onView={() => navigate(`/opportunities/${opp.id}`)}
                            onDelete={() => setDeleteConfirm(opp.id)}
                          />
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ── New Opportunity Modal ──────────────────────────────── */}
      <NewOpportunityModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSuccess={fetchOpportunities}
        currentUserName={userEmail ?? "Sales Owner"}
      />

      {/* ── Archive Confirm Modal ──────────────────────────────── */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-[#1a1d26] border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-white font-bold text-lg mb-2">Archive Opportunity?</h3>
            <p className="text-gray-400 text-sm mb-6">
              This opportunity will be soft-deleted and hidden from the pipeline.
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

export default OpportunityList;
