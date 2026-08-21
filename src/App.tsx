import { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import ProtectedRoute from "./components/ProtectedRoute";
import { PERMISSIONS } from "./config/routePermissions";

const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const OtpVerification = lazy(() => import("./pages/OtpVerification"));
const Success = lazy(() => import("./pages/Success"));
const Dashboard = lazy(() => import("./pages/Dashboard"));

const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const CheckInbox = lazy(() => import("./pages/CheckInbox"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const ResetSuccess = lazy(() => import("./pages/ResetSuccess"));

const UserList = lazy(() => import("./pages/users/UserList"));
const UserCreate = lazy(() => import("./pages/users/UserCreate"));
const UserEdit = lazy(() => import("./pages/users/UserEdit"));
const UserDetails = lazy(() => import("./pages/users/UserDetails"));

const RoleList = lazy(() => import("./pages/roles/RoleList"));
const RoleDetails = lazy(() => import("./pages/roles/RoleDetails"));
const PermissionAssignment = lazy(() => import("./pages/roles/PermissionAssignment"));
const OrganizationList = lazy(() => import("./pages/organizations/OrganizationList"));
const OrganizationCreate = lazy(() => import("./pages/organizations/OrganizationCreate"));
const OrganizationDetails = lazy(() => import("./pages/organizations/OrganizationDetails"));
const ContactList = lazy(() => import("./pages/contacts/ContactList"));
const ContactDetails = lazy(() => import("./pages/contacts/ContactDetails"));
const ContactHistory = lazy(() => import("./pages/contacts/ContactHistory"));
const LeadList = lazy(() => import("./pages/leads/LeadList"));
const LeadCreate = lazy(() => import("./pages/leads/LeadCreate"));
const LeadDetails = lazy(() => import("./pages/leads/LeadDetails"));
const LeadEdit = lazy(() => import("./pages/leads/LeadEdit"));
const OpportunityList = lazy(() => import("./pages/opportunities/OpportunityList"));
const OpportunityDetails = lazy(() => import("./pages/opportunities/OpportunityDetails"));

const ProposalList = lazy(() => import("./pages/proposals/ProposalList"));
const ProposalDetails = lazy(() => import("./pages/proposals/ProposalDetails"));
const ProposalHistory = lazy(() => import("./pages/proposals/ProposalHistory"));
const CreateProposalPage = lazy(() => import("./pages/proposals/CreateProposalPage"));
const AgreementList = lazy(() => import("./pages/agreements/AgreementList"));
const CreateAgreementPage = lazy(() => import("./pages/agreements/CreateAgreementPage"));
const AgreementDetails = lazy(() => import("./pages/agreements/AgreementDetails"));

const PurchaseOrderList = lazy(() => import("./pages/purchaseorders/PurchaseOrderList"));
const CreatePurchaseOrderPage = lazy(() => import("./pages/purchaseorders/CreatePurchaseOrderPage"));
const PurchaseOrderDetails = lazy(() => import("./pages/purchaseorders/PurchaseOrderDetails"));
const EditPurchaseOrderPage = lazy(() => import("./pages/purchaseorders/EditPurchaseOrderPage"));
const PaymentTrackingDashboard = lazy(() => import("./pages/payment/PaymentTrackingDashboard"));
const ProjectPaymentDetailPage = lazy(() => import("./pages/payment/ProjectPaymentDetailPage"));

const ProjectListPage = lazy(() => import("./pages/projectlifecycle/ProjectListPage"));
const CreateProjectPage = lazy(() => import("./pages/projectlifecycle/CreateProjectPage"));
const EditProjectPage = lazy(() => import("./pages/projectlifecycle/EditProjectPage"));
const ProjectDetailsPage = lazy(() => import("./pages/projectlifecycle/ProjectDetailsPage"));
const ProjectWorkspacePage = lazy(() => import("./pages/projectlifecycle/ProjectWorkspacePage"));
const ProjectDocumentsPage = lazy(() => import("./pages/projectlifecycle/ProjectDocumentsPage"));
const ProjectDocumentDetailsPage = lazy(() => import("./pages/projectlifecycle/ProjectDocumentDetailsPage"));
const UploadDocumentPage = lazy(() => import("./pages/projectlifecycle/UploadDocumentPage"));
const VersionHistoryPage = lazy(() => import("./pages/projectlifecycle/VersionHistoryPage"));
const ChangeRequestListPage = lazy(() => import("./pages/changerequests/ChangeRequestListPage"));
const CreateChangeRequestPage = lazy(() => import("./pages/changerequests/CreateChangeRequestPage"));
const ChangeRequestDetailsPage = lazy(() => import("./pages/changerequests/ChangeRequestDetailsPage"));
const ChangeRequestDocumentsPage = lazy(() => import("./pages/changerequests/ChangeRequestDocumentsPage"));
const ChangeRequestInvoicePreviewPage = lazy(() => import("./pages/changerequests/ChangeRequestInvoicePreviewPage"));

const AccessDenied = lazy(() => import("./pages/AccessDenied"));
const ClientOnboardingList = lazy(() => import("./pages/clientonboarding/ClientOnboardingList"));
const CreateClientOnboardingPage = lazy(() => import("./pages/clientonboarding/CreateClientOnboardingPage"));
const ClientOnboardingDetails = lazy(() => import("./pages/clientonboarding/ClientOnboardingDetails"));
const EditClientOnboardingPage = lazy(() => import("./pages/clientonboarding/EditClientOnboardingPage"));
const SupportTicketDashboard = lazy(() => import("./pages/supporttickets/SupportTicketDashboard"));
const CreateSupportTicketPage = lazy(() => import("./pages/supporttickets/CreateSupportTicketPage"));
const SupportTicketWorkspace = lazy(() => import("./pages/supporttickets/SupportTicketWorkspace"));
const NotificationInboxPage = lazy(() => import("./pages/notifications/NotificationInboxPage"));
const NotificationSettingsPage = lazy(() => import("./pages/notifications/NotificationSettingsPage"));
const ReportsPage = lazy(() => import("./pages/reports/ReportsPage"));

const ResourceManagementPage = lazy(() => import("./pages/resource/ResourceManagementPage"));
const CreateResourcePage = lazy(() => import("./pages/resource/CreateResourcePage"));
const CommunicationPage = lazy(() => import("./pages/communication/CommunicationPage"));
const ClientCommunicationsPage = lazy(() => import("./pages/communication/ClientCommunicationsPage"));

const AuditLogsPage = lazy(() => import("./pages/system/AuditLogsPage"));
const SettingsPage  = lazy(() => import("./pages/system/SettingsPage"));

const RiskManagementPage = lazy(() => import("./pages/risk/RiskManagementPage"));
const CreateRiskPage = lazy(() => import("./pages/risk/CreateRiskPage"));
const RiskDetailsPage = lazy(() => import("./pages/risk/RiskDetailsPage"));

// ── Customer Health & Relationship Intelligence ────────────────────────────
const HealthScorecardPage = lazy(() => import("./pages/customerhealth/HealthScorecardPage"));
const Account360Page = lazy(() => import("./pages/customerhealth/Account360Page"));
const ChurnPredictionPage = lazy(() => import("./pages/customerhealth/ChurnPredictionPage"));
const StakeholderMapPage = lazy(() => import("./pages/customerhealth/StakeholderMapPage"));

// ── Knowledge Base & Document Template Library (Knowledge Hub) ─────────────
const KnowledgeHubDashboardPage = lazy(() => import("./pages/knowledgehub/KnowledgeHubDashboardPage"));
const TemplateLibraryPage = lazy(() => import("./pages/knowledgehub/TemplateLibraryPage"));
const TemplateEditorPage = lazy(() => import("./pages/knowledgehub/TemplateEditorPage"));
const DocumentGenerationPage = lazy(() => import("./pages/knowledgehub/DocumentGenerationPage"));
const GeneratedDocumentsPage = lazy(() => import("./pages/knowledgehub/GeneratedDocumentsPage"));
const KnowledgeArticlePage = lazy(() => import("./pages/knowledgehub/KnowledgeArticlePage"));
const KnowledgeArticleEditorPage = lazy(() => import("./pages/knowledgehub/KnowledgeArticleEditorPage"));
const KnowledgeDocumentDetailsPage = lazy(() => import("./pages/knowledgehub/KnowledgeDocumentDetailsPage"));

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Suspense
            fallback={
              <div className="min-h-screen flex items-center justify-center bg-[#0f1117] text-gray-300">
                Loading…
              </div>
            }
          >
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
            path="/access-denied"
            element={
              <ProtectedRoute>
                <AccessDenied />
              </ProtectedRoute>
            }
          />
          <Route
            path="/users"
            element={
              <ProtectedRoute requiredAnyPermission={[PERMISSIONS.MANAGE_USERS]}>
                <UserList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/users/create"
            element={
              <ProtectedRoute requiredAnyPermission={[PERMISSIONS.MANAGE_USERS]}>
                <UserCreate />
              </ProtectedRoute>
            }
          />
          <Route
            path="/users/:id"
            element={
              <ProtectedRoute requiredAnyPermission={[PERMISSIONS.MANAGE_USERS]}>
                <UserDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/users/:id/edit"
            element={
              <ProtectedRoute requiredAnyPermission={[PERMISSIONS.MANAGE_USERS]}>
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

          {/* ── Proposal Management routes ──────────────────────── */}
          <Route
            path="/proposals"
            element={
              <ProtectedRoute>
                <ProposalList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/proposals/grouped/:opportunityId"
            element={
              <ProtectedRoute>
                <ProposalHistory />
              </ProtectedRoute>
            }
          />
          <Route
            path="/proposals/new"
            element={
              <ProtectedRoute>
                <CreateProposalPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/proposals/:id"
            element={
              <ProtectedRoute>
                <ProposalDetails />
              </ProtectedRoute>
            }
          />

          {/* ── Purchase Order routes ──────────────────────────────── */}
          <Route
            path="/purchase-orders"
            element={
              <ProtectedRoute>
                <PurchaseOrderList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/purchase-orders/new"
            element={
              <ProtectedRoute>
                <CreatePurchaseOrderPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/purchase-orders/:id"
            element={
              <ProtectedRoute>
                <PurchaseOrderDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/purchase-orders/:id/edit"
            element={
              <ProtectedRoute>
                <EditPurchaseOrderPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedRoute>
                <NotificationInboxPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notification-settings"
            element={
              <ProtectedRoute>
                <NotificationSettingsPage />
              </ProtectedRoute>
            }
          />

          {/* ── Module 11: Payment & Financial Tracking ─────────────────── */}
          <Route
            path="/payment-tracking"
            element={
              <ProtectedRoute>
                <PaymentTrackingDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/payment-tracking/:projectId"
            element={
              <ProtectedRoute>
                <ProjectPaymentDetailPage />
              </ProtectedRoute>
            }
          />

          {/* ── Client Onboarding routes ───────────────────────────── */}
          <Route
            path="/client-onboardings"
            element={
              <ProtectedRoute>
                <ClientOnboardingList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/client-onboardings/new"
            element={
              <ProtectedRoute>
                <CreateClientOnboardingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/client-onboardings/:id"
            element={
              <ProtectedRoute>
                <ClientOnboardingDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/client-onboardings/:id/edit"
            element={
              <ProtectedRoute>
                <EditClientOnboardingPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/support-tickets"
            element={
              <ProtectedRoute>
                <SupportTicketDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/support-tickets/new"
            element={
              <ProtectedRoute>
                <CreateSupportTicketPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/support-tickets/:id"
            element={
              <ProtectedRoute>
                <SupportTicketWorkspace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/communication"
            element={
              <ProtectedRoute>
                <CommunicationPage />
              </ProtectedRoute>
            }
          />

          {/* ── Project Lifecycle routes ───────────────────────────── */}
          <Route
            path="/projects"
            element={
              <ProtectedRoute>
                <ProjectListPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/new"
            element={
              <ProtectedRoute>
                <CreateProjectPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/:id"
            element={
              <ProtectedRoute>
                <ProjectDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/:id/edit"
            element={
              <ProtectedRoute>
                <EditProjectPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/:id/workspace"
            element={
              <ProtectedRoute>
                <ProjectWorkspacePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/:id/documents"
            element={
              <ProtectedRoute>
                <ProjectDocumentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/:id/documents/:docType"
            element={
              <ProtectedRoute>
                <ProjectDocumentDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/:id/upload"
            element={
              <ProtectedRoute>
                <UploadDocumentPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/:id/version-history"
            element={
              <ProtectedRoute>
                <VersionHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/change-requests"
            element={
              <ProtectedRoute>
                <ChangeRequestListPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/change-requests/new"
            element={
              <ProtectedRoute>
                <CreateChangeRequestPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/change-requests/:id"
            element={
              <ProtectedRoute>
                <ChangeRequestDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/change-requests/:id/documents"
            element={
              <ProtectedRoute>
                <ChangeRequestDocumentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/change-requests/:id/invoice-preview"
            element={
              <ProtectedRoute>
                <ChangeRequestInvoicePreviewPage />
              </ProtectedRoute>
            }
          />

          {/* Agreement & Contract Management routes */}
          <Route
            path="/agreements"
            element={
              <ProtectedRoute>
                <AgreementList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/agreements/new"
            element={
              <ProtectedRoute>
                <CreateAgreementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/agreements/:id"
            element={
              <ProtectedRoute>
                <AgreementDetails />
              </ProtectedRoute>
            }
          />

          <Route
            path="/roles"
            element={
              <ProtectedRoute requiredAnyPermission={[PERMISSIONS.MANAGE_ROLES]}>
                <RoleList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/roles/:roleName"
            element={
              <ProtectedRoute requiredAnyPermission={[PERMISSIONS.MANAGE_ROLES]}>
                <RoleDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/roles/:roleName/permissions"
            element={
              <ProtectedRoute requiredAnyPermission={[PERMISSIONS.MANAGE_ROLES]}>
                <PermissionAssignment />
              </ProtectedRoute>
            }
          />

          <Route
            path="/reports"
            element={
              <ProtectedRoute>
                <ReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/audit-logs"
            element={
              <ProtectedRoute>
                <AuditLogsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <SettingsPage />
              </ProtectedRoute>
            }
          />

          {/* ── Client Communications Log (BRD §3.5) ─────────────────── */}
          <Route
            path="/client-communications"
            element={
              <ProtectedRoute>
                <ClientCommunicationsPage />
              </ProtectedRoute>
            }
          />

          {/* ── Resource Management route ──────────────────────────────── */}
          <Route
            path="/resource-management"
            element={
              <ProtectedRoute>
                <ResourceManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/resources/new"
            element={
              <ProtectedRoute>
                <CreateResourcePage />
              </ProtectedRoute>
            }
          />

          {/* ── Risk Management routes ──────────────────────────────── */}
          <Route
            path="/risk-management"
            element={
              <ProtectedRoute>
                <RiskManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/risks/new"
            element={
              <ProtectedRoute>
                <CreateRiskPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/risks/:id"
            element={
              <ProtectedRoute>
                <RiskDetailsPage />
              </ProtectedRoute>
            }
          />

          {/* ── Customer Health & Relationship Intelligence ───────────────── */}
          <Route
            path="/health-scorecard"
            element={
              <ProtectedRoute>
                <HealthScorecardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/accounts/:id/health"
            element={
              <ProtectedRoute>
                <Account360Page />
              </ProtectedRoute>
            }
          />
          <Route
            path="/churn-prediction"
            element={
              <ProtectedRoute>
                <ChurnPredictionPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/accounts/:id/stakeholder-map"
            element={
              <ProtectedRoute>
                <StakeholderMapPage />
              </ProtectedRoute>
            }
          />

          {/* ── Knowledge Base & Document Template Library (Knowledge Hub) ── */}
          <Route path="/knowledge-hub" element={<ProtectedRoute><KnowledgeHubDashboardPage /></ProtectedRoute>} />
          <Route path="/knowledge-hub/templates" element={<ProtectedRoute><TemplateLibraryPage /></ProtectedRoute>} />
          <Route path="/knowledge-hub/document-details/:id" element={<ProtectedRoute><KnowledgeDocumentDetailsPage /></ProtectedRoute>} />
          <Route path="/knowledge-hub/templates/new" element={<ProtectedRoute><TemplateEditorPage /></ProtectedRoute>} />
          <Route path="/knowledge-hub/templates/:id/edit" element={<ProtectedRoute><TemplateEditorPage /></ProtectedRoute>} />
          <Route path="/knowledge-hub/generate" element={<ProtectedRoute><DocumentGenerationPage /></ProtectedRoute>} />
          <Route path="/knowledge-hub/documents" element={<ProtectedRoute><GeneratedDocumentsPage /></ProtectedRoute>} />
          <Route path="/knowledge-hub/articles" element={<ProtectedRoute><KnowledgeArticlePage /></ProtectedRoute>} />
          <Route path="/knowledge-hub/articles/new" element={<ProtectedRoute><KnowledgeArticleEditorPage /></ProtectedRoute>} />
          <Route path="/knowledge-hub/articles/:id" element={<ProtectedRoute><KnowledgeArticlePage /></ProtectedRoute>} />
          <Route path="/knowledge-hub/articles/:id/edit" element={<ProtectedRoute><KnowledgeArticleEditorPage /></ProtectedRoute>} />

          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  </ThemeProvider>
  );
}

export default App;
