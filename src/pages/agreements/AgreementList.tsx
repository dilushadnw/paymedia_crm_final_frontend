import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarClock, FileCheck2, Plus, Search } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  getAgreements,
  type AgreementResponse,
  type AgreementStatus,
  type AgreementType,
} from "../../services/agreementService";

const TYPE_LABEL: Record<AgreementType, string> = {
  MSA: "MSA",
  NDA: "NDA",
  SLA: "SLA",
  PARTNER: "Partner",
  OTHER: "Other",
};

const STATUS_CONFIG: Record<AgreementStatus, { label: string; className: string }> = {
  DRAFT: { label: "Draft", className: "bg-slate-500/10 text-slate-300 border-slate-500/20" },
  ACTIVE: { label: "Active", className: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20" },
  UNDER_LEGAL_REVIEW: { label: "Under Legal Review", className: "bg-amber-500/10 text-amber-300 border-amber-500/20" },
  EXPIRED: { label: "Expired", className: "bg-rose-500/10 text-rose-300 border-rose-500/20" },
  TERMINATED: { label: "Terminated", className: "bg-red-500/10 text-red-300 border-red-500/20" },
};

const formatDate = (value?: string) => {
  if (!value) return "-";
  return new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
};

const AgreementList: React.FC = () => {
  const navigate = useNavigate();
  const [agreements, setAgreements] = useState<AgreementResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [total, setTotal] = useState(0);

  const fetchAgreements = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAgreements(0, 50, search, type);
      setAgreements(data.content);
      setTotal(data.totalElements);
    } finally {
      setLoading(false);
    }
  }, [search, type]);

  useEffect(() => {
    fetchAgreements();
  }, [fetchAgreements]);

  return (
    <DashboardLayout pageTitle="Agreement & Contract Management">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Agreements</h1>
            <p className="text-sm text-gray-400 mt-1">Manage and monitor enterprise legal obligations across all entities.</p>
          </div>
          <button
            onClick={() => navigate("/agreements/new")}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0d9488] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0f766e] transition"
          >
            <Plus size={16} />
            Add Agreement
          </button>
        </div>

        <div className="flex flex-col lg:flex-row gap-3 rounded-2xl border border-white/5 bg-[#15171e] p-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by client, ID, manager..."
              className="w-full rounded-xl bg-[#0f1117] border border-white/5 py-3 pl-11 pr-4 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#0d9488]"
            />
          </div>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="rounded-xl bg-[#0f1117] border border-white/5 px-4 py-3 text-sm text-white focus:outline-none focus:border-[#0d9488]"
          >
            <option value="">Filter by Agreement Type</option>
            {Object.entries(TYPE_LABEL).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>

        <div className="overflow-hidden rounded-2xl border border-white/5 bg-[#15171e]">
          <div className="grid grid-cols-[1.5fr_1.3fr_.7fr_1fr_.8fr] gap-4 border-b border-white/5 px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-gray-500">
            <span>Contract ID & Title</span>
            <span>Organisation</span>
            <span>Type</span>
            <span>Lifecycle Dates</span>
            <span>Status</span>
          </div>

          {loading ? (
            <div className="flex justify-center py-20">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#0d9488] border-t-transparent" />
            </div>
          ) : agreements.length === 0 ? (
            <div className="flex flex-col items-center py-20 text-center">
              <FileCheck2 size={44} className="text-gray-600 mb-3" />
              <p className="font-semibold text-white">No agreements found</p>
              <p className="text-sm text-gray-500 mt-1">Create an agreement or convert a won proposal.</p>
            </div>
          ) : (
            agreements.map((agreement) => {
              const status = STATUS_CONFIG[agreement.status] ?? STATUS_CONFIG.DRAFT;
              return (
                <button
                  key={agreement.id}
                  onClick={() => navigate(`/agreements/${agreement.id}`)}
                  className="grid w-full grid-cols-[1.5fr_1.3fr_.7fr_1fr_.8fr] gap-4 border-b border-white/5 px-6 py-5 text-left hover:bg-white/[0.03] transition last:border-b-0"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0d9488]/10 text-[#0d9488]">
                      <FileCheck2 size={17} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold text-white">{agreement.agreementCode}</span>
                      <span className="block truncate text-xs text-gray-400">{agreement.agreementTitle}</span>
                    </span>
                  </span>
                  <span className="self-center truncate text-sm font-semibold text-[#2dd4bf]">{agreement.organizationName || "-"}</span>
                  <span className="self-center">
                    <span className="rounded-full bg-white/5 px-2.5 py-1 text-xs font-semibold text-gray-300">{TYPE_LABEL[agreement.agreementType]}</span>
                  </span>
                  <span className="self-center text-xs text-gray-400">
                    <CalendarClock size={14} className="inline mr-1.5 text-gray-500" />
                    {formatDate(agreement.effectiveDate)} - {formatDate(agreement.expirationDate)}
                  </span>
                  <span className="self-center">
                    <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${status.className}`}>{status.label}</span>
                  </span>
                </button>
              );
            })
          )}

          <div className="px-6 py-4 text-xs text-gray-500">Showing {agreements.length} of {total} agreements</div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AgreementList;
