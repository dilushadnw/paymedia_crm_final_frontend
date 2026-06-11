import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { User, Mail, Phone, ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { getUserById, updateUser } from "../../services/userService";

interface FormErrors {
  fullName?: string;
  email?: string;
  mobileNumber?: string;
  status?: string;
}

const UserEdit: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [status, setStatus] = useState("ACTIVE");
  const [role, setRole] = useState("SALES");
  
  const [fetching, setFetching] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      if (!id) return;
      try {
        const user = await getUserById(id);
        setFullName(user.fullName);
        setEmail(user.email);
        setMobileNumber(user.mobileNumber);
        setStatus(user.status);
        setRole(user.role);
      } catch (err) {
        setGlobalError("Failed to fetch user details");
      } finally {
        setFetching(false);
      }
    };
    fetchUser();
  }, [id]);

  const validate = (): boolean => {
    const errs: FormErrors = {};
    if (!fullName.trim()) errs.fullName = "Full name is required";
    
    if (!email.trim()) {
      errs.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errs.email = "Invalid email format";
    }

    if (!mobileNumber.trim()) {
      errs.mobileNumber = "Mobile number is required";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGlobalError(null);

    if (!id || !validate()) return;

    setLoading(true);
    try {
      await updateUser(id, {
        fullName,
        email,
        mobileNumber,
        status,
        role,
      });
      setSuccess(true);
      setTimeout(() => {
        navigate("/users");
      }, 1500);
    } catch (err: any) {
      setGlobalError(err?.response?.data?.message || "Failed to update user");
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <DashboardLayout pageTitle="Edit User">
        <div className="flex items-center justify-center min-h-[300px]">
          <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-solid border-teal-500 border-r-transparent"></div>
          <span className="ml-3 text-gray-400">Loading user details...</span>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout pageTitle="Edit User">
      <div className="max-w-2xl mx-auto">
        <button
          onClick={() => navigate("/users")}
          className="flex items-center gap-2 text-gray-400 hover:text-white transition mb-6 text-sm font-medium"
        >
          <ArrowLeft size={16} />
          Back to Users
        </button>

        {success && (
          <div className="bg-teal-500/10 border border-teal-500/20 text-teal-400 p-4 rounded-2xl flex items-center gap-3 mb-6">
            <CheckCircle2 size={20} className="shrink-0" />
            <span className="text-sm font-semibold">User updated successfully! Redirecting...</span>
          </div>
        )}

        {globalError && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl flex items-center gap-3 mb-6">
            <AlertCircle size={20} className="shrink-0" />
            <span className="text-sm font-semibold">{globalError}</span>
          </div>
        )}

        <div className="bg-[#15171e] border border-white/5 rounded-3xl p-8 shadow-xl">
          <h2 className="text-xl font-bold text-white mb-6">Update Details</h2>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="fullName" className="block text-xs font-semibold uppercase tracking-widest text-gray-500 mb-2">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                <input
                  id="fullName"
                  type="text"
                  placeholder="John Doe"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={`w-full pl-12 pr-4 py-3 bg-[#1e2028] border rounded-2xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all ${
                    errors.fullName ? "border-red-500/50 focus:border-red-500" : "border-white/5"
                  }`}
                />
              </div>
              {errors.fullName && <p className="mt-1 text-xs text-red-500">{errors.fullName}</p>}
            </div>

            <div>
              <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-widest text-gray-500 mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                <input
                  id="email"
                  type="email"
                  placeholder="john@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full pl-12 pr-4 py-3 bg-[#1e2028] border rounded-2xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all ${
                    errors.email ? "border-red-500/50 focus:border-red-500" : "border-white/5"
                  }`}
                />
              </div>
              {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="mobileNumber" className="block text-xs font-semibold uppercase tracking-widest text-gray-500 mb-2">
                Phone Number
              </label>
              <div className="relative">
                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                <input
                  id="mobileNumber"
                  type="tel"
                  placeholder="+1 (555) 000-0000"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  className={`w-full pl-12 pr-4 py-3 bg-[#1e2028] border rounded-2xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all ${
                    errors.mobileNumber ? "border-red-500/50 focus:border-red-500" : "border-white/5"
                  }`}
                />
              </div>
              {errors.mobileNumber && <p className="mt-1 text-xs text-red-500">{errors.mobileNumber}</p>}
            </div>

            <div>
              <label htmlFor="status" className="block text-xs font-semibold uppercase tracking-widest text-gray-500 mb-2">
                Status
              </label>
              <select
                id="status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-4 py-3 bg-[#1e2028] border border-white/5 rounded-2xl text-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all appearance-none"
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="PENDING_VERIFICATION">Pending Verification</option>
                <option value="LOCKED">Locked</option>
              </select>
            </div>

            <div>
              <label htmlFor="role" className="block text-xs font-semibold uppercase tracking-widest text-gray-500 mb-2">
                Role
              </label>
              <select
                id="role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-4 py-3 bg-[#1e2028] border border-white/5 rounded-2xl text-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all appearance-none"
              >
                <option value="ADMIN">Admin</option>
                <option value="SALES">Sales</option>
                <option value="LEGAL">Legal</option>
                <option value="FINANCE">Finance</option>
                <option value="PROJECT_MANAGER">Project Manager</option>
                <option value="EXECUTIVE">Executive</option>
              </select>
            </div>

            <div className="flex gap-4 pt-4">
              <button
                type="button"
                onClick={() => navigate("/users")}
                className="flex-1 bg-white/5 hover:bg-white/10 text-white py-4 rounded-2xl font-semibold transition active:scale-[0.98]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-teal-600 hover:bg-teal-700 text-white py-4 rounded-2xl font-semibold transition active:scale-[0.98] disabled:opacity-50"
              >
                {loading ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default UserEdit;
