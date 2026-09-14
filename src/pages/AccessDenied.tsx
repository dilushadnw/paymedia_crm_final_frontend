import { ShieldX } from "lucide-react";
import { Link } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import { usePermissions } from "../hooks/usePermissions";
import { getDefaultLandingRoute } from "../utils/permissions";

const AccessDenied = () => {
  const { permissions } = usePermissions();
  const homeRoute = getDefaultLandingRoute(permissions);

  return (
    <DashboardLayout pageTitle="Access Denied">
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <div className="w-16 h-16 rounded-2xl bg-rose-500/15 flex items-center justify-center mb-6">
          <ShieldX size={32} className="text-rose-400" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">Access Denied</h1>
        <p className="text-gray-400 max-w-md mb-8">
          You do not have permission to view this page. Contact your administrator if you
          believe this is an error.
        </p>
        {homeRoute !== "/access-denied" ? (
          <Link
            to={homeRoute}
            className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors"
          >
            Go to Home
          </Link>
        ) : null}
      </div>
    </DashboardLayout>
  );
};

export default AccessDenied;
