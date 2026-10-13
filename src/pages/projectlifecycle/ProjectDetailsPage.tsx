import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FolderOpen, Eye, AlertTriangle, Link2, CheckCircle, Plus } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  getProjectById,
  getProjectDocuments,
  type DocumentStatus,
  type ProjectDocumentResponse,
  type ProjectResponse,
} from "../../services/projectLifecycleService";
import { getAgreements, type AgreementResponse } from "../../services/agreementService";
import { getPurchaseOrders, type PurchaseOrderSummaryResponse } from "../../services/purchaseOrderService";
import { getChangeRequests, type ChangeRequest } from "../../services/changeRequestService";

const STATUS_COLORS: Record<DocumentStatus, string> = {
  NOT_STARTED: "bg-gray-500/10 text-gray-400 border-gray-500/20",
  DRAFT: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  IN_REVIEW: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  APPROVED: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  SUPERSEDED: "bg-purple-500/10 text-purple-400 border-purple-500/20",
};

const ProjectDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [documents, setDocuments] = useState<ProjectDocumentResponse[]>([]);
  const [agreements, setAgreements] = useState<AgreementResponse[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderSummaryResponse[]>([]);
  const [changeRequests, setChangeRequests] = useState<ChangeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [projectData, documentData] = await Promise.all([getProjectById(id), getProjectDocuments(id)]);
        setProject(projectData);
        setDocuments(documentData.content || []);

        // Fetch linked agreement, PO, and change requests if available
        try {
          const [agreementsData, poData, crData] = await Promise.all([
            getAgreements(0, 100, undefined, undefined, undefined, id),
            getPurchaseOrders(0, 100, undefined, undefined, undefined, undefined, undefined, id),
            getChangeRequests(0, 100, undefined, undefined, id)
          ]);
          setAgreements(agreementsData.content || []);
          setPurchaseOrders(poData.content || []);
          setChangeRequests(crData.content || []);
        } catch (e) {
          console.error("Failed to load related records", e);
        }
      } catch {
        setMessage({ type: "error", text: "Unable to load project details." });
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [id]);

  if (loading) {
    return (
      <DashboardLayout pageTitle="Project Details">
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#2563eb] border-t-transparent" />
        </div>
      </DashboardLayout>
    );
  }

  if (!project) {
    return (
      <DashboardLayout pageTitle="Project Details">
        <div className="py-20 text-center">
          <AlertTriangle size={32} className="mx-auto mb-3 text-rose-400" />
          <p className="text-gray-400">Project not found.</p>
          <button
            onClick={() => navigate("/projects")}
            className="mt-4 text-sm text-[#60a5fa] hover:underline"
          >
            ← Back to Projects
          </button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout pageTitle={project.projectName}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">{project.projectName}</h1>
            <p className="text-sm text-gray-400">{project.projectNumber}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Agreement section */}
            <button
              onClick={() =>
                navigate("/agreements/new", {
                  state: { projectId: project.id, organizationId: project.organizationId },
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] px-3.5 py-2 text-sm font-semibold text-white transition shadow-sm"
            >
              <Plus size={14} />
              Create Agreement
            </button>

            {/* PO section */}
            <button
              onClick={() =>
                navigate("/purchase-orders/new", {
                  state: { projectId: project.id, organizationId: project.organizationId },
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] px-3.5 py-2 text-sm font-semibold text-white transition shadow-sm"
            >
              <Plus size={14} />
              Create Purchase Order
            </button>

            {/* CR section */}
            <button
              onClick={() => navigate(`/change-requests/new?projectId=${project.id}`)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#2563eb]/30 bg-[#2563eb]/10 hover:bg-[#2563eb]/20 px-3.5 py-2 text-sm font-semibold text-[#60a5fa] transition shadow-sm"
            >
              <Plus size={14} />
              Create Change Request
            </button>
          </div>
        </div>

        {message && (
          <div className={`rounded-xl px-4 py-3 text-sm ${message.type === "success" ? "bg-blue-500/15 text-blue-300" : "bg-rose-500/15 text-rose-300"}`}>
            {message.text}
          </div>
        )}

        {/* Project info */}
        <div className="rounded-2xl border border-white/5 bg-[#15171e] p-6">
          <p className="text-sm text-gray-400">
            Status: <span className="text-white font-medium">{project.status}</span>
          </p>
          <p className="mt-2 text-sm text-gray-300">{project.description || "No description provided."}</p>

        </div>

        {/* Linked Agreement and PO Tables */}
        {(agreements.length > 0 || purchaseOrders.length > 0) && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Agreement Table */}
            {agreements.length > 0 && (
              <div className="rounded-2xl border border-white/5 bg-[#15171e] p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-white">Assigned Agreements</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-gray-300">
                    <thead className="border-b border-white/5 bg-[#0f1117] text-xs uppercase text-gray-400">
                      <tr>
                        <th className="px-4 py-3 font-medium">Code / Title</th>
                        <th className="px-4 py-3 font-medium">Type</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 font-medium">Effective Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 bg-[#1a1d27]">
                      {agreements.map((agr) => (
                        <tr key={agr.id} className="hover:bg-white/[0.02] transition-colors cursor-pointer" onClick={() => navigate(`/agreements/${agr.id}`)}>
                          <td className="px-4 py-3">
                            <div className="font-medium text-white">{agr.agreementCode}</div>
                            <div className="text-xs text-gray-500">{agr.agreementTitle}</div>
                          </td>
                          <td className="px-4 py-3">{agr.agreementType}</td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${
                              agr.status === "ACTIVE"
                                ? "bg-emerald-400/10 text-emerald-400 ring-emerald-400/20"
                                : agr.status === "DRAFT"
                                ? "bg-blue-400/10 text-blue-400 ring-blue-400/20"
                                : "bg-gray-400/10 text-gray-400 ring-gray-400/20"
                            }`}>
                              {agr.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">{agr.effectiveDate ? new Date(agr.effectiveDate).toLocaleDateString() : "N/A"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* PO Table */}
            {purchaseOrders.length > 0 && (
              <div className="rounded-2xl border border-white/5 bg-[#15171e] p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-white">Assigned Purchase Orders</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-gray-300">
                    <thead className="border-b border-white/5 bg-[#0f1117] text-xs uppercase text-gray-400">
                      <tr>
                        <th className="px-4 py-3 font-medium">PO Number</th>
                        <th className="px-4 py-3 font-medium">Amount</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 font-medium">Issue Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 bg-[#1a1d27]">
                      {purchaseOrders.map((po) => (
                        <tr key={po.id} className="hover:bg-white/[0.02] transition-colors cursor-pointer" onClick={() => navigate(`/purchase-orders/${po.id}`)}>
                          <td className="px-4 py-3">
                            <div className="font-medium text-white">{po.purchaseOrderNumber}</div>
                            <div className="text-xs text-gray-500 truncate max-w-[150px]">{po.title}</div>
                          </td>
                          <td className="px-4 py-3 font-medium text-white">
                            {po.currency} {po.amount?.toLocaleString()}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${
                              po.status === "APPROVED"
                                ? "bg-emerald-400/10 text-emerald-400 ring-emerald-400/20"
                                : po.status === "RECEIVED"
                                ? "bg-blue-400/10 text-blue-400 ring-blue-400/20"
                                : "bg-amber-400/10 text-amber-400 ring-amber-400/20"
                            }`}>
                              {po.status.replace("_", " ")}
                            </span>
                          </td>
                          <td className="px-4 py-3">{po.issueDate ? new Date(po.issueDate).toLocaleDateString() : "N/A"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Documents */}
        <div className="rounded-2xl border border-white/5 bg-[#15171e] p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">Mandatory Documents</h2>
              <p className="text-xs text-gray-500 mt-0.5">Click Manage on any document to upload or update its status.</p>
            </div>
            <span className="rounded-full border border-white/5 bg-[#0f1117] px-3 py-1 text-xs text-gray-400">
              {documents.filter((d) => d.status !== "NOT_STARTED").length} / {documents.length} started
            </span>
          </div>

          <div className="space-y-2">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between rounded-xl border border-white/5 bg-[#0f1117] px-4 py-3.5 transition hover:bg-white/[0.02]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 text-gray-500">
                    <FolderOpen size={14} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">{doc.title}</p>
                    <p className="text-xs text-gray-500">{doc.documentType.replace(/_/g, " ")}</p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3 ml-4">
                  <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-wider ${STATUS_COLORS[doc.status]}`}>
                    {doc.status.replace("_", " ")}
                  </span>
                  <button
                    onClick={() => navigate(`/projects/${id}/documents/${doc.documentType}`)}
                    className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white transition hover:border-[#2563eb]/40 hover:bg-[#2563eb]/10 hover:text-[#2563eb]"
                  >
                    <Eye size={12} />
                    Upload/View
                  </button>
                </div>
              </div>
            ))}

            {documents.length === 0 && (
              <div className="py-10 text-center text-sm text-gray-500">No mandatory documents found.</div>
            )}
          </div>
        </div>

        {/* Change Requests Table */}
        <div className="rounded-2xl border border-white/5 bg-[#15171e] p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Change Requests</h2>
            <button
              onClick={() => navigate(`/change-requests/new?projectId=${id}`)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#2563eb]/20 bg-[#2563eb]/10 px-3.5 py-2 text-sm font-semibold text-[#60a5fa] transition hover:bg-[#2563eb]/20 shadow-sm"
            >
              <Plus size={14} />
              Create CR
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-300">
              <thead className="border-b border-white/5 bg-[#0f1117] text-xs uppercase text-gray-400">
                <tr>
                  <th className="px-4 py-3 font-medium">CR Number / Title</th>
                  <th className="px-4 py-3 font-medium">Requested By</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Financial Delta</th>
                  <th className="px-4 py-3 font-medium">Requested Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 bg-[#1a1d27]">
                {changeRequests.map((cr) => (
                  <tr key={cr.id} className="hover:bg-white/[0.02] transition-colors cursor-pointer" onClick={() => navigate(`/change-requests/${cr.id}`)}>
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">{cr.requestNumber}</div>
                      <div className="text-xs text-gray-500">{cr.title}</div>
                    </td>
                    <td className="px-4 py-3">{cr.requestedByName || "N/A"}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${
                        cr.status === "APPROVED"
                          ? "bg-emerald-400/10 text-emerald-400 ring-emerald-400/20"
                          : cr.status === "REJECTED"
                          ? "bg-rose-400/10 text-rose-400 ring-rose-400/20"
                          : cr.status === "DRAFT" || cr.status === "CLARIFICATION_REQUESTED"
                          ? "bg-gray-400/10 text-gray-400 ring-gray-400/20"
                          : "bg-blue-400/10 text-blue-400 ring-blue-400/20"
                      }`}>
                        {cr.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-white">
                      {cr.impact?.financialDelta != null
                        ? `${cr.impact.financialDelta >= 0 ? "+" : ""}LKR ${cr.impact.financialDelta.toLocaleString()}`
                        : "—"}
                    </td>
                    <td className="px-4 py-3">{cr.requestedDate ? new Date(cr.requestedDate).toLocaleDateString() : "N/A"}</td>
                  </tr>
                ))}
                {changeRequests.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-gray-500">
                      No change requests found for this project.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ProjectDetailsPage;
