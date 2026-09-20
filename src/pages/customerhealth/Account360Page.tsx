import { useState, useEffect } from "react";
import type { ReactNode } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Mail,
  GitBranch,
  ArrowLeft,
  CheckCircle,
  Info,
  AlertCircle,
  Share2,
  Map,
  Building2,
  ChevronDown,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";
import { customerHealthService } from "../../services/customerHealthService";
import { getOrganizations } from "../../services/organizationService";
import type {
  Account360Intelligence,
  EngagementTimelineEvent,
  EventSeverity,
  StakeholderRelationship,
} from "../../types/customerHealth";
import type { OrganizationResponse } from "../../services/organizationService";

// ── Gauge SVG Component ───────────────────────────────────────────────────────

function HealthGauge({ score }: { score: number }) {
  const clamp = Math.max(0, Math.min(100, score));
  const R = 70;
  const cx = 100;
  const cy = 100;
  const startAngle = 215;
  const sweepAngle = 250;

  function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
    const s = polarToCartesian(cx, cy, r, startDeg);
    const e = polarToCartesian(cx, cy, r, endDeg);
    const largeArc = endDeg - startDeg > 180 ? 1 : 0;
    return `M ${s.x} ${s.y} A ${r} ${r} 0 ${largeArc} 1 ${e.x} ${e.y}`;
  }

  const trackEnd = startAngle + sweepAngle;
  const fillEnd = startAngle + (clamp / 100) * sweepAngle;
  const needleAngle = startAngle + (clamp / 100) * sweepAngle;
  const needleEnd = polarToCartesian(cx, cy, 52, needleAngle);
  const needleBase = polarToCartesian(cx, cy, 0, needleAngle);
  const fillColor = clamp > 70 ? "#10b981" : clamp >= 50 ? "#f59e0b" : "#f43f5e";

  return (
    <svg viewBox="0 0 200 130" className="w-48 h-auto drop-shadow-xl">
      <path d={arcPath(cx, cy, R, startAngle, trackEnd)} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={14} strokeLinecap="round" className="gauge-track-bg" />
      <path d={arcPath(cx, cy, R, startAngle + sweepAngle * 0.7, trackEnd)} fill="none" stroke="rgba(16,185,129,0.15)" strokeWidth={14} strokeLinecap="round" />
      <path d={arcPath(cx, cy, R, startAngle + sweepAngle * 0.5, startAngle + sweepAngle * 0.7)} fill="none" stroke="rgba(245,158,11,0.15)" strokeWidth={14} strokeLinecap="round" />
      <path d={arcPath(cx, cy, R, startAngle, startAngle + sweepAngle * 0.5)} fill="none" stroke="rgba(244,63,94,0.15)" strokeWidth={14} strokeLinecap="round" />
      {clamp > 0 && (
        <path d={arcPath(cx, cy, R, startAngle, fillEnd)} fill="none" stroke={fillColor} strokeWidth={14} strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 6px ${fillColor})` }} />
      )}
      <line x1={needleBase.x} y1={needleBase.y} x2={needleEnd.x} y2={needleEnd.y} stroke="white" strokeWidth={2.5} strokeLinecap="round" opacity={0.9} className="gauge-needle" />
      <circle cx={cx} cy={cy} r={5} fill="white" opacity={0.9} className="gauge-needle-dot" />
      <text x={cx} y={cy + 22} textAnchor="middle" fill="white" fontSize={22} fontWeight={700} className="gauge-score">{clamp}</text>
      <text x={cx} y={cy + 36} textAnchor="middle" fill="#6b7280" fontSize={9} className="gauge-subscore">/100</text>
    </svg>
  );
}

// ── Timeline Event Card ───────────────────────────────────────────────────────

const SEVERITY_CONFIG: Record<EventSeverity, { dot: string; border: string; icon: ReactNode; badge: string }> = {
  CRITICAL: { dot: "bg-rose-500", border: "border-rose-500/30", badge: "bg-rose-500/15 text-rose-400", icon: <AlertTriangle size={14} className="text-rose-400" /> },
  WARNING:  { dot: "bg-amber-500", border: "border-amber-500/30", badge: "bg-amber-500/15 text-amber-400", icon: <AlertCircle size={14} className="text-amber-400" /> },
  INFO:     { dot: "bg-sky-500", border: "border-sky-500/30", badge: "bg-sky-500/15 text-sky-400", icon: <Info size={14} className="text-sky-400" /> },
  SUCCESS:  { dot: "bg-blue-500", border: "border-blue-500/30", badge: "bg-blue-500/15 text-blue-400", icon: <CheckCircle size={14} className="text-blue-400" /> },
};

function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function TimelineCard({ event, onNavigate }: { event: EngagementTimelineEvent; onNavigate: (path: string) => void }) {
  const cfg = SEVERITY_CONFIG[event.severity];

  const getModuleRoute = () => {
    switch (event.sourceModule) {
      case "SUPPORT_TICKET": return "/support-tickets";
      case "AGREEMENT": return "/agreements";
      case "BILLING": return "/billing";
      case "PROJECT": return "/projects";
      case "COMMUNICATION": return "/communication";
      default: return null;
    }
  };

  const getModuleLabel = () => {
    switch (event.sourceModule) {
      case "SUPPORT_TICKET": return "View Support Ticket";
      case "AGREEMENT": return "View Agreement";
      case "BILLING": return "View Billing / Payment";
      case "PROJECT": return "View Project";
      case "COMMUNICATION": return "View Communication";
      default: return null;
    }
  };

  const route = getModuleRoute();
  const label = getModuleLabel();

  return (
    <div className={`relative flex gap-4 p-4 rounded-2xl border bg-white dark:bg-[#1a1d27] border-gray-200/80 dark:border-white/5 ${cfg.border} transition-all hover:border-opacity-60 shadow-xs`}>
      <div className={`mt-1 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${cfg.badge}`}>
        {cfg.icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2 mb-1">
          <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 leading-snug">{event.title}</p>
          <span className="text-[10px] text-gray-500 dark:text-gray-400 shrink-0 mt-0.5">{formatRelativeTime(event.timestamp)}</span>
        </div>
        <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">{event.description}</p>
        <div className="flex items-center gap-2 mt-3 flex-wrap">
          {route && label && (
            <button
              onClick={() => onNavigate(route)}
              className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-500/10 hover:bg-blue-100 dark:hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 text-xs font-semibold border border-blue-200 dark:border-blue-500/20 transition-all flex items-center gap-1.5"
            >
              {label} →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Org Picker Dropdown ───────────────────────────────────────────────────────

function OrgPicker({ orgs, selectedId, onSelect }: {
  orgs: OrganizationResponse[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = orgs.find(o => o.id === selectedId);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 border border-gray-200 dark:border-white/10 text-sm text-gray-700 dark:text-gray-300 shadow-xs transition-all"
      >
        <Building2 size={14} className="text-blue-600 dark:text-blue-400" />
        {selected?.organizationName ?? "Select Organization"}
        <ChevronDown size={13} className={`ml-1 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 w-72 bg-white dark:bg-[#1a1d27] border border-gray-200 dark:border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden">
          <div className="max-h-64 overflow-y-auto py-2">
            {orgs.map(org => (
              <button
                key={org.id}
                onClick={() => { onSelect(org.id); setOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-white/5 transition-colors ${org.id === selectedId ? "text-blue-600 dark:text-blue-400 font-semibold" : "text-gray-700 dark:text-gray-300"}`}
              >
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-xs font-bold text-white shrink-0">
                  {org.organizationName.charAt(0)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{org.organizationName}</p>
                  {org.accountTier && <p className="text-[10px] text-gray-500">{org.accountTier}</p>}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function Account360Page() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [orgs, setOrgs] = useState<OrganizationResponse[]>([]);
  const [currentId, setCurrentId] = useState<string>(id ?? "");
  const [data, setData] = useState<Account360Intelligence | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load real organizations for the picker
  useEffect(() => {
    getOrganizations(0, 100)
      .then(res => {
        const list = res.content ?? [];
        setOrgs(list);
        if (list.length > 0 && (!currentId || currentId.startsWith("ACC-"))) {
          setCurrentId(list[0].id);
        }
      })
      .catch(() => {});
  }, []);

  // Load account 360 data when currentId changes
  useEffect(() => {
    if (!currentId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    customerHealthService
      .getAccount360Intelligence(currentId)
      .then(setData)
      .catch(() => {
        setError("Unable to load intelligence data for this organization.");
      })
      .finally(() => setLoading(false));
  }, [currentId]);

  function handleOrgSelect(orgId: string) {
    setCurrentId(orgId);
    navigate(`/accounts/${orgId}/health`, { replace: true });
  }

  const health = data?.healthScore;
  const contacts = data?.keyContacts ?? [];
  const timeline = data?.timeline ?? [];

  const statusLabel = health?.status === "CRITICAL" ? "CRITICAL" : health?.status === "AT_RISK" ? "AT RISK" : "HEALTHY";
  const statusColors: Record<string, string> = {
    "CRITICAL": "bg-rose-500/15 text-rose-400 border-rose-500/30",
    "AT RISK":  "bg-amber-500/15 text-amber-400 border-amber-500/30",
    "HEALTHY":  "bg-blue-500/15 text-blue-400 border-blue-500/30",
  };

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-[#0d0f16] text-slate-900 dark:text-white overflow-hidden">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar />
        <main className="flex-1 overflow-y-auto p-6">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-5">
            <button onClick={() => navigate("/health-scorecard")} className="flex items-center gap-1.5 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
              <ArrowLeft size={14} /> Health Scorecard
            </button>
            <span>/</span>
            <span className="text-gray-700 dark:text-gray-300 font-medium">{health?.accountName ?? currentId}</span>
          </div>

          {/* Top bar */}
          <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{health?.accountName ?? "Account 360 View"}</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{health?.accountTier ?? "High-Value Strategic Account"}</p>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              {/* Real org picker */}
              {orgs.length > 0 && (
                <OrgPicker orgs={orgs} selectedId={currentId} onSelect={handleOrgSelect} />
              )}
              <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 border border-gray-200 dark:border-white/10 text-sm text-gray-700 dark:text-gray-300 shadow-xs transition-all">
                <Share2 size={14} /> Share Profile
              </button>
              <button
                onClick={() => navigate(`/accounts/${currentId}/stakeholder-map`)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 text-white text-sm font-semibold transition-all shadow-lg shadow-blue-500/20"
              >
                <Map size={14} /> View Account Map
              </button>
            </div>
          </div>

          {error && (
            <div className="p-4 mb-5 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-600 dark:text-rose-300 text-sm">{error}</div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Left column */}
            <div className="lg:col-span-2 space-y-5">
              {/* Health Gauge Card */}
              <div className="bg-white dark:bg-[#13151f] border border-gray-200/80 dark:border-white/5 rounded-2xl p-6 shadow-sm">
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-4">Account Health Score</p>
                {loading ? (
                  <div className="animate-pulse space-y-3">
                    <div className="h-32 bg-gray-100 dark:bg-white/5 rounded-xl" />
                    <div className="h-6 bg-gray-100 dark:bg-white/5 rounded w-1/2 mx-auto" />
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-3">
                    <HealthGauge score={health?.score ?? 0} />
                    <span className={`px-3 py-1 rounded-lg text-xs font-bold border ${statusColors[statusLabel]}`}>
                      {statusLabel}
                    </span>
                    {health?.churnProbability != null && (
                      <div className="w-full mt-2 p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-gray-200/80 dark:border-white/5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-600 dark:text-gray-400 font-medium">Churn Probability</span>
                          <span className="font-bold text-rose-600 dark:text-rose-400">{Math.round(health.churnProbability * 100)}%</span>
                        </div>
                        <div className="mt-2 h-1.5 bg-gray-200 dark:bg-white/10 rounded-full overflow-hidden">
                          <div className="h-full rounded-full bg-rose-500" style={{ width: `${Math.round(health.churnProbability * 100)}%` }} />
                        </div>
                        <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-2">{health.primaryChurnDriver}</p>
                      </div>
                    )}
                    {/* Show real org details from health score */}
                    {health && (
                      <div className="w-full mt-1 p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-gray-200/80 dark:border-white/5 text-xs text-gray-600 dark:text-gray-400 space-y-1.5">
                        <div className="flex justify-between">
                          <span>Assigned Manager</span>
                          <span className="text-gray-900 dark:text-gray-200 font-semibold">{health.assignedManager}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Last Calculated</span>
                          <span className="text-gray-900 dark:text-gray-200 font-semibold">
                            {health.lastCalculatedAt ? new Date(health.lastCalculatedAt).toLocaleDateString() : "—"}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Key Contacts Widget — now from real Contact records */}
              <div className="bg-white dark:bg-[#13151f] border border-gray-200/80 dark:border-white/5 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-widest">Key Contacts</p>
                  <span className="text-[10px] text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-white/5 px-2 py-1 rounded-lg font-medium">
                    {contacts.length} {contacts.length === 1 ? "contact" : "contacts"}
                  </span>
                </div>
                {loading ? (
                  <div className="space-y-3">
                    {[...Array(2)].map((_, i) => <div key={i} className="animate-pulse h-12 bg-gray-100 dark:bg-white/5 rounded-xl" />)}
                  </div>
                ) : contacts.length === 0 ? (
                  <div className="text-center py-6">
                    <p className="text-sm text-gray-500">No contacts found.</p>
                    <p className="text-xs text-gray-400 mt-1">Add contacts to this organization to see them here.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {contacts.slice(0, 5).map((c: StakeholderRelationship) => (
                      <div key={c.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-all group">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0
                          ${c.sentiment === "FRUSTRATED_RISK" ? "bg-gradient-to-br from-rose-600 to-rose-800"
                            : c.sentiment === "POSITIVE" ? "bg-gradient-to-br from-blue-600 to-blue-800"
                            : "bg-gradient-to-br from-blue-600 to-blue-800"}`}>
                          {c.contactName.split(" ").map(w => w[0]).join("").slice(0, 2)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-gray-200 truncate">{c.contactName}</p>
                          <p className="text-[11px] text-gray-500 truncate">{c.designation}</p>
                        </div>
                        <button className="opacity-0 group-hover:opacity-100 w-7 h-7 rounded-lg flex items-center justify-center bg-gray-100 dark:bg-white/5 hover:bg-blue-50 dark:hover:bg-blue-500/20 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-all">
                          <Mail size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right column: Timeline */}
            <div className="lg:col-span-3">
              <div className="bg-white dark:bg-[#13151f] border border-gray-200/80 dark:border-white/5 rounded-2xl p-6 h-full shadow-sm">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-200">Relationship Engagement Timeline</h2>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Real-time ledger of support tickets, SLA events, and relationship milestones.
                    </p>
                  </div>
                  <GitBranch size={15} className="text-gray-400 dark:text-gray-500" />
                </div>

                {loading ? (
                  <div className="space-y-4">
                    {[...Array(4)].map((_, i) => <div key={i} className="animate-pulse h-20 bg-gray-100 dark:bg-white/5 rounded-2xl" />)}
                  </div>
                ) : timeline.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <GitBranch size={32} className="text-gray-400 mb-3" />
                    <p className="text-sm text-gray-500">No events recorded yet.</p>
                    <p className="text-xs text-gray-400 mt-1">SLA breaches, support tickets, and QBRs will appear here automatically.</p>
                  </div>
                ) : (
                  <div className="space-y-4 max-h-[540px] overflow-y-auto pr-1 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-gray-200 dark:scrollbar-thumb-white/10">
                    {timeline.map((event: EngagementTimelineEvent) => (
                      <TimelineCard key={event.id} event={event} onNavigate={navigate} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
