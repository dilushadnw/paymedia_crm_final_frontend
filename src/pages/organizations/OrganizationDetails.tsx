import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  Archive,
  ArrowLeft,
  ArrowUpRight,
  Briefcase,
  Building2,
  Edit3,
  FileText,
  Heart,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  Save,
  ShoppingCart,
  TrendingUp,
  UserRound,
  Wallet,
  X,
  Layers,
  Calendar,
  Clock,
  CheckCircle2,
  Users,
  GitPullRequest,
  AlarmClock,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import {
  archiveOrganization,
  createOrganizationContact,
  getOrganizationById,
  getOrganizationContacts,
  updateOrganization,
} from "../../services/organizationService";
import type {
  ContactCreateRequest,
  ContactResponse,
  OrganizationCreateRequest,
  OrganizationResponse,
} from "../../services/organizationService";
import { getLeads } from "../../services/leadService";
import type { LeadResponse } from "../../services/leadService";
import { getOpportunities } from "../../services/opportunityService";
import type { OpportunityResponse } from "../../services/opportunityService";
import { getProposals } from "../../services/proposalService";
import type { ProposalResponse } from "../../services/proposalService";
import { getAgreements } from "../../services/agreementService";
import type { AgreementResponse } from "../../services/agreementService";
import { getPurchaseOrders } from "../../services/purchaseOrderService";
import type { PurchaseOrderSummaryResponse } from "../../services/purchaseOrderService";
import { getProjectPaymentSummaries } from "../../services/paymentMilestoneService";
import type { ProjectPaymentSummary } from "../../services/paymentMilestoneService";
import { getProjects } from "../../services/projectLifecycleService";
import type { ProjectSummaryResponse } from "../../services/projectLifecycleService";
import { getClientCommunications } from "../../services/communicationService";
import type { ClientCommunication } from "../../services/communicationService";
import { getSupportTickets } from "../../services/supportTicketService";
import type { SupportTicketSummary } from "../../services/supportTicketService";
import { getChangeRequests } from "../../services/changeRequestService";
import type { ChangeRequest } from "../../services/changeRequestService";

// ─── Constants ───────────────────────────────────────────────────────────────
const emptyContact: ContactCreateRequest = {
  fullName: "",
  department: "",
  jobTitle: "",
  businessEmail: "",
  mobileNumber: "",
  roleTags: [],
};

const roleOptions = ["Technical", "Decision Maker", "Finance", "Legal", "Operations", "Exec. Sponsor", "Other"];

const tierClass: Record<string, string> = {
  Strategic: "bg-blue-500/15 text-blue-300 border-blue-500/30",
  Enterprise: "bg-blue-500/15 text-blue-300 border-blue-500/30",
  Growth: "bg-amber-500/15 text-amber-300 border-amber-500/30",
};

const healthClass: Record<string, string> = {
  Healthy: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  Monitor: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  "At Risk": "bg-rose-500/15 text-rose-300 border-rose-500/30",
};

type TabId = "overview" | "leads" | "opportunities" | "proposals" | "agreements" | "purchase-orders" | "payments" | "projects" | "change-requests" | "communications" | "health";

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: "overview", label: "Overview", icon: <UserRound size={15} /> },
  { id: "leads", label: "Leads", icon: <TrendingUp size={15} /> },
  { id: "opportunities", label: "Opportunities", icon: <Briefcase size={15} /> },
  { id: "projects", label: "Projects", icon: <Building2 size={15} /> },
  { id: "change-requests", label: "Change Requests", icon: <GitPullRequest size={15} /> },
  { id: "agreements", label: "Agreements", icon: <Layers size={15} /> },
  { id: "purchase-orders", label: "Purchase Orders", icon: <ShoppingCart size={15} /> },
  { id: "communications", label: "Communication Log", icon: <MessageSquare size={15} /> },
  { id: "health", label: "Health", icon: <Heart size={15} /> },
];

