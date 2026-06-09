import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Mail, Phone, Calendar, Clock, ArrowLeft, Edit, Shield } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { getUserById } from "../../services/userService";
import type { UserResponse } from "../../services/userService";

const UserDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      if (!id) return;
      try {
        const data = await getUserById(id);
        setUser(data);
      } catch (err) {
        setError("Failed to fetch user details");
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [id]);

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "N/A";
    const date = new Date(dateStr);
    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <DashboardLayout pageTitle="User Details">
        <div className="flex items-center justify-center min-h-[300px]">
          <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-solid border-teal-500 border-r-transparent"></div>
          <span className="ml-3 text-gray-400">Loading user details...</span>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !user) {
    return (
      <DashboardLayout pageTitle="User Details">
        <div className="max-w-2xl mx-auto text-center py-12">
          <div className="text-red-500 mb-4 font-semibold">{error || "User not found"}</div>
          <button
            onClick={() => navigate("/users")}
            className="inline-flex items-center gap-2 text-teal-500 hover:underline"
          >
            <ArrowLeft size={16} /> Back to Users
          </button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout pageTitle="User Details">
      <div className="max-w-3xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <button
            onClick={() => navigate("/users")}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition text-sm font-medium"
          >
            <ArrowLeft size={16} />
            Back to Users
          </button>

          <button
            onClick={() => navigate(`/users/${user.id}/edit`)}
            className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-xl transition text-sm font-medium"
          >
            <Edit size={16} />
            Edit User
          </button>
        </div>

        <div className="bg-[#15171e] border border-white/5 rounded-3xl overflow-hidden shadow-xl">
          {/* Header Banner */}
          <div className="h-32 bg-gradient-to-r from-teal-500/20 to-cyan-600/20 border-b border-white/5 relative">
            <div className="absolute -bottom-12 left-8">
              <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center text-white text-3xl font-bold border-4 border-[#15171e] shadow-lg">
                {user.fullName.charAt(0).toUpperCase()}
              </div>
            </div>
          </div>

          {/* User Info Content */}
          <div className="pt-16 pb-8 px-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-white/5 pb-6">
              <div>
                <h1 className="text-2xl font-bold text-white">{user.fullName}</h1>
                <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-white/5 text-gray-400 mt-2">
                  Role: {user.role}
                </span>
              </div>
              <div className="mt-4 md:mt-0">
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                  user.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 
                  user.status === 'INACTIVE' ? 'bg-white/5 text-gray-400 border border-white/10' :
                  user.status === 'LOCKED' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                  'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                }`}>
                  {user.status}
                </span>
              </div>
            </div>

            {/* Profile Grid details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-8 border-b border-white/5">
              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-gray-400 shrink-0">
                    <Mail size={18} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider">Email Address</p>
                    <p className="text-sm font-medium text-white mt-0.5">{user.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-gray-400 shrink-0">
                    <Phone size={18} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider">Phone Number</p>
                    <p className="text-sm font-medium text-white mt-0.5">{user.mobileNumber || "N/A"}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-gray-400 shrink-0">
                    <Calendar size={18} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider">Created Date</p>
                    <p className="text-sm font-medium text-white mt-0.5">{formatDate(user.createdAt)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-gray-400 shrink-0">
                    <Clock size={18} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider">Last Updated</p>
                    <p className="text-sm font-medium text-white mt-0.5">{formatDate(user.updatedAt)}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions / System info */}
            <div className="pt-6">
              <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Account Security</h3>
              <div className="flex items-center gap-3 bg-white/5 border border-white/5 p-4 rounded-2xl">
                <Shield size={18} className="text-teal-400 shrink-0" />
                <p className="text-xs text-gray-400 leading-relaxed">
                  This user has role-based access mapped to the <strong className="text-white">{user.role}</strong> schema. Changing the user's role or access parameters will affect their application permissions directly.
                </p>
              </div>
            </div>

          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default UserDetails;
