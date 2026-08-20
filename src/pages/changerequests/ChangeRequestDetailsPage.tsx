import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { AlertTriangle, Banknote, CalendarClock, CheckCircle2, FileClock, FileText, HelpCircle, ShieldCheck, UsersRound, XCircle, ChevronDown, FilePlus } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  approveChangeRequest,
  getChangeRequest,
  rejectChangeRequest,
  requestClarification,
  type ChangeRequest,
  type ChangeRequestStatus,
} from "../../services/changeRequestService";
import { StatusPill } from "./ChangeRequestListPage";

const currency = (value?: number) => new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR", maximumFractionDigits: 0 }).format(value ?? 0);

const ChangeRequestDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<ChangeRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);

  const load = async () => {
    if (!id) return;
    setLoading(true);
    try {
      setItem(await getChangeRequest(id));
    } catch {
      setToast({ text: "Unable to load change request.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  const act = async (kind: "approve" | "reject" | "clarify") => {
    if (!id) return;
    const comments = window.prompt(kind === "approve" ? "Approval comments" : kind === "reject" ? "Rejection reason" : "Clarification request");
    if (comments === null) return;
    setSaving(true);
    try {
      const updated = kind === "approve" ? await approveChangeRequest(id, comments) : kind === "reject" ? await rejectChangeRequest(id, comments) : await requestClarification(id, comments);
      setItem(updated);
      setToast({ text: kind === "approve" ? "Approved and project baseline updated." : "Action recorded.", type: "success" });
    } catch (error: any) {
      setToast({ text: error?.response?.data?.message ?? "Action failed.", type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const canAct = item && !["APPROVED", "REJECTED"].includes(item.status);
  const totalImpact = useMemo(() => item?.impact?.financialDelta ?? 0, [item]);

  return (
    <DashboardLayout pageTitle="Change Request Details">
      {loading ? (
        <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" /></div>
      ) : item ? (
        <div className="mx-auto max-w-7xl space-y-5">
          <div className="rounded-xl border border-white/10 bg-[#15171e] p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-teal-500/15 text-teal-300"><FileText size={24} /></div>
                <div>
                  <div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-bold text-white">{item.requestNumber}: {item.title}</h1><StatusPill status={item.status as ChangeRequestStatus} /></div>
                  <p className="mt-2 max-w-3xl text-sm text-gray-400">{item.summary || "No summary provided."}</p>
                  <p className="mt-2 text-xs text-gray-500">{item.projectName} - Requested by {item.requestedByName ?? "System"} - {item.requestedDate ?? "No date"}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                {totalImpact > 0 && (
                  <button
                    onClick={() => navigate("/purchase-orders/new", {
                      state: {
                        projectId: item.projectId,
                        amount: totalImpact,
                        title: `PO for Change Request: ${item.requestNumber}`,
                        description: `Change Request: ${item.title}`
                      }
                    })}
                    className="btn-primary bg-[#0d9488] hover:bg-[#0f766e] flex items-center gap-1.5"
                  >
                    <FilePlus size={15} /> Create PO
                  </button>
                )}
                
                <div className="relative">
                  <button
                    onClick={() => setStatusMenuOpen(!statusMenuOpen)}
                    className="btn-secondary flex items-center gap-1.5"
                  >
                    Set Approval <ChevronDown size={14} />
                  </button>
                  {statusMenuOpen && (
                    <div className="absolute right-0 top-10 z-30 bg-[#1e2028] border border-white/10 rounded-xl shadow-2xl py-1 w-48">
                      <button
                        onClick={() => { act("approve"); setStatusMenuOpen(false); }}
                        className="w-full text-left px-4 py-2.5 text-sm text-emerald-400 hover:bg-white/5 transition flex items-center gap-2"
                      >
                        <CheckCircle2 size={14} /> Approve
                      </button>
                      <button
                        onClick={() => { act("reject"); setStatusMenuOpen(false); }}
                        className="w-full text-left px-4 py-2.5 text-sm text-rose-400 hover:bg-white/5 transition flex items-center gap-2"
                      >
                        <XCircle size={14} /> Reject
                      </button>
                      <button
                        onClick={() => { act("clarify"); setStatusMenuOpen(false); }}
                        className="w-full text-left px-4 py-2.5 text-sm text-amber-400 hover:bg-white/5 transition flex items-center gap-2"
                      >
                        <HelpCircle size={14} /> Clarify
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
 
          <div className="grid gap-4 lg:grid-cols-2">
            <ImpactCard title="Financial Impact" icon={<Banknote size={18} />} value={currency(totalImpact)} accent={totalImpact >= 0 ? "text-teal-300" : "text-rose-300"}>
              <Line label="Hardware" value={currency(item.impact?.hardwareCost)} />
              <Line label="Labor" value={currency(item.impact?.laborCost)} />
              <Line label="License" value={currency(item.impact?.licenseCost)} />
            </ImpactCard>
            <ImpactCard title="Timeline Impact" icon={<CalendarClock size={18} />} value={`${item.impact?.timelineDeltaDays ?? 0} Business Days`} accent={(item.impact?.timelineDeltaDays ?? 0) > 0 ? "text-rose-300" : "text-teal-300"}>
              <div className="mt-4 h-3 rounded-full bg-white/10"><div className="h-3 rounded-full bg-teal-500" style={{ width: `${Math.min(100, Math.abs(item.impact?.timelineDeltaDays ?? 0) * 3 + 25)}%` }} /></div>
              <p className="mt-2 text-xs text-gray-500">Project duration recalculates against the current target baseline.</p>
            </ImpactCard>
          </div>
 
          <div className="grid gap-3 md:grid-cols-3">
            <Mini icon={<ShieldCheck size={18} />} label="Security Impact" value={item.impact?.securityImpact || "No material change"} />
            <Mini icon={<UsersRound size={18} />} label="Resource Load" value={`${item.impact?.resourceDelta ?? 0} resources - ${item.impact?.requiredResources || "Unspecified"}`} />
            <Mini icon={<AlertTriangle size={18} />} label="Risk Level" value={`${item.impact?.riskLevel ?? "LOW"} - ${item.impact?.riskAssessment || "Network/project risk only"}`} />
          </div>
 
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
            {/* Requested Changes */}
            <div className="rounded-xl border border-white/10 bg-[#15171e] p-6 flex flex-col justify-between">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2 border-b border-white/5 pb-3">
                  <FileText className="text-teal-400" size={18} />
                  Requested Changes
                </h2>
                {item.requestedChanges ? (
                  <div className="mt-4 p-4 rounded-xl bg-white/[0.02] border border-white/5 whitespace-pre-wrap text-sm leading-7 text-gray-300 font-sans">
                    {item.requestedChanges}
                  </div>
                ) : (
                  <div className="mt-8 text-center py-8">
                    <AlertTriangle size={32} className="mx-auto text-gray-500 mb-2" />
                    <p className="text-sm text-gray-400 font-medium">No detailed changes provided.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Approval Timeline */}
            <div className="rounded-xl border border-white/10 bg-[#15171e] p-6">
              <h2 className="text-lg font-bold text-white flex items-center gap-2 border-b border-white/5 pb-3 mb-5">
                <FileClock className="text-teal-400" size={18} />
                Approval Timeline
              </h2>
              <div className="max-h-[400px] overflow-y-auto pr-2">
                <div className="relative border-l-2 border-white/10 ml-3 space-y-6 pb-2 pt-2">
                  {item.timeline.map((entry, index) => {
                    const isCreated = entry.action === "CREATED" || entry.action === "SUBMITTED";
                    const isApproved = entry.action === "APPROVED";
                    const isRejected = entry.action === "REJECTED";
                    const isClarify = entry.action === "CLARIFICATION_REQUESTED";
  
                    let dotColor = "border-blue-500 bg-blue-500/10 text-blue-400";
                    let bgPill = "bg-blue-500/10 text-blue-300 border-blue-500/20";
                    if (isApproved) {
                      dotColor = "border-emerald-500 bg-emerald-500/10 text-emerald-400";
                      bgPill = "bg-emerald-500/10 text-emerald-300 border-emerald-500/20";
                    } else if (isRejected) {
                      dotColor = "border-rose-500 bg-rose-500/10 text-rose-400";
                      bgPill = "bg-rose-500/10 text-rose-300 border-rose-500/20";
                    } else if (isClarify) {
                      dotColor = "border-amber-500 bg-amber-500/10 text-amber-400";
                      bgPill = "bg-amber-500/10 text-amber-300 border-amber-500/20";
                    }
  
                    return (
                      <div key={`${entry.action}-${index}`} className="relative pl-6">
                        {/* Timeline Dot */}
                        <div className={`absolute -left-[9px] top-1.5 w-4 h-4 rounded-full border-2 bg-[#15171e] ${dotColor} z-10`} />
                        
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${bgPill}`}>
                              {entry.action.replaceAll("_", " ")}
                            </span>
                            <span className="text-[10px] text-gray-500">
                              {entry.createdAt?.slice(0, 16).replace("T", " ")}
                            </span>
                          </div>
                          
                          <p className="text-xs text-gray-400 font-medium">
                            By <span className="text-white font-semibold">{entry.actorName}</span>
                          </p>
  
                          {entry.details && (
                            <div className="mt-1 p-2.5 rounded-lg bg-white/5 border border-white/5 text-xs text-gray-300">
                              {entry.details}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
 
          {canAct && <div className="sticky bottom-0 -mx-6 flex flex-wrap items-center justify-end gap-3 border-t border-white/10 bg-[#0f1117]/95 px-6 py-4 backdrop-blur">
            {totalImpact > 0 && (
              <button
                onClick={() => navigate("/purchase-orders/new", {
                  state: {
                    projectId: item.projectId,
                    amount: totalImpact,
                    title: `PO for Change Request: ${item.requestNumber}`,
                    description: `Change Request: ${item.title}`
                  }
                })}
                className="btn-primary bg-[#0d9488] hover:bg-[#0f766e] flex items-center gap-1.5"
              >
                <FilePlus size={16} /> Create PO
              </button>
            )}
            <button disabled={saving} onClick={() => act("reject")} className="btn-secondary"><XCircle size={16} /> Reject Request</button>
            <button disabled={saving} onClick={() => act("clarify")} className="btn-secondary"><HelpCircle size={16} /> Request Clarification</button>
            <span className="text-xs text-gray-500">Final approval required by {item.approvalRequiredBy || "authorized approver"}</span>
            <button disabled={saving} onClick={() => act("approve")} className="btn-primary"><CheckCircle2 size={16} /> Approve & Update Project Baseline</button>
          </div>}
        </div>
      ) : <div className="text-gray-400">Change request not found.</div>}
      {toast && <div className={`fixed bottom-6 right-6 rounded-lg border px-4 py-3 text-sm font-semibold ${toast.type === "success" ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200" : "border-rose-500/30 bg-rose-500/10 text-rose-200"}`}>{toast.text}</div>}
    </DashboardLayout>
  );
};

const ImpactCard = ({ title, icon, value, accent, children }: { title: string; icon: React.ReactNode; value: string; accent: string; children: React.ReactNode }) => <div className="rounded-xl border border-white/10 bg-[#15171e] p-5"><div className="flex items-center justify-between"><h2 className="font-bold text-white">{title}</h2><span className="text-teal-400">{icon}</span></div><p className={`mt-3 text-3xl font-bold ${accent}`}>{value}</p>{children}</div>;
const Line = ({ label, value }: { label: string; value: string }) => <div className="mt-4 flex justify-between text-sm text-gray-400"><span>{label}</span><span className="text-gray-200">{value}</span></div>;
const Mini = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) => <div className="rounded-xl border border-white/10 bg-[#15171e] p-4"><div className="flex items-center gap-2 text-xs font-bold uppercase text-gray-500"><span className="text-teal-400">{icon}</span>{label}</div><p className="mt-2 text-sm font-semibold text-white">{value}</p></div>;

export default ChangeRequestDetailsPage;