// ─── Status badge helpers ─────────────────────────────────────────────────────
const badge = (text: string, color: string) => (
  <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border ${color}`}>
    {text}
  </span>
);

const leadStageBadge = (stage: string) => {
  const map: Record<string, string> = {
    NEW: "bg-sky-500/10 text-sky-400 border-sky-500/20",
    QUALIFIED: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    IN_DISCUSSION: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
    PROPOSAL_SENT: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    WON: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    LOST: "bg-rose-500/10 text-rose-400 border-rose-500/20",
    DORMANT: "bg-gray-500/10 text-gray-400 border-gray-500/20",
  };
  return badge(stage.replace("_", " "), map[stage] || "bg-white/5 text-gray-400 border-white/10");
};

const oppStageBadge = (stage: string) => {
  const map: Record<string, string> = {
    QUALIFICATION: "bg-sky-500/10 text-sky-400 border-sky-500/20",
    PROPOSAL_IN_PROGRESS: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    CLOSED_WON: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    CLOSED_LOST: "bg-rose-500/10 text-rose-400 border-rose-500/20",
  };
  return badge(stage.replace(/_/g, " "), map[stage] || "bg-white/5 text-gray-400 border-white/10");
};

const statusBadge = (status: string) => {
  const map: Record<string, string> = {
    DRAFT: "bg-gray-500/10 text-gray-400 border-gray-500/20",
    ACTIVE: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    APPROVED: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    ACCEPTED: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    SUBMITTED: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    IN_ASSESSMENT: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    CLARIFICATION_REQUESTED: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    UNDER_REVIEW: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    UNDER_LEGAL_REVIEW: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    REJECTED: "bg-rose-500/10 text-rose-400 border-rose-500/20",
    LOST: "bg-rose-500/10 text-rose-400 border-rose-500/20",
    EXPIRED: "bg-rose-500/10 text-rose-400 border-rose-500/20",
    RECEIVED: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    CONVERTED: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    PLANNED: "bg-sky-500/10 text-sky-400 border-sky-500/20",
    ON_HOLD: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    COMPLETED: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    CANCELLED: "bg-rose-500/10 text-rose-400 border-rose-500/20",
    OPEN: "bg-sky-500/10 text-sky-400 border-sky-500/20",
    IN_PROGRESS: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    RESOLVED: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    CLOSED: "bg-gray-500/10 text-gray-400 border-gray-500/20",
    PAID: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    PENDING: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    INVOICED: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    OVERDUE: "bg-rose-500/10 text-rose-400 border-rose-500/20",
  };
  return badge(status.replace(/_/g, " "), map[status] || "bg-white/5 text-gray-400 border-white/10");
};

const lkr = (v?: number) =>
  v !== undefined ? `LKR ${new Intl.NumberFormat("en-US").format(v)}` : "—";

const fmt = (d?: string) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";

const formatDateTime = (iso?: string) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// ─── Sub-components ───────────────────────────────────────────────────────────
const EmptyState: React.FC<{ icon: React.ReactNode; title: string; sub: string }> = ({ icon, title, sub }) => (
  <div className="py-16 text-center">
    <div className="text-gray-400 dark:text-gray-600 mb-3 flex justify-center">{icon}</div>
    <p className="text-gray-900 dark:text-white font-semibold">{title}</p>
    <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">{sub}</p>
  </div>
);

const SectionHeader: React.FC<{ title: string; count?: number; sub?: string; action?: React.ReactNode }> = ({ title, count, sub, action }) => (
  <div className="px-6 py-5 border-b border-gray-100 dark:border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
    <div>
      <div className="flex items-center gap-2.5">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h2>
        {count !== undefined && (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-500/20">
            {count}
          </span>
        )}
      </div>
      {sub && <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">{sub}</p>}
    </div>
    {action}
  </div>
);

const TRow: React.FC<{ children: React.ReactNode; onClick?: () => void }> = ({ children, onClick }) => (
  <tr
    onClick={onClick}
    className={`border-b border-gray-100 dark:border-white/5 ${onClick ? "hover:bg-gray-50/70 dark:hover:bg-white/[0.02] cursor-pointer" : ""} transition-colors`}
  >
    {children}
  </tr>
);

const TH: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <th className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">{children}</th>
);

const TD: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
  <td className={`px-5 py-4 text-sm text-gray-800 dark:text-gray-300 ${className}`}>{children}</td>
);

// ─── Main Component ───────────────────────────────────────────────────────────
const OrganizationDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // core data
  const [organization, setOrganization] = useState<OrganizationResponse | null>(null);
  const [contacts, setContacts] = useState<ContactResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // forms
  const [contactForm, setContactForm] = useState<ContactCreateRequest>(emptyContact);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState<OrganizationCreateRequest | null>(null);

  // active section for navigation highlighting
  const [activeSection, setActiveSection] = useState<TabId>("overview");

  // data states
  const [leads, setLeads] = useState<LeadResponse[]>([]);
  const [opportunities, setOpportunities] = useState<OpportunityResponse[]>([]);
  const [proposals, setProposals] = useState<ProposalResponse[]>([]);
  const [agreements, setAgreements] = useState<AgreementResponse[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderSummaryResponse[]>([]);
  const [payments, setPayments] = useState<ProjectPaymentSummary[]>([]);
  const [projects, setProjects] = useState<ProjectSummaryResponse[]>([]);
  const [changeRequests, setChangeRequests] = useState<ChangeRequest[]>([]);
  const [communications, setCommunications] = useState<ClientCommunication[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicketSummary[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  // Load all organization data and related records
  const loadDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const org = await getOrganizationById(id);
      setOrganization(org);

      try {
        setContacts(await getOrganizationContacts(id));
      } catch {
        setContacts([]);
      }

      // Fetch all related entities in parallel
      setDataLoading(true);
      await Promise.allSettled([
        getLeads(0, 100).then((r) => setLeads(r.content.filter((l) => l.organizationId === id))),
        getOpportunities(0, 100).then((r) => setOpportunities(r.content.filter((o) => o.organizationId === id))),
        getProposals(0, 100).then((r) => setProposals(r.content.filter((p) => p.organizationId === id))),
        getAgreements(0, 100).then((r) => setAgreements(r.content.filter((a) => a.organizationId === id))),
        getPurchaseOrders(0, 100, undefined, undefined, id).then((r) => setPurchaseOrders(r.content)),
        getProjectPaymentSummaries().then((all) => setPayments(all.filter((p) => p.organizationName === org?.organizationName))),
        getProjects(0, 100, undefined, undefined, id).then((r) => setProjects(r.content)),
        getChangeRequests(0, 100, undefined, undefined, undefined, id).then((r) => setChangeRequests(r.content || [])),
        getClientCommunications(id).then((items) => setCommunications(items || [])),
        getSupportTickets(0, 100).then((r) => setSupportTickets(r.content.filter((t) => t.organizationId === id))),
      ]);
    } catch {
      setError("Failed to load organization details");
    } finally {
      setLoading(false);
      setDataLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  // Track active section on scroll within <main>
  useEffect(() => {
    const mainEl = document.querySelector("main");
    if (!mainEl) return;

    const handleScroll = () => {
      const scrollPos = mainEl.scrollTop + 140;
      for (let i = TABS.length - 1; i >= 0; i--) {
        const el = document.getElementById(`section-${TABS[i].id}`);
        if (el && el.offsetTop <= scrollPos) {
          setActiveSection(TABS[i].id);
          break;
        }
      }
    };

    mainEl.addEventListener("scroll", handleScroll, { passive: true });
    return () => mainEl.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToSection = (tabId: TabId) => {
    setActiveSection(tabId);
    const target = document.getElementById(`section-${tabId}`);
    const mainEl = document.querySelector("main");
    if (target && mainEl) {
      // 85px offset for the sticky sub-navbar
      const targetTop = Math.max(0, target.offsetTop - 85);
      mainEl.scrollTo({ top: targetTop, behavior: "smooth" });
    }
  };

  const getTabCount = (tabId: TabId): number | undefined => {
    switch (tabId) {
      case "overview": return contacts.length;
      case "leads": return leads.length;
      case "opportunities": return opportunities.length;
      case "proposals": return proposals.length;
      case "agreements": return agreements.length;
      case "purchase-orders": return purchaseOrders.length;
      case "payments": return payments.length;
      case "projects": return projects.length;
      case "change-requests": return changeRequests.length;
      case "communications": return communications.length;
      case "health": return supportTickets.length;
      default: return undefined;
    }
  };

  // ── Handlers ──
  const updateContactField = (field: keyof ContactCreateRequest, value: string) =>
    setContactForm((c) => ({ ...c, [field]: value }));

  const toggleRole = (role: string) =>
    setContactForm((c) => ({
      ...c,
      roleTags: c.roleTags.includes(role) ? c.roleTags.filter((r) => r !== role) : [...c.roleTags, role],
    }));

  const openAddContact = () => {
    setContactForm(emptyContact);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditOrganization = () => {
    if (!organization) return;
    setEditForm({
      organizationName: organization.organizationName,
      tradingName: organization.tradingName || "",
      registrationNumber: organization.registrationNumber || "",
      industrySector: organization.industrySector || "",
      contactNumber: organization.contactNumber || "",
      emailAddress: organization.emailAddress || "",
      address: organization.address || "",
      companySize: organization.companySize || "",
      healthStatus: organization.healthStatus || "",
      accountTier: organization.accountTier || "",
      notes: organization.notes || "",
    });
    setFormError(null);
    setEditOpen(true);
  };

  const updateOrganizationField = (field: keyof OrganizationCreateRequest, value: string) =>
    setEditForm((c) => (c ? { ...c, [field]: value } : c));

  const handleOrganizationUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !editForm) return;
    if (!editForm.organizationName.trim()) { setFormError("Organization name is required"); return; }
    if (editForm.contactNumber && editForm.contactNumber.length !== 10) {
      setFormError("Contact number must be exactly 10 digits"); return;
    }
    setActionLoading(true);
    setFormError(null);
    try {
      const updated = await updateOrganization(id, editForm);
      setOrganization(updated);
      setEditOpen(false);
    } catch (err: any) {
      setFormError(err?.response?.data?.message || "Failed to update organization");
    } finally {
      setActionLoading(false);
    }
  };

  const handleArchiveOrganization = async () => {
    if (!id) return;
    if (!window.confirm("Archive this organization?")) return;
    setActionLoading(true);
    try {
      await archiveOrganization(id);
      navigate("/organizations");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to archive organization");
    } finally {
      setActionLoading(false);
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setFormError(null);
    if (!contactForm.fullName.trim()) { setFormError("Full name is required"); return; }
    if (contactForm.mobileNumber && contactForm.mobileNumber.length !== 10) {
      setFormError("Mobile number must be exactly 10 digits"); return;
    }
    setSaving(true);
    try {
      const created = await createOrganizationContact(id, { ...contactForm, fullName: contactForm.fullName.trim() });
      setContacts((c) => [created, ...c]);
      setModalOpen(false);
    } catch (err: any) {
      setFormError(err?.response?.data?.message || "Failed to save contact");
    } finally {
      setSaving(false);
    }
  };


  const renderSectionLoading = () => (
    <div className="py-12 flex items-center justify-center gap-3 text-gray-500 dark:text-gray-400">
      <div className="h-5 w-5 animate-spin rounded-full border-2 border-solid border-blue-500 border-r-transparent" />
      <span className="text-sm font-medium">Loading data...</span>
    </div>
  );

  return (
    <DashboardLayout pageTitle="Organization View">
      {/* ── Sub-Navbar Always Pinned Directly under Top Navbar ── */}
      <div className="sticky -top-6 -mt-6 -mx-6 px-6 py-2.5 mb-6 bg-white/95 dark:bg-[#15171e]/95 backdrop-blur-md border-b border-gray-200 dark:border-white/10 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="w-full overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex items-center gap-1.5 min-w-max py-0.5">
              {TABS.map((tab) => {
                const count = getTabCount(tab.id);
                const isActive = activeSection === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => scrollToSection(tab.id)}
                    className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition whitespace-nowrap cursor-pointer ${
                      isActive
                        ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                        : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/5"
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                    {count !== undefined && (
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                          isActive
                            ? "bg-white/25 text-white"
                            : "bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300"
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto pb-20">
        <button
          onClick={() => navigate("/organizations")}
          className="flex items-center gap-2 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition mb-6 text-sm font-medium"
        >
          <ArrowLeft size={16} />
          Back to Organizations
        </button>

        {error && (
          <div className="mb-5 bg-red-500/10 border border-red-500/20 text-red-500 dark:text-red-400 p-4 rounded-2xl flex items-center gap-3">
            <AlertCircle size={20} className="shrink-0" />
            <span className="text-sm font-semibold">{error}</span>
          </div>
        )}

        {loading ? (
          <div className="bg-white dark:bg-[#15171e] border border-gray-200 dark:border-white/5 rounded-3xl p-16 text-center shadow-sm">
            <div className="inline-block h-7 w-7 animate-spin rounded-full border-2 border-solid border-blue-500 border-r-transparent" />
            <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">Loading organization 360° view...</p>
          </div>
        ) : organization ? (
          <>
            {/* ── Header Card ── */}
            <section className="bg-white dark:bg-[#15171e] border border-gray-200 dark:border-white/5 rounded-3xl p-6 shadow-sm mb-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="flex items-start gap-4">
                  <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center text-white shrink-0 shadow-md shadow-blue-500/20">
                    <Building2 size={28} />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{organization.organizationName}</h1>
                      {organization.accountTier && (
                        <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${tierClass[organization.accountTier] || "bg-gray-100 text-gray-700 dark:bg-white/5 dark:text-gray-400 border-gray-200 dark:border-white/10"}`}>
                          {organization.accountTier}
                        </span>
                      )}
                      {organization.healthStatus && (
                        <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${healthClass[organization.healthStatus] || "bg-gray-100 text-gray-700 dark:bg-white/5 dark:text-gray-400 border-gray-200 dark:border-white/10"}`}>
                          {organization.healthStatus}
                        </span>
                      )}
                    </div>
                    <p className="text-gray-500 dark:text-gray-400 text-sm mt-1.5">
                      {organization.tradingName || organization.registrationNumber || "Organization Profile"}
                    </p>
                    <div className="flex flex-wrap gap-4 mt-2 text-sm text-gray-600 dark:text-gray-400">
                      {organization.contactNumber && <span className="flex items-center gap-1.5"><Phone size={13} />{organization.contactNumber}</span>}
                      {organization.emailAddress && <span className="flex items-center gap-1.5"><Mail size={13} />{organization.emailAddress}</span>}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 lg:self-start lg:mt-1">
                  <button onClick={openEditOrganization} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-white/5 dark:hover:bg-white/10 text-gray-800 dark:text-white border border-gray-200 dark:border-white/5 transition font-semibold text-sm">
                    <Edit3 size={15} /> Edit
                  </button>
                  <button disabled={actionLoading} onClick={handleArchiveOrganization} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/20 transition font-semibold text-sm disabled:opacity-50">
                    <Archive size={15} /> Archive
                  </button>
                </div>
              </div>
            </section>

            {/* ── All Sections Rendered Under Each Other ── */}
            <div className="space-y-8">
              {/* 1. OVERVIEW & CONTACTS */}
              <section id="section-overview" className="scroll-mt-6 bg-white dark:bg-[#15171e] border border-gray-200 dark:border-white/5 rounded-3xl shadow-sm overflow-hidden">
                <SectionHeader title="Organization Overview" sub="Core organizational details and stakeholders" />
                
                {/* Key info grid */}
                <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[
                    { label: "Industry / Sector", value: organization.industrySector || "—" },
                    { label: "Company Size", value: organization.companySize || "—" },
                    { label: "Account Tier", value: organization.accountTier || "—" },
                    { label: "Health Status", value: organization.healthStatus || "—" },
                    { label: "Registration Number", value: organization.registrationNumber || "—" },
                    { label: "Trading Name", value: organization.tradingName || "—" },
                    { label: "Contact Number", value: organization.contactNumber || "—" },
                    { label: "Email Address", value: organization.emailAddress || "—" },
                    { label: "Address", value: organization.address || "—" },
                  ].map(({ label, value }) => (
                    <div key={label} className="bg-gray-50 dark:bg-[#1e2028] border border-gray-200/70 dark:border-white/5 rounded-2xl p-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">{label}</p>
                      <p className="text-sm text-gray-900 dark:text-white font-medium break-words">{value}</p>
                    </div>
                  ))}
                </div>

                {/* Notes */}
                {organization.notes && (
                  <div className="px-6 pb-6">
                    <div className="bg-gray-50 dark:bg-[#1e2028] border border-gray-200/70 dark:border-white/5 rounded-2xl p-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">Internal Notes</p>
                      <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">{organization.notes}</p>
                    </div>
                  </div>
                )}

                {/* Contacts Header & List */}
                <div className="px-6 py-5 border-t border-gray-100 dark:border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-base font-bold text-gray-900 dark:text-white">Contacts ({contacts.length})</h3>
                    <p className="text-gray-500 dark:text-gray-400 text-sm">Key stakeholders connected to this organization</p>
                  </div>
                  <button
                    onClick={openAddContact}
                    className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl font-semibold text-sm transition shadow-sm"
                  >
                    <Plus size={16} /> Add Contact
                  </button>
                </div>
                <div className="px-6 pb-6">
                  {contacts.length === 0 ? (
                    <div className="border border-dashed border-gray-200 dark:border-white/10 rounded-2xl p-10 text-center">
                      <UserRound size={32} className="mx-auto text-gray-400 dark:text-gray-600 mb-3" />
                      <p className="text-gray-800 dark:text-white font-semibold">No contacts yet</p>
                      <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Add the first contact for this organization.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {contacts.map((contact) => (
                        <article
                          key={contact.id}
                          onClick={() => navigate(`/contacts/${contact.id}`)}
                          className="bg-gray-50 dark:bg-[#1e2028] border border-gray-200/70 dark:border-white/5 rounded-2xl p-5 hover:bg-gray-100/80 dark:hover:bg-white/[0.04] transition cursor-pointer"
                        >
                          <div className="flex items-start gap-3">
                            <div className="h-10 w-10 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-300 flex items-center justify-center font-bold text-sm shrink-0">
                              {initials(contact.fullName)}
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-gray-900 dark:text-white font-semibold truncate">{contact.fullName}</h3>
                              <p className="text-gray-500 dark:text-gray-400 text-sm truncate">{contact.jobTitle || contact.department || "Contact"}</p>
                            </div>
                          </div>
                          <div className="mt-4 space-y-2 text-sm text-gray-600 dark:text-gray-400">
                            {contact.mobileNumber && <p className="flex items-center gap-2"><Phone size={14} className="text-gray-400 dark:text-gray-500" />{contact.mobileNumber}</p>}
                            {contact.businessEmail && <p className="flex items-center gap-2 break-all"><Mail size={14} className="text-gray-400 dark:text-gray-500 shrink-0" />{contact.businessEmail}</p>}
                          </div>
                          {contact.roleTags.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-4">
                              {contact.roleTags.map((tag) => (
                                <span key={tag} className="px-2 py-1 rounded-lg bg-gray-200/70 dark:bg-white/5 text-gray-700 dark:text-gray-300 text-xs font-semibold">{tag}</span>
                              ))}
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* 2. LEADS */}
              <section id="section-leads" className="scroll-mt-6 bg-white dark:bg-[#15171e] border border-gray-200 dark:border-white/5 rounded-3xl shadow-sm overflow-hidden">
                <SectionHeader title="Leads" count={leads.length} sub="Sales leads associated with this organization" />
                {dataLoading && leads.length === 0 ? renderSectionLoading() : leads.length === 0 ? (
                  <EmptyState icon={<TrendingUp size={36} />} title="No leads found" sub="No sales leads linked to this organization." />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50/75 dark:bg-white/[0.02]">
                        <tr><TH>Name</TH><TH>Stage</TH><TH>Score</TH><TH>Est. Value</TH><TH>Owner</TH><TH>Created</TH><TH></TH></tr>
                      </thead>
                      <tbody>
                        {leads.map((l) => (
                          <TRow key={l.id} onClick={() => navigate(`/leads/${l.id}`)}>
                            <TD><span className="font-semibold text-gray-900 dark:text-white">{l.fullName}</span></TD>
                            <TD>{leadStageBadge(l.leadStage)}</TD>
                            <TD><span className="text-xs font-semibold">{l.score || "—"}</span></TD>
                            <TD>{l.estimatedValue ? lkr(l.estimatedValue) : "—"}</TD>
                            <TD>{l.ownerName || "—"}</TD>
                            <TD>{fmt(l.createdAt)}</TD>
                            <TD><ArrowUpRight size={14} className="text-gray-400 dark:text-gray-500" /></TD>
                          </TRow>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* 3. OPPORTUNITIES */}
              <section id="section-opportunities" className="scroll-mt-6 bg-white dark:bg-[#15171e] border border-gray-200 dark:border-white/5 rounded-3xl shadow-sm overflow-hidden">
                <SectionHeader title="Opportunities" count={opportunities.length} sub="Deals in the pipeline for this organization" />
                {dataLoading && opportunities.length === 0 ? renderSectionLoading() : opportunities.length === 0 ? (
                  <EmptyState icon={<Briefcase size={36} />} title="No opportunities found" sub="No opportunities linked to this organization." />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50/75 dark:bg-white/[0.02]">
                        <tr><TH>Opportunity</TH><TH>Stage</TH><TH>Target Value</TH><TH>Close Date</TH><TH>Owner</TH><TH></TH></tr>
                      </thead>
                      <tbody>
                        {opportunities.map((o) => (
                          <TRow key={o.id} onClick={() => navigate(`/opportunities/${o.id}`)}>
                            <TD><span className="font-semibold text-gray-900 dark:text-white">{o.opportunityName}</span></TD>
                            <TD>{oppStageBadge(o.stage)}</TD>
                            <TD>{o.targetValue ? lkr(o.targetValue) : "—"}</TD>
                            <TD>{fmt(o.expectedCloseDate)}</TD>
                            <TD>{o.ownerName || "—"}</TD>
                            <TD><ArrowUpRight size={14} className="text-gray-400 dark:text-gray-500" /></TD>
                          </TRow>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* 4. PROJECTS (Moved right after Opportunities) */}
              <section id="section-projects" className="scroll-mt-6 bg-white dark:bg-[#15171e] border border-gray-200 dark:border-white/5 rounded-3xl shadow-sm overflow-hidden">
                <SectionHeader title="Projects" count={projects.length} sub="Project lifecycle entries for this organization" />
                {dataLoading && projects.length === 0 ? renderSectionLoading() : projects.length === 0 ? (
                  <EmptyState icon={<Building2 size={36} />} title="No projects found" sub="No projects linked to this organization." />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50/75 dark:bg-white/[0.02]">
                        <tr><TH>Project #</TH><TH>Name</TH><TH>Status</TH><TH>Manager</TH><TH>Start Date</TH><TH>Target Completion</TH><TH></TH></tr>
                      </thead>
                      <tbody>
                        {projects.map((p) => (
                          <TRow key={p.id} onClick={() => navigate(`/projects/${p.id}`)}>
                            <TD><span className="font-mono text-xs text-gray-500 dark:text-gray-400">{p.projectNumber}</span></TD>
                            <TD><span className="font-semibold text-gray-900 dark:text-white">{p.projectName}</span></TD>
                            <TD>{statusBadge(p.status)}</TD>
                            <TD>{p.projectManagerName || "—"}</TD>
                            <TD>{fmt(p.startDate)}</TD>
                            <TD>{fmt(p.targetCompletionDate)}</TD>
                            <TD><ArrowUpRight size={14} className="text-gray-400 dark:text-gray-500" /></TD>
                          </TRow>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* CHANGE REQUESTS */}
              <section id="section-change-requests" className="scroll-mt-6 bg-white dark:bg-[#15171e] border border-gray-200 dark:border-white/5 rounded-3xl shadow-sm overflow-hidden">
                <SectionHeader
                  title="Change Requests"
                  count={changeRequests.length}
                  sub="Change requests and scope amendments for this organization"
                  action={
                    <button
                      type="button"
                      onClick={() => navigate("/change-requests/new", { state: { organizationId: id } })}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition shadow-sm"
                    >
                      <Plus size={13} />
                      Create CR
                    </button>
                  }
                />
                {dataLoading && changeRequests.length === 0 ? renderSectionLoading() : changeRequests.length === 0 ? (
                  <EmptyState icon={<GitPullRequest size={36} />} title="No change requests found" sub="No change requests linked to this organization." />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50/75 dark:bg-white/[0.02]">
                        <tr>
                          <TH>CR Number</TH>
                          <TH>Title</TH>
                          <TH>Project</TH>
                          <TH>Status</TH>
                          <TH>Requested Date</TH>
                          <TH>Financial Impact</TH>
                          <TH></TH>
                        </tr>
                      </thead>
                      <tbody>
                        {changeRequests.map((cr) => (
                          <TRow key={cr.id} onClick={() => navigate(`/change-requests/${cr.id}`)}>
                            <TD><span className="font-mono text-xs text-gray-500 dark:text-gray-400">{cr.requestNumber}</span></TD>
                            <TD><span className="font-semibold text-gray-900 dark:text-white">{cr.title}</span></TD>
                            <TD><span className="text-gray-600 dark:text-gray-400">{cr.projectName || "—"}</span></TD>
                            <TD>{statusBadge(cr.status)}</TD>
                            <TD>{fmt(cr.requestedDate)}</TD>
                            <TD>
                              {cr.impact?.financialDelta != null
                                ? `${cr.impact.financialDelta >= 0 ? "+" : ""}${lkr(cr.impact.financialDelta)}`
                                : "—"}
                            </TD>
                            <TD><ArrowUpRight size={14} className="text-gray-400 dark:text-gray-500" /></TD>
                          </TRow>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* 5. AGREEMENTS */}
              <section id="section-agreements" className="scroll-mt-6 bg-white dark:bg-[#15171e] border border-gray-200 dark:border-white/5 rounded-3xl shadow-sm overflow-hidden">
                <SectionHeader title="Agreements" count={agreements.length} sub="Contracts and legal agreements for this organization" />
                {dataLoading && agreements.length === 0 ? renderSectionLoading() : agreements.length === 0 ? (
                  <EmptyState icon={<Layers size={36} />} title="No agreements found" sub="No agreements linked to this organization." />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50/75 dark:bg-white/[0.02]">
                        <tr><TH>Code</TH><TH>Title</TH><TH>Type</TH><TH>Status</TH><TH>Effective Date</TH><TH>Expiry</TH><TH></TH></tr>
                      </thead>
                      <tbody>
                        {agreements.map((a) => (
                          <TRow key={a.id} onClick={() => navigate(`/agreements/${a.id}`)}>
                            <TD><span className="font-mono text-xs text-gray-500 dark:text-gray-400">{a.agreementCode}</span></TD>
                            <TD><span className="font-semibold text-gray-900 dark:text-white">{a.agreementTitle}</span></TD>
                            <TD><span className="text-xs text-gray-500 dark:text-gray-400">{a.agreementType}</span></TD>
                            <TD>{statusBadge(a.status)}</TD>
                            <TD>{fmt(a.effectiveDate)}</TD>
                            <TD>{fmt(a.expirationDate)}</TD>
                            <TD><ArrowUpRight size={14} className="text-gray-400 dark:text-gray-500" /></TD>
                          </TRow>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* 6. PURCHASE ORDERS */}
              <section id="section-purchase-orders" className="scroll-mt-6 bg-white dark:bg-[#15171e] border border-gray-200 dark:border-white/5 rounded-3xl shadow-sm overflow-hidden">
                <SectionHeader title="Purchase Orders" count={purchaseOrders.length} sub="Purchase orders received from this organization" />
                {dataLoading && purchaseOrders.length === 0 ? renderSectionLoading() : purchaseOrders.length === 0 ? (
                  <EmptyState icon={<ShoppingCart size={36} />} title="No purchase orders found" sub="No POs linked to this organization." />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50/75 dark:bg-white/[0.02]">
                        <tr><TH>PO Number</TH><TH>Title</TH><TH>Status</TH><TH>Amount</TH><TH>Issue Date</TH><TH>Expiry</TH><TH></TH></tr>
                      </thead>
                      <tbody>
                        {purchaseOrders.map((po) => (
                          <TRow key={po.id} onClick={() => navigate(`/purchase-orders/${po.id}`)}>
                            <TD><span className="font-mono text-xs text-gray-500 dark:text-gray-400">{po.purchaseOrderNumber}</span></TD>
                            <TD><span className="font-semibold text-gray-900 dark:text-white">{po.title}</span></TD>
                            <TD>{statusBadge(po.status)}</TD>
                            <TD>{lkr(po.amount)}</TD>
                            <TD>{fmt(po.issueDate)}</TD>
                            <TD>{fmt(po.expiryDate)}</TD>
                            <TD><ArrowUpRight size={14} className="text-gray-400 dark:text-gray-500" /></TD>
                          </TRow>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* 9. COMMUNICATION LOG & MEETINGS */}
              <section id="section-communications" className="scroll-mt-6 bg-white dark:bg-[#15171e] border border-gray-200 dark:border-white/5 rounded-3xl shadow-sm overflow-hidden">
                <SectionHeader
                  title="Communication Log"
                  count={communications.length}
                  sub="Scheduled meetings, client interactions and discussion minutes"
                  action={
                    <button
                      type="button"
                      onClick={() => navigate("/communications")}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition shadow-sm"
                    >
                      <Plus size={13} />
                      Schedule / Log Meeting
                    </button>
                  }
                />
                {(() => {
                  const isScheduled = (c: ClientCommunication) =>
                    c.status === "SCHEDULED" || (!c.status && Boolean(c.communicationDate && new Date(c.communicationDate).getTime() > Date.now()));

                  const scheduledMeetings = communications.filter(isScheduled);
                  const conductedMeetings = communications.filter((c) => !isScheduled(c));

                  if (dataLoading && communications.length === 0) {
                    return renderSectionLoading();
                  }

                  return (
                    <div className="p-6 space-y-8">
                      {/* 1. Upcoming & Scheduled Meetings */}
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                              <AlarmClock size={16} />
                            </div>
                            <div>
                              <h3 className="text-sm font-bold text-gray-900 dark:text-white">Scheduled Meetings</h3>
                              <p className="text-xs text-gray-500 dark:text-gray-400">Upcoming sessions and client appointments</p>
                            </div>
                          </div>
                          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                            {scheduledMeetings.length} Scheduled
                          </span>
                        </div>

                        {scheduledMeetings.length === 0 ? (
                          <div className="py-6 px-4 rounded-2xl bg-gray-50 dark:bg-[#1e2028] border border-gray-200/60 dark:border-white/5 text-center text-xs text-gray-500 dark:text-gray-400">
                            No upcoming meetings currently scheduled for this organization.
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {scheduledMeetings.map((item) => (
                              <div
                                key={item.id}
                                className="bg-gray-50 dark:bg-[#1e2028] border border-amber-500/25 rounded-2xl p-4.5 space-y-3 shadow-xs"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div>
                                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                                        <Users size={11} /> {item.channelType || "MEETING"}
                                      </span>
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                                        <AlarmClock size={11} /> Scheduled
                                      </span>
                                    </div>
                                    <h4 className="text-sm font-bold text-gray-900 dark:text-white leading-snug">
                                      {item.subject}
                                    </h4>
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-600 dark:text-gray-300">
                                  <div className="flex items-center gap-1.5">
                                    <Calendar size={13} className="text-amber-500 shrink-0" />
                                    <span className="font-semibold">{formatDateTime(item.communicationDate)}</span>
                                  </div>
                                  {item.contactName && (
                                    <div className="flex items-center gap-1.5">
                                      <UserRound size={13} className="text-gray-400 shrink-0" />
                                      <span>{item.contactName}</span>
                                    </div>
                                  )}
                                  {item.loggedByName && (
                                    <div className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400 text-[11px] col-span-full">
                                      <span>Organizer: {item.loggedByName}</span>
                                    </div>
                                  )}
                                </div>

                                {item.content && (
                                  <div className="text-xs text-gray-700 dark:text-gray-300 bg-white dark:bg-[#15171e] p-3 rounded-xl border border-gray-200/60 dark:border-white/5 whitespace-pre-wrap">
                                    <p className="font-semibold text-[10px] uppercase tracking-wider text-gray-400 mb-1">Agenda / Topics:</p>
                                    {item.content}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* 2. Conducted Meetings & Completed Interactions */}
                      <div className="space-y-4 pt-4 border-t border-gray-100 dark:border-white/5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                              <CheckCircle2 size={16} />
                            </div>
                            <div>
                              <h3 className="text-sm font-bold text-gray-900 dark:text-white">Conducted Meetings & Interactions</h3>
                              <p className="text-xs text-gray-500 dark:text-gray-400">Past discussions, MoM (minutes), and completed notes</p>
                            </div>
                          </div>
                          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                            {conductedMeetings.length} Conducted
                          </span>
                        </div>

                        {conductedMeetings.length === 0 ? (
                          <div className="py-6 px-4 rounded-2xl bg-gray-50 dark:bg-[#1e2028] border border-gray-200/60 dark:border-white/5 text-center text-xs text-gray-500 dark:text-gray-400">
                            No completed meetings or past communication records found.
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {conductedMeetings.map((item) => (
                              <div
                                key={item.id}
                                className="bg-gray-50 dark:bg-[#1e2028] border border-gray-200/70 dark:border-white/5 rounded-2xl p-4.5 space-y-2.5 hover:border-gray-300 dark:hover:border-white/10 transition"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div>
                                    <div className="flex flex-wrap items-center gap-2 mb-1">
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                                        {item.channelType || "COMMUNICATION"}
                                      </span>
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                        <CheckCircle2 size={11} /> {item.status || "COMPLETED"}
                                      </span>
                                      {item.direction && (
                                        <span className="text-[10px] text-gray-500 dark:text-gray-400">
                                          ({item.direction})
                                        </span>
                                      )}
                                    </div>
                                    <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                                      {item.subject}
                                    </h4>
                                  </div>
                                  <div className="text-right shrink-0">
                                    <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 justify-end">
                                      <Clock size={12} />
                                      {formatDateTime(item.communicationDate || item.createdAt)}
                                    </span>
                                    {item.nextFollowUpDate && (
                                      <span className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1 justify-end mt-0.5">
                                        <AlarmClock size={11} /> Follow-up: {formatDateTime(item.nextFollowUpDate)}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                                  {item.contactName && (
                                    <span className="flex items-center gap-1">
                                      <UserRound size={12} className="text-gray-400" />
                                      Contact: <strong className="text-gray-700 dark:text-gray-300 font-semibold">{item.contactName}</strong>
                                    </span>
                                  )}
                                  {item.loggedByName && (
                                    <span>
                                      Recorded by: <strong className="text-gray-700 dark:text-gray-300 font-semibold">{item.loggedByName}</strong>
                                    </span>
                                  )}
                                </div>

                                {item.content && (
                                  <div className="text-xs text-gray-700 dark:text-gray-300 bg-white dark:bg-[#15171e] p-3 rounded-xl border border-gray-200/50 dark:border-white/5 whitespace-pre-wrap">
                                    <p className="font-semibold text-[10px] uppercase tracking-wider text-gray-400 mb-1">Minutes / Discussion Notes:</p>
                                    {item.content}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </section>

              {/* 10. HEALTH & TICKETS */}
              <section id="section-health" className="scroll-mt-6 bg-white dark:bg-[#15171e] border border-gray-200 dark:border-white/5 rounded-3xl shadow-sm overflow-hidden">
                <SectionHeader title="Health & Support Tickets" count={supportTickets.length} sub="Client health status and active support tickets" />
                <div className="p-6 space-y-6">
                  {/* Health status banner */}
                  {(() => {
                    const healthColor = { Healthy: "emerald", Monitor: "amber", "At Risk": "rose" }[organization.healthStatus || ""] || "gray";
                    return (
                      <div className={`bg-${healthColor}-500/10 border border-${healthColor}-500/20 rounded-2xl p-5 flex items-center gap-5`}>
                        <div className={`w-12 h-12 rounded-2xl bg-${healthColor}-500/20 flex items-center justify-center shrink-0`}>
                          <Heart size={26} className={`text-${healthColor}-500`} />
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 dark:text-gray-400 font-semibold uppercase tracking-wider">Health Status</p>
                          <p className={`text-2xl font-bold text-${healthColor}-600 dark:text-${healthColor}-300 mt-0.5`}>{organization.healthStatus || "Not Set"}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Account tier: <span className="font-semibold text-gray-800 dark:text-white">{organization.accountTier || "—"}</span></p>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Support tickets list */}
                  <div>
                    <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">Support Tickets ({supportTickets.length})</h3>
                    {supportTickets.length === 0 ? (
                      <p className="text-sm text-gray-500 dark:text-gray-400">No support tickets found for this organization.</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-gray-50/75 dark:bg-white/[0.02]">
                            <tr><TH>Reference</TH><TH>Subject</TH><TH>Priority</TH><TH>Status</TH><TH>SLA</TH><TH>Created</TH><TH></TH></tr>
                          </thead>
                          <tbody>
                            {supportTickets.map((t) => (
                              <TRow key={t.id} onClick={() => navigate(`/support-tickets/${t.id}`)}>
                                <TD><span className="font-mono text-xs text-gray-500 dark:text-gray-400">{t.ticketReference}</span></TD>
                                <TD><span className="font-semibold text-gray-900 dark:text-white">{t.subject}</span></TD>
                                <TD>{statusBadge(t.priority)}</TD>
                                <TD>{statusBadge(t.status)}</TD>
                                <TD>
                                  {t.slaBreached
                                    ? <span className="text-rose-600 dark:text-rose-400 font-semibold text-xs">Breached</span>
                                    : <span className="text-emerald-600 dark:text-emerald-400 text-xs">OK</span>}
                                </TD>
                                <TD>{fmt(t.createdAt)}</TD>
                                <TD><ArrowUpRight size={14} className="text-gray-400 dark:text-gray-500" /></TD>
                              </TRow>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            </div>
          </>
        ) : null}
      </div>

      {/* ── Add Contact Modal ── */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center overflow-y-auto p-4">
          <form onSubmit={handleContactSubmit} className="w-full max-w-2xl my-auto bg-white dark:bg-[#15171e] border border-gray-200 dark:border-white/10 rounded-3xl shadow-2xl flex flex-col">
            <div className="px-6 py-5 border-b border-gray-100 dark:border-white/5 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Add Contact</h2>
                <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">{organization ? `Add stakeholder to ${organization.organizationName}` : "Add contact"}</p>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} className="h-9 w-9 rounded-xl flex items-center justify-center text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/5 transition" aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <div className="p-6 space-y-5">
              {formError && <div className="bg-red-500/10 border border-red-500/20 text-red-500 dark:text-red-400 p-3 rounded-2xl text-sm font-semibold">{formError}</div>}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Field label="Full Name"><input value={contactForm.fullName} onChange={(e) => updateContactField("fullName", e.target.value)} className={inputClass()} placeholder="Michael Chen" /></Field>
                <Field label="Department"><input value={contactForm.department} onChange={(e) => updateContactField("department", e.target.value)} className={inputClass()} placeholder="Engineering" /></Field>
                <Field label="Designation / Job Title"><input value={contactForm.jobTitle} onChange={(e) => updateContactField("jobTitle", e.target.value)} className={inputClass()} placeholder="Technical Director" /></Field>
                <Field label="Business Email"><input type="email" value={contactForm.businessEmail} onChange={(e) => updateContactField("businessEmail", e.target.value)} className={inputClass()} placeholder="m.chen@company.com" /></Field>
                <Field label="Mobile Number">
                  <input
                    value={contactForm.mobileNumber}
                    onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 10); updateContactField("mobileNumber", v); }}
                    className={inputClass()}
                    placeholder="0715656789"
                  />
                </Field>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-widest text-gray-500 dark:text-gray-400 mb-3">Contact Role Tagging</label>
                <div className="flex flex-wrap gap-2">
                  {roleOptions.map((role) => (
                    <button key={role} type="button" onClick={() => toggleRole(role)}
                      className={`px-3 py-2 rounded-xl text-sm font-semibold border transition ${contactForm.roleTags.includes(role) ? "bg-blue-500/15 text-blue-600 dark:text-blue-300 border-blue-500/30" : "bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-white/10 hover:text-gray-900 dark:hover:text-white"}`}>
                      {role}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="px-6 py-5 bg-gray-50 dark:bg-white/[0.02] border-t border-gray-100 dark:border-white/5 flex flex-col sm:flex-row justify-end gap-3">
              <button type="button" onClick={() => setModalOpen(false)} className="px-5 py-3 rounded-xl text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200/60 dark:hover:bg-white/5 transition font-semibold">Cancel</button>
              <button type="submit" disabled={saving} className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition font-semibold disabled:opacity-50 shadow-sm">
                <Save size={16} /> {saving ? "Saving..." : "Save Contact"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Edit Organization Modal ── */}
      {editOpen && editForm && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center overflow-y-auto p-4">
          <form onSubmit={handleOrganizationUpdate} className="w-full max-w-3xl my-auto bg-white dark:bg-[#15171e] border border-gray-200 dark:border-white/10 rounded-3xl shadow-2xl flex flex-col">
            <div className="px-6 py-5 border-b border-gray-100 dark:border-white/5 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Edit Organization</h2>
                <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Update core account details and segmentation.</p>
              </div>
              <button type="button" onClick={() => setEditOpen(false)} className="h-9 w-9 rounded-xl flex items-center justify-center text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/5 transition" aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <div className="p-6 space-y-5">
              {formError && <div className="bg-red-500/10 border border-red-500/20 text-red-500 dark:text-red-400 p-3 rounded-2xl text-sm font-semibold">{formError}</div>}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Field label="Organization Name"><input value={editForm.organizationName} onChange={(e) => updateOrganizationField("organizationName", e.target.value)} className={inputClass()} /></Field>
                <Field label="Trading Name"><input value={editForm.tradingName} onChange={(e) => updateOrganizationField("tradingName", e.target.value)} className={inputClass()} /></Field>
                <Field label="Registration Number"><input value={editForm.registrationNumber} onChange={(e) => updateOrganizationField("registrationNumber", e.target.value)} className={inputClass()} /></Field>
                <Field label="Industry / Sector">
                  <select value={editForm.industrySector} onChange={(e) => updateOrganizationField("industrySector", e.target.value)} className={inputClass()}>
                    <option value="">Select industry / sector</option>
                    <option value="Banking & Finance">Banking &amp; Finance</option>
                    <option value="Fintech">Fintech</option>
                    <option value="SaaS / AI">SaaS / AI</option>
                    <option value="Transportation">Transportation</option>
                    <option value="Retail">Retail</option>
                    <option value="Telecommunications">Telecommunications</option>
                    <option value="Other">Other</option>
                  </select>
                </Field>
                <Field label="Contact Number">
                  <input
                    value={editForm.contactNumber}
                    onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 10); updateOrganizationField("contactNumber", v); }}
                    placeholder="0715656789"
                    className={inputClass()}
                  />
                </Field>
                <Field label="Email Address"><input type="email" value={editForm.emailAddress} onChange={(e) => updateOrganizationField("emailAddress", e.target.value)} className={inputClass()} /></Field>
                <Field label="Company Size">
                  <select value={editForm.companySize} onChange={(e) => updateOrganizationField("companySize", e.target.value)} className={inputClass()}>
                    <option value="">Select size range</option>
                    <option value="1-50">1-50</option>
                    <option value="51-250">51-250</option>
                    <option value="251-1000">251-1000</option>
                    <option value="1000+">1000+</option>
                  </select>
                </Field>
                <Field label="Health Status">
                  <select value={editForm.healthStatus} onChange={(e) => updateOrganizationField("healthStatus", e.target.value)} className={inputClass()}>
                    <option value="">Not set</option>
                    <option value="Healthy">Healthy</option>
                    <option value="Monitor">Monitor</option>
                    <option value="At Risk">At Risk</option>
                  </select>
                </Field>
              </div>
              <Field label="Account Tier">
                <select value={editForm.accountTier} onChange={(e) => updateOrganizationField("accountTier", e.target.value)} className={inputClass()}>
                  <option value="">Unassigned</option>
                  <option value="Strategic">Strategic</option>
                  <option value="Enterprise">Enterprise</option>
                  <option value="Growth">Growth</option>
                </select>
              </Field>
              <Field label="Address"><textarea value={editForm.address} onChange={(e) => updateOrganizationField("address", e.target.value)} className={`${inputClass()} min-h-20 resize-none`} /></Field>
              <Field label="Notes"><textarea value={editForm.notes} onChange={(e) => updateOrganizationField("notes", e.target.value)} className={`${inputClass()} min-h-24 resize-none`} /></Field>
            </div>
            <div className="px-6 py-5 bg-gray-50 dark:bg-white/[0.02] border-t border-gray-100 dark:border-white/5 flex flex-col sm:flex-row justify-end gap-3">
              <button type="button" onClick={() => setEditOpen(false)} className="px-5 py-3 rounded-xl text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200/60 dark:hover:bg-white/5 transition font-semibold">Cancel</button>
              <button type="submit" disabled={actionLoading} className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition font-semibold disabled:opacity-50 shadow-sm">
                <Save size={16} /> {actionLoading ? "Saving..." : "Save Organization"}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
};

// ── Helper sub-components ─────────────────────────────────────────────────────
const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <label className="block text-xs font-semibold uppercase tracking-widest text-gray-500 mb-2">{label}</label>
    {children}
  </div>
);

const inputClass = () =>
  "w-full px-4 py-3 bg-gray-50 dark:bg-[#1e2028] border border-gray-200 dark:border-white/10 rounded-2xl text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all";

const initials = (name: string) =>
  name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();

export default OrganizationDetails;
