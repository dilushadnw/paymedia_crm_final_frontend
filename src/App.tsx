import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Register from "./pages/Register";
import OtpVerification from "./pages/OtpVerification";
import Success from "./pages/Success";
import Dashboard from "./pages/Dashboard";

import ForgotPassword from "./pages/ForgotPassword";
import CheckInbox from "./pages/CheckInbox";
import ResetPassword from "./pages/ResetPassword";
import ResetSuccess from "./pages/ResetSuccess";

import UserList from "./pages/users/UserList";
import UserCreate from "./pages/users/UserCreate";
import UserEdit from "./pages/users/UserEdit";
import UserDetails from "./pages/users/UserDetails";

import RoleList from "./pages/roles/RoleList";
import RoleDetails from "./pages/roles/RoleDetails";
import PermissionAssignment from "./pages/roles/PermissionAssignment";
import OrganizationList from "./pages/organizations/OrganizationList";
import OrganizationCreate from "./pages/organizations/OrganizationCreate";
import OrganizationDetails from "./pages/organizations/OrganizationDetails";
import ContactList from "./pages/contacts/ContactList";
import ContactDetails from "./pages/contacts/ContactDetails";
import ContactHistory from "./pages/contacts/ContactHistory";
import LeadList from "./pages/leads/LeadList";
import LeadCreate from "./pages/leads/LeadCreate";
import LeadDetails from "./pages/leads/LeadDetails";
import LeadEdit from "./pages/leads/LeadEdit";
import OpportunityList from "./pages/opportunities/OpportunityList";
import OpportunityDetails from "./pages/opportunities/OpportunityDetails";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>

          {/* ── Public routes ──────────────────────────────── */}
          <Route path="/" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify-otp" element={<OtpVerification />} />
          <Route path="/success" element={<Success />} />

          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/check-inbox" element={<CheckInbox />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/reset-success" element={<ResetSuccess />} />

          {/* ── Protected routes ───────────────────────────── */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/users"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <UserList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/users/create"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <UserCreate />
              </ProtectedRoute>
            }
          />
          <Route
            path="/users/:id"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <UserDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/users/:id/edit"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <UserEdit />
              </ProtectedRoute>
            }
          />

          <Route
            path="/organizations"
            element={
              <ProtectedRoute>
                <OrganizationList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/organizations/create"
            element={
              <ProtectedRoute>
                <OrganizationCreate />
              </ProtectedRoute>
            }
          />
          <Route
            path="/organizations/:id"
            element={
              <ProtectedRoute>
                <OrganizationDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/contacts"
            element={
              <ProtectedRoute>
                <ContactList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/contacts/:id"
            element={
              <ProtectedRoute>
                <ContactDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/contacts/:id/history"
            element={
              <ProtectedRoute>
                <ContactHistory />
              </ProtectedRoute>
            }
          />

          {/* ── Lead Management routes ─────────────────────────── */}
          <Route
            path="/leads"
            element={
              <ProtectedRoute>
                <LeadList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/leads/create"
            element={
              <ProtectedRoute>
                <LeadCreate />
              </ProtectedRoute>
            }
          />
          <Route
            path="/leads/:id"
            element={
              <ProtectedRoute>
                <LeadDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/leads/:id/edit"
            element={
              <ProtectedRoute>
                <LeadEdit />
              </ProtectedRoute>
            }
          />

          {/* ── Opportunity Management routes ───────────────────── */}
          <Route
            path="/opportunities"
            element={
              <ProtectedRoute>
                <OpportunityList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/opportunities/:id"
            element={
              <ProtectedRoute>
                <OpportunityDetails />
              </ProtectedRoute>
            }
          />

          <Route
            path="/roles"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <RoleList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/roles/:roleName"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <RoleDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/roles/:roleName/permissions"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <PermissionAssignment />
              </ProtectedRoute>
            }
          />

        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
