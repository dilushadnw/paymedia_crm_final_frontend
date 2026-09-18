import React, { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Search, UserPlus, Filter, MoreVertical, Edit2, ShieldAlert, CheckCircle2, XCircle, Eye } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { getUsers, updateUserStatus, resetUserPassword } from "../../services/userService";
import type { UserResponse } from "../../services/userService";

const UserList: React.FC = () => {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [actionDropdown, setActionDropdown] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const navigate = useNavigate();

  const showNotification = useCallback((message: string, type: "success" | "error") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getUsers(page, 10, search, statusFilter);
      setUsers(data.content);
      setTotalPages(data.totalPages);
    } catch (err) {
      showNotification("Failed to fetch users", "error");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, showNotification]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Handle clicking outside of dropdown to close it
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setActionDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);



  const handleStatusToggle = async (user: UserResponse) => {
    const newStatus = user.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    if (window.confirm(`Are you sure you want to change the status of ${user.fullName} to ${newStatus}?`)) {
      try {
        await updateUserStatus(user.id, newStatus);
        showNotification(`${user.fullName} status updated to ${newStatus}`, "success");
        fetchUsers();
      } catch (err) {
        showNotification("Failed to update status", "error");
      }
    }
    setActionDropdown(null);
  };

  const handlePasswordReset = async (user: UserResponse) => {
    if (window.confirm(`Send a password reset email to ${user.fullName}?`)) {
      try {
        await resetUserPassword(user.id);
        showNotification(`Password reset email sent to ${user.email}`, "success");
      } catch (err) {
        showNotification("Failed to send password reset email", "error");
      }
    }
    setActionDropdown(null);
  };

  return (
    <DashboardLayout pageTitle="User Management">
      <div className="max-w-7xl mx-auto relative">
        {notification && (
          <div className={`fixed top-4 right-4 p-4 rounded-2xl shadow-xl flex items-center gap-3 text-white transition-all z-50 animate-bounce ${
            notification.type === 'success' ? 'bg-blue-600 border border-blue-500/20' : 'bg-rose-600 border border-rose-500/20'
          }`}>
            {notification.type === 'success' ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
            <span className="font-semibold text-sm">{notification.message}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">System Users</h1>
            <p className="text-gray-500 mt-1 text-sm">Create, edit, and manage user statuses</p>
          </div>
          <button
            onClick={() => navigate("/users/create")}
            className="flex items-center gap-2 bg-blue-600 text-white px-5 py-3 rounded-2xl hover:bg-blue-700 transition active:scale-[0.98] shadow-lg shadow-blue-600/10 font-semibold text-sm"
          >
            <UserPlus size={16} />
            Create User
          </button>
        </div>

        <div className="bg-[#15171e] border border-white/5 rounded-3xl overflow-hidden shadow-xl">
          {/* Filter Bar */}
          <div className="p-5 border-b border-white/5 flex flex-col sm:flex-row gap-4 items-center justify-between bg-white/[0.01]">
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
              <input
                type="text"
                placeholder="Search name or email..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(0); }}
                className="w-full pl-11 pr-4 py-2.5 bg-[#1e2028] border border-white/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm text-white placeholder-gray-600"
              />
            </div>

            <div className="relative w-full sm:w-auto">
              <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}
                className="w-full sm:w-auto pl-11 pr-10 py-2.5 bg-[#1e2028] border border-white/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm text-white appearance-none cursor-pointer"
              >
                <option value="">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="PENDING_VERIFICATION">Pending Verification</option>
                <option value="LOCKED">Locked</option>
              </select>
            </div>
          </div>

          {/* Table Container */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white/[0.02] border-b border-white/5 text-[10px] uppercase tracking-wider text-gray-500 font-bold">
                  <th className="px-6 py-4">User</th>
                  <th className="px-6 py-4">Role</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-16 text-center">
                      <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-solid border-blue-500 border-r-transparent"></div>
                      <p className="mt-3 text-sm text-gray-500">Loading system users...</p>
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-16 text-center text-sm text-gray-500">
                      No users found.
                    </td>
                  </tr>
                ) : (
                  users.map((user) => (
                    <tr key={user.id} className="hover:bg-white/[0.01] transition-colors group">
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center text-white font-bold text-sm shadow-sm shrink-0">
                            {user.fullName.charAt(0).toUpperCase()}
                          </div>
                          <div className="ml-4">
                            <div
                              onClick={() => navigate(`/users/${user.id}`)}
                              className="text-sm font-semibold text-white cursor-pointer hover:text-blue-400 transition"
                            >
                              {user.fullName}
                            </div>
                            <div className="text-xs text-gray-500 mt-0.5">{user.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-white/5 text-gray-400">
                          {user.role}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                          user.status === 'ACTIVE' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                          user.status === 'INACTIVE' ? 'bg-white/5 text-gray-400 border-white/10' :
                          user.status === 'LOCKED' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                          'bg-amber-500/10 text-amber-400 border-amber-500/20'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                            user.status === 'ACTIVE' ? 'bg-blue-400' :
                            user.status === 'INACTIVE' ? 'bg-gray-500' :
                            user.status === 'LOCKED' ? 'bg-red-400' :
                            'bg-amber-400'
                          }`} />
                          {user.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right relative">
                        <div className="inline-block text-left" ref={actionDropdown === user.id ? dropdownRef : undefined}>
                          <button
                            onClick={() => setActionDropdown(actionDropdown === user.id ? null : user.id)}
                            className="p-1.5 text-gray-500 hover:text-white rounded-lg hover:bg-white/5 transition-colors"
                          >
                            <MoreVertical size={16} />
                          </button>
                          {actionDropdown === user.id && (
                            <div className="absolute right-6 mt-1 w-48 rounded-2xl shadow-2xl bg-[#1e2028] border border-white/10 z-50 overflow-hidden divide-y divide-white/5">
                              <div className="py-1">
                                <button
                                  onClick={() => navigate(`/users/${user.id}`)}
                                  className="w-full text-left px-4 py-2.5 text-xs text-gray-300 hover:bg-white/5 flex items-center gap-2 transition"
                                >
                                  <Eye size={14} /> View Details
                                </button>
                                <button
                                  onClick={() => navigate(`/users/${user.id}/edit`)}
                                  className="w-full text-left px-4 py-2.5 text-xs text-gray-300 hover:bg-white/5 flex items-center gap-2 transition"
                                >
                                  <Edit2 size={14} /> Edit User
                                </button>
                              </div>
                              <div className="py-1">
                                <button
                                  onClick={() => handleStatusToggle(user)}
                                  className="w-full text-left px-4 py-2.5 text-xs text-gray-300 hover:bg-white/5 flex items-center gap-2 transition"
                                >
                                  {user.status === 'ACTIVE' ? <XCircle size={14} className="text-amber-500" /> : <CheckCircle2 size={14} className="text-blue-500" />}
                                  {user.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                                </button>
                              </div>
                              <div className="py-1">
                                <button
                                  onClick={() => handlePasswordReset(user)}
                                  className="w-full text-left px-4 py-2.5 text-xs text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 transition"
                                >
                                  <ShieldAlert size={14} /> Reset Password
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {!loading && totalPages > 1 && (
            <div className="px-6 py-4 border-t border-white/5 flex items-center justify-between bg-white/[0.01]">
              <button
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0}
                className="px-4 py-2 text-xs font-semibold text-white bg-white/5 border border-white/5 rounded-xl hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition"
              >
                Previous
              </button>
              <span className="text-xs text-gray-500">
                Page <span className="font-semibold text-white">{page + 1}</span> of <span className="font-semibold text-white">{totalPages}</span>
              </span>
              <button
                onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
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

export default UserList;
