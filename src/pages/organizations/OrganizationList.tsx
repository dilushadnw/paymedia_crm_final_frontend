import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Archive, Building2, Filter, Plus, Search, RotateCcw } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import PermissionGate from "../../components/PermissionGate";
import { MODULE_CREATE } from "../../config/routePermissions";
import {
  getOrganizations,
  getArchivedOrganizations,
  unarchiveOrganization,
} from "../../services/organizationService";
import type { OrganizationResponse } from "../../services/organizationService";

type Tab = "active" | "archived";

const tierClass: Record<string, string> = {
  Strategic: "bg-blue-500/10 text-blue-300 border-blue-500/20",
  Enterprise: "bg-blue-500/10 text-blue-300 border-blue-500/20",
  Growth: "bg-amber-500/10 text-amber-300 border-amber-500/20",
};

const healthClass: Record<string, string> = {
  Healthy: "text-blue-400",
  Monitor: "text-amber-400",
  "At Risk": "text-rose-400",
};

const OrganizationList: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>("active");
  const [organizations, setOrganizations] = useState<OrganizationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [search, setSearch] = useState("");
  const [accountTier, setAccountTier] = useState("");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [error, setError] = useState<string | null>(null);
  const [unarchiving, setUnarchiving] = useState<string | null>(null);

  const fetchOrganizations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const sortBy = sortOrder === "desc" ? "createdAt" : "organizationName";
      const direction = sortOrder === "desc" ? "desc" : sortOrder;

      const data =
        activeTab === "active"
          ? await getOrganizations(page, 10, search, accountTier, sortBy, direction)
          : await getArchivedOrganizations(page, 10, search, sortBy, direction);
      setOrganizations(data.content);
      setTotalPages(data.totalPages);
      setTotalElements(data.totalElements);
    } catch {
      setError(
        activeTab === "active"
          ? "Failed to fetch organizations"
          : "Failed to fetch archived organizations"
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, accountTier, activeTab, sortOrder]);

  useEffect(() => {
    fetchOrganizations();
  }, [fetchOrganizations]);

  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    setPage(0);
    setSearch("");
    setAccountTier("");
  };

  const handleUnarchive = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setUnarchiving(id);
    try {
      await unarchiveOrganization(id);
      setOrganizations((prev) => prev.filter((org) => org.id !== id));
      setTotalElements((prev) => Math.max(0, prev - 1));
    } catch {
      setError("Failed to unarchive organization");
    } finally {
      setUnarchiving(null);
    }
  };

  return (
    <DashboardLayout pageTitle="Organizations">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Organizations</h1>
            <p className="text-gray-500 mt-1 text-sm">View and manage enterprise accounts</p>
          </div>
          <PermissionGate anyOf={MODULE_CREATE.organizations}>
            <button
              onClick={() => navigate("/organizations/create")}
              className="flex items-center gap-2 bg-blue-600 text-white px-5 py-3 rounded-2xl hover:bg-blue-700 transition active:scale-[0.98] shadow-lg shadow-blue-600/10 font-semibold text-sm"
            >
              <Plus size={16} />
              Add Organization
            </button>
          </PermissionGate>
        </div>

        {error && (
          <div className="mb-4 bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl text-sm font-semibold">
            {error}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 mb-4 bg-[#15171e] border border-white/5 rounded-2xl p-1 w-fit">
          <button
            onClick={() => handleTabChange("active")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition ${
              activeTab === "active"
                ? "bg-blue-600 text-white shadow"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <Building2 size={15} />
            Active
          </button>
          <button
            onClick={() => handleTabChange("archived")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition ${
              activeTab === "archived"
                ? "bg-amber-600 text-white shadow"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <Archive size={15} />
            Archived
          </button>
        </div>

        <div className="bg-[#15171e] border border-white/5 rounded-3xl overflow-hidden shadow-xl">
          <div className="p-5 border-b border-white/5 flex flex-col sm:flex-row gap-4 items-center justify-between bg-white/[0.01]">
            <div className="relative w-full sm:max-w-sm">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
              <input
                type="text"
                placeholder="Search organization, trading name, registration..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                className="w-full pl-11 pr-4 py-2.5 bg-[#1e2028] border border-white/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm text-white placeholder-gray-600"
              />
            </div>

            {activeTab === "active" && (
              <div className="relative w-full sm:w-auto">
                <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                <select
                  value={accountTier}
                  onChange={(e) => {
                    setAccountTier(e.target.value);
                    setPage(0);
                  }}
                  className="w-full sm:w-auto pl-11 pr-10 py-2.5 bg-[#1e2028] border border-white/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm text-white appearance-none cursor-pointer"
                >
                  <option value="">All Tiers</option>
                  <option value="Strategic">Strategic</option>
                  <option value="Enterprise">Enterprise</option>
                  <option value="Growth">Growth</option>
                </select>
              </div>
            )}
            
            <div className="relative w-full sm:w-auto">
              <select
                value={sortOrder}
                onChange={(e) => {
                  setSortOrder(e.target.value as "desc" | "asc");
                  setPage(0);
                }}
                className="w-full sm:w-auto px-4 py-2.5 bg-[#1e2028] border border-white/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm text-white appearance-none cursor-pointer"
              >
                <option value="desc">Newest First</option>
                <option value="asc">A to Z</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white/[0.02] border-b border-white/5 text-[10px] uppercase tracking-wider text-gray-500 font-bold">
                  <th className="px-6 py-4">Organization Name</th>
                  <th className="px-6 py-4">Account Tier</th>
                  <th className="px-6 py-4">Industry</th>
                  {activeTab === "active" && <th className="px-6 py-4">Health</th>}
                  {activeTab === "active" ? (
                    <th className="px-6 py-4">Contact</th>
                  ) : (
                    <th className="px-6 py-4">Archived On</th>
                  )}
                  {activeTab === "archived" && <th className="px-6 py-4">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {loading ? (
                  <tr>
                    <td colSpan={activeTab === "active" ? 5 : 5} className="px-6 py-16 text-center">
                      <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-solid border-blue-500 border-r-transparent" />
                      <p className="mt-3 text-sm text-gray-500">
                        Loading {activeTab === "active" ? "organizations" : "archived organizations"}...
                      </p>
                    </td>
                  </tr>
                ) : organizations.length === 0 ? (
                  <tr>
                    <td colSpan={activeTab === "active" ? 5 : 5} className="px-6 py-16 text-center">
                      <Building2 size={32} className="mx-auto text-gray-600 mb-3" />
                      <p className="text-sm text-gray-500">
                        {activeTab === "active"
                          ? "No organizations found."
                          : "No archived organizations found."}
                      </p>
                    </td>
                  </tr>
                ) : (
                  organizations.map((org) => (
                    <tr
                      key={org.id}
                      tabIndex={activeTab === "active" ? 0 : -1}
                      onClick={() => activeTab === "active" && navigate(`/organizations/${org.id}`)}
                      onKeyDown={(e) => {
                        if (activeTab === "active" && (e.key === "Enter" || e.key === " ")) {
                          e.preventDefault();
                          navigate(`/organizations/${org.id}`);
                        }
                      }}
                      className={`transition-colors ${
                        activeTab === "active"
                          ? "hover:bg-white/[0.03] focus:bg-white/[0.03] focus:outline-none cursor-pointer"
                          : "opacity-75"
                      }`}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center text-white font-bold text-sm shadow-sm shrink-0">
                            {org.organizationName.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-semibold text-white">{org.organizationName}</div>
                            <div className="text-xs text-gray-500 mt-0.5">
                              {org.registrationNumber || org.tradingName || "No registration"}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                            tierClass[org.accountTier || ""] || "bg-white/5 text-gray-400 border-white/10"
                          }`}
                        >
                          {org.accountTier || "Unassigned"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-300">{org.industrySector || "-"}</td>
                      {activeTab === "active" && (
                        <td className="px-6 py-4">
                          <span
                            className={`text-sm font-semibold ${
                              healthClass[org.healthStatus || ""] || "text-gray-400"
                            }`}
                          >
                            {org.healthStatus || "Not set"}
                          </span>
                        </td>
                      )}
                      {activeTab === "active" ? (
                        <td className="px-6 py-4">
                          <div className="text-sm text-gray-300">{org.emailAddress || "-"}</div>
                          <div className="text-xs text-gray-500 mt-0.5">{org.contactNumber || ""}</div>
                        </td>
                      ) : (
                        <td className="px-6 py-4 text-sm text-gray-400">
                          {org.archivedAt
                            ? new Date(org.archivedAt).toLocaleDateString("en-GB", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })
                            : "-"}
                        </td>
                      )}
                      {activeTab === "archived" && (
                        <td className="px-6 py-4">
                          <button
                            onClick={(e) => handleUnarchive(e, org.id)}
                            disabled={unarchiving === org.id}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border border-blue-500/20 text-xs font-semibold transition disabled:opacity-50"
                          >
                            <RotateCcw size={13} />
                            {unarchiving === org.id ? "Restoring..." : "Restore"}
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {!loading && totalPages > 1 && (
            <div className="px-6 py-4 border-t border-white/5 flex items-center justify-between bg-white/[0.01]">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="px-4 py-2 text-xs font-semibold text-white bg-white/5 border border-white/5 rounded-xl hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition"
              >
                Previous
              </button>
              <span className="text-xs text-gray-500">
                Page <span className="font-semibold text-white">{page + 1}</span> of{" "}
                <span className="font-semibold text-white">{totalPages}</span>
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page === totalPages - 1}
                className="px-4 py-2 text-xs font-semibold text-white bg-white/5 border border-white/5 rounded-xl hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default OrganizationList;
