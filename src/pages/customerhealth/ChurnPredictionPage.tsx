import { useState, useEffect } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  TrendingUp,
  TrendingDown,
  Phone,
  Zap,
  CreditCard,
  CheckCircle,
  Clock,
  Filter,
  Users,
  Activity,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";
import { customerHealthService } from "../../services/customerHealthService";
import type {
  ChurnLeaderboard,
  ChurnAccountEntry,
  RetentionPlaybookAction,
  ActionType,
  ActionStatus,
} from "../../types/customerHealth";

// ── Helpers ───────────────────────────────────────────────────────────────────

const ACTION_CONFIG: Record<ActionType, { icon: ReactNode; iconBg: string; cta: string; ctaStyle: string }> = {
  SCHEDULE_CALL: {
    icon: <Phone size={14} />,
    iconBg: "bg-sky-500/15 text-sky-400",
    cta: "Draft Email via AI",
    ctaStyle: "bg-blue-500 hover:bg-blue-400 text-white shadow-blue-500/20",
  },
  DEPLOY_TASKFORCE: {
    icon: <Zap size={14} />,
    iconBg: "bg-violet-500/15 text-violet-400",
    cta: "Trigger Retention Workflow",
    ctaStyle: "bg-blue-500 hover:bg-blue-400 text-white shadow-blue-500/20",
  },
  APPLY_CREDIT: {
    icon: <CreditCard size={14} />,
    iconBg: "bg-amber-500/15 text-amber-400",
    cta: "Send Offer for Approval",
    ctaStyle: "bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10",
  },
};

const STATUS_BADGE: Record<ActionStatus, { label: string; style: string; icon: ReactNode }> = {
  PENDING:     { label: "Pending",     style: "bg-gray-500/15 text-gray-400",   icon: <Clock size={10} /> },
  IN_PROGRESS: { label: "In Progress", style: "bg-amber-500/15 text-amber-400", icon: <Activity size={10} /> },
  RESOLVED:    { label: "Resolved",    style: "bg-blue-500/15 text-blue-400", icon: <CheckCircle size={10} /> },
};

function getRiskColor(prob: number): string {
  if (prob >= 0.75) return "bg-rose-500";
  if (prob >= 0.55) return "bg-amber-500";
  return "bg-blue-500";
}

// ── Playbook Card ─────────────────────────────────────────────────────────────

function PlaybookCard({
  action,
  onExecute,
}: {
  action: RetentionPlaybookAction;
  onExecute: (id: string) => void;
}) {
  const cfg = ACTION_CONFIG[action.actionType];
  const statusCfg = STATUS_BADGE[action.status];
  const executing = false;

  return (
    <div className="bg-slate-50 dark:bg-[#1e2130] border border-gray-200/80 dark:border-white/5 rounded-2xl p-4 hover:border-gray-300 dark:hover:border-white/10 transition-all shadow-xs">
      <div className="flex items-start gap-3 mb-3">
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${cfg.iconBg}`}>
          {cfg.icon}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 leading-snug">{action.actionTitle}</p>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 leading-relaxed">{action.actionDescription}</p>
        </div>
      </div>
      <div className="flex items-center justify-between mt-3">
        <span className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10px] font-medium ${statusCfg.style}`}>
          {statusCfg.icon} {statusCfg.label}
        </span>
        {action.status !== "RESOLVED" && (
          <button
            onClick={() => onExecute(action.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shadow-lg ${cfg.ctaStyle}`}
          >
            {cfg.cta}
          </button>
        )}
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function ChurnPredictionPage() {
  const navigate = useNavigate();
  const [leaderboard, setLeaderboard] = useState<ChurnLeaderboard | null>(null);
  const [selectedAccount, setSelectedAccount] = useState<ChurnAccountEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [executingId, setExecutingId] = useState<string | null>(null);

  useEffect(() => {
    customerHealthService
      .getChurnLeaderboard()
      .then(data => {
        setLeaderboard(data);
        if (data.accounts.length > 0) setSelectedAccount(data.accounts[0]);
      })
      .catch(() => setError("Failed to load churn prediction data."))
      .finally(() => setLoading(false));
  }, []);

  async function handleExecute(actionId: string) {
    setExecutingId(actionId);
    try {
      const res = await customerHealthService.executePlaybookAction(actionId);
      // Update local state
      setLeaderboard(prev => {
        if (!prev) return prev;
        return {
          accounts: prev.accounts.map(acc => ({
            ...acc,
            playbookActions: acc.playbookActions.map(a =>
              a.id === actionId ? { ...a, status: res.newStatus } : a
            ),
          })),
        };
      });
      if (selectedAccount) {
        setSelectedAccount(prev => prev ? ({
          ...prev,
          playbookActions: prev.playbookActions.map(a =>
            a.id === actionId ? { ...a, status: res.newStatus } : a
          ),
        }) : prev);
      }
    } catch {
      // silently handle
    } finally {
      setExecutingId(null);
    }
  }

  const accounts = leaderboard?.accounts ?? [];

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-[#0d0f16] text-slate-900 dark:text-white overflow-hidden">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar />
        <main className="flex-1 overflow-y-auto p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Churn Prediction & Proactive Alert Center</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Preventative intelligence and automated retention playbooks for high-risk accounts.</p>
            </div>
            <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 border border-gray-200 dark:border-white/10 text-sm text-gray-700 dark:text-gray-300 shadow-xs transition-all">
              <Filter size={14} /> Filter View
            </button>
          </div>

          {error && (
            <div className="p-4 mb-5 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-600 dark:text-rose-300 text-sm">{error}</div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 h-[calc(100vh-220px)]">
            {/* ── Leaderboard ── */}
            <div className="lg:col-span-2 flex flex-col bg-white dark:bg-[#13151f] border border-gray-200/80 dark:border-white/5 rounded-2xl overflow-hidden shadow-sm">
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-white/5 shrink-0">
                <div>
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-200">High Churn Probability Leaderboard</h2>
                </div>
                <span className="text-[10px] text-gray-600 dark:text-gray-500 px-2 py-1 bg-gray-100 dark:bg-white/5 rounded-lg font-medium">
                  Showing top {accounts.length} risks
                </span>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-gray-100 dark:divide-white/[0.04] p-3 space-y-1">
                {loading ? (
                  [...Array(4)].map((_, i) => (
                    <div key={i} className="animate-pulse h-20 bg-gray-100 dark:bg-white/5 rounded-2xl my-1" />
                  ))
                ) : accounts.length === 0 ? (
                  <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                    <CheckCircle size={32} className="mx-auto text-blue-600 dark:text-blue-400 mb-2" />
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-300">No High-Risk Customers Currently Detected</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">All accounts are currently operating with stable retention profiles.</p>
                  </div>
                ) : (
                  accounts.map((acc, idx) => {
                    const riskPct = Math.round(acc.churnProbability * 100);
                    const isUp = acc.riskChangePercent > 0;
                    const isSelected = selectedAccount?.accountId === acc.accountId;
                    return (
                      <button
                        key={acc.accountId}
                        onClick={() => setSelectedAccount(acc)}
                        className={`w-full flex items-center gap-3 p-4 rounded-2xl text-left transition-all ${
                          isSelected
                            ? "bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20"
                            : "hover:bg-slate-50 dark:hover:bg-white/[0.03] border border-transparent"
                        }`}
                      >
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-xs font-bold text-white shrink-0">
                          {idx + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">{acc.accountName}</p>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 flex items-center gap-1">
                            {isUp ? <TrendingUp size={10} className="text-rose-600 dark:text-rose-400" /> : <TrendingDown size={10} className="text-blue-600 dark:text-blue-400" />}
                            <span className={isUp ? "text-rose-600 dark:text-rose-400" : "text-blue-600 dark:text-blue-400"}>
                              {isUp ? "+" : ""}{acc.riskChangePercent}% this week
                            </span>
                          </p>
                        </div>
                        <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white ${getRiskColor(acc.churnProbability)}`}>
                          {riskPct}% Churn Risk
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* ── Playbook Panel ── */}
            <div className="lg:col-span-3 flex flex-col bg-white dark:bg-[#13151f] border border-gray-200/80 dark:border-white/5 rounded-2xl overflow-hidden shadow-sm">
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-white/5 shrink-0">
                <div>
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-200">System-Recommended Retention Playbook</h2>
                </div>
                {selectedAccount && (
                  <span className={`text-xs font-bold px-3 py-1 rounded-xl ${getRiskColor(selectedAccount.churnProbability)} text-white`}>
                    {Math.round(selectedAccount.churnProbability * 100)}% RISK
                  </span>
                )}
              </div>

              {selectedAccount ? (
                <div className="flex-1 overflow-y-auto p-5">
                  <div className="flex items-center gap-3 mb-5 pb-4 border-b border-gray-100 dark:border-white/5">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-sm font-bold text-white">
                      {selectedAccount.accountName.charAt(0)}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-gray-100">{selectedAccount.accountName}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{selectedAccount.accountTier}</p>
                    </div>
                    <button
                      onClick={() => navigate(`/accounts/${selectedAccount.accountId}/health`)}
                      className="ml-auto px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 text-gray-700 dark:text-gray-300 text-xs border border-gray-200 dark:border-white/10 transition-all font-medium"
                    >
                      View 360°
                    </button>
                  </div>

                  {selectedAccount.playbookActions.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <Users size={32} className="text-gray-400 mb-3" />
                      <p className="text-sm text-gray-500 dark:text-gray-400">No playbook actions available for this account.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {selectedAccount.playbookActions.map(action => (
                        <PlaybookCard
                          key={action.id}
                          action={executingId === action.id ? { ...action } : action}
                          onExecute={handleExecute}
                        />
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center text-gray-500 dark:text-gray-400 text-sm">
                  Select an account from the leaderboard to view its playbook.
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
