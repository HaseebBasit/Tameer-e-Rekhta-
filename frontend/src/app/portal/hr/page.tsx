"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { API_BASE, fetchWithAuth } from "@/lib/api";
import { usePortalUI, SectionHeader, SidePanel, readApi } from "@/components/portal/PortalUI";
import { LettersSection } from "@/components/portal/LettersSection";
import { OrgDepartmentsView } from "@/components/portal/OrgDepartmentsView";
import {
  Users,
  Briefcase,
  UserPlus,
  Calendar,
  Search,
  Filter,
  Plus,
  RefreshCw,
  CheckCircle2,
  Clock,
  AlertCircle,
  Eye,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  Building2,
  FileText,
  UserCheck,
  UserX,
  Mail,
  Phone,
  MapPin,
  Sparkles,
  Download,
  Megaphone,
  Send,
  FileSpreadsheet,
  KeyRound,
  Copy,
  Link2,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  canManageRecruitment,
  canExportHRData,
  canSendDepartmentAnnouncements,
  canCreateAccounts,
  isHRMember,
  isHRCoordinationIncharge,
} from "@/lib/authorization";

interface HRMetrics {
  totalEmployees: number;
  activeEmployees: number;
  activeCampaigns: number;
  totalApplications: number;
  pendingApplications: number;
  shortlistedApplications: number;
  interviewingApplications: number;
  selectedApplications: number;
  rejectedApplications: number;
  pendingLeaves: number;
  approvedLeaves: number;
}

interface CampaignItem {
  _id?: string;
  id?: string;
  title: string;
  department: string;
  description: string;
  requirements?: string[];
  openingsCount: number;
  deadline?: string;
  status: string;
  createdByName?: string;
  applicationsCount?: number;
  createdAt?: string;
}

interface ApplicationItem {
  _id?: string;
  id?: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  instagramId?: string;
  city?: string;
  age?: string;
  areaOfInterest?: string;
  department?: string;
  motivation?: string;
  coverLetter?: string;
  resumeUrl?: string;
  portfolioUrl?: string;
  source: string;
  status: string;
  submissionId?: string;
  reviewNotes?: string;
  assignedHR?: {
    id?: string;
    name?: string;
    email?: string;
    assignedAt?: string;
    assignedByName?: string;
    note?: string;
  };
  interviewDetails?: {
    scheduledAt?: string;
    durationMinutes?: number;
    interviewers?: string[];
    interviewerName?: string;
    mode?: string;
    meetingLink?: string;
    notes?: string;
    inviteSentAt?: string;
    inviteSentCount?: number;
    recommendation?: string;
    feedback?: string;
    rating?: number;
  };
  onboardingDetails?: {
    onboardedAt?: string;
    assignedRole?: string;
    assignedDepartment?: string;
    userId?: string;
  };
  statusHistory?: Array<{
    status: string;
    changedByName?: string;
    changedAt: string;
    note?: string;
  }>;
  createdAt: string;
}

interface EmployeeItem {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  role: string;
  department?: string;
  departmentCode?: string;
  designation?: string;
  phoneNumber?: string;
  status: string;
  createdAt?: string;
}

interface LeaveItem {
  _id?: string;
  id?: string;
  memberId: string;
  memberName: string;
  memberEmail: string;
  department: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  supportingDoc?: string;
  status: string;
  reviewedByName?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  createdAt: string;
}

interface AnnouncementItem {
  _id?: string;
  id?: string;
  announcementId: string;
  title: string;
  message: string;
  targetDepartment: string;
  targetDepartmentCode: string;
  senderName: string;
  senderRole: string;
  senderDesignation?: string;
  recipientCount: number;
  createdAt: string;
}

interface AccountItem {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  role: string;
  department?: string;
  departmentCode?: string;
  designation?: string;
  phoneNumber?: string;
  status: string;
  activationStatus: "Active" | "Pending Activation" | "Expired" | "Disabled" | string;
  activationExpires?: string;
  createdAt: string;
}

const PIPELINE_STEPS: Array<{ id: string; label: string; match: (s: string) => boolean }> = [
  { id: "new", label: "New", match: (s) => ["submitted", "pending"].includes(s) },
  { id: "under_review", label: "In review", match: (s) => s === "under_review" },
  { id: "shortlisted", label: "Shortlisted", match: (s) => s === "shortlisted" },
  { id: "interview_scheduled", label: "Interview set", match: (s) => s === "interview_scheduled" },
  { id: "interview_completed", label: "Interviewed", match: (s) => s === "interview_completed" },
  { id: "decided", label: "Decision", match: (s) => ["selected", "rejected", "not_selected"].includes(s) },
];

const HR_SECTION_TITLES: Record<string, { title: string; description?: string }> = {
  accounts: { title: "Account Provisioning", description: "Create portal accounts and manage activation links." },
  recruitment: { title: "Candidate Pipeline", description: "Assign candidates to HR members, schedule interviews and email invitations." },
  campaigns: { title: "Campaigns & Openings", description: "Recruitment drives and open positions." },
  employees: { title: "Staff Directory", description: "Everyone with a portal account." },
  leaves: { title: "Leave Management", description: "Review leave requests routed to HR." },
  export: { title: "Export HR Data", description: "Download applications and leave records." },
  announcements: { title: "Announcements", description: "Official department-wide announcements." },
  letters: { title: "Letters", description: "HR leadership can write a private letter to any member of the organisation." },
  departments: { title: "All Departments", description: "Read-only view of every department: members, tasks and leaves." },
};

function HRDashboardContent() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const activeTab = searchParams.get("tab") || "overview";
  const { notify, confirm } = usePortalUI();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [metrics, setMetrics] = useState<HRMetrics | null>(null);
  const [deptDistribution, setDeptDistribution] = useState<{ name: string; count: number }[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [leaves, setLeaves] = useState<LeaveItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);

  // Accounts state (Phase D.2.2.6)
  const [accounts, setAccounts] = useState<AccountItem[]>([]);
  const [accountSearch, setAccountSearch] = useState("");
  const [accountStatusFilter, setAccountStatusFilter] = useState("all");
  const [accountRoleFilter, setAccountRoleFilter] = useState("all");
  const [showCreateAccountModal, setShowCreateAccountModal] = useState(false);
  const [newAccName, setNewAccName] = useState("");
  const [newAccEmail, setNewAccEmail] = useState("");
  const [newAccRole, setNewAccRole] = useState("member");
  const [newAccDept, setNewAccDept] = useState("");
  const [newAccDesignation, setNewAccDesignation] = useState("member");
  const [newAccPhone, setNewAccPhone] = useState("");
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [generatedActivation, setGeneratedActivation] = useState<{
    token: string;
    url: string;
    expiresAt: string;
    accountName: string;
    accountEmail: string;
    role?: string;
    department?: string;
    designation?: string;
    status?: string;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Filtering states
  const [appStatusFilter, setAppStatusFilter] = useState("all");
  const [appDeptFilter, setAppDeptFilter] = useState("all");
  const [appSearch, setAppSearch] = useState("");
  const [empDeptFilter, setEmpDeptFilter] = useState("all");
  const [empSearch, setEmpSearch] = useState("");
  const [leaveStatusFilter, setLeaveStatusFilter] = useState("all");

  // Modals state
  const [showCreateCampaignModal, setShowCreateCampaignModal] = useState(false);
  const [newCampaignTitle, setNewCampaignTitle] = useState("");
  const [newCampaignDept, setNewCampaignDept] = useState("General");
  const [newCampaignDesc, setNewCampaignDesc] = useState("");
  const [newCampaignReqs, setNewCampaignReqs] = useState("");
  const [newCampaignOpenings, setNewCampaignOpenings] = useState(2);
  const [newCampaignDeadline, setNewCampaignDeadline] = useState("");

  // Application detail & actions modal
  const [selectedApp, setSelectedApp] = useState<ApplicationItem | null>(null);
  const [showInterviewModal, setShowInterviewModal] = useState(false);
  const [interviewDate, setInterviewDate] = useState("");
  const [interviewMode, setInterviewMode] = useState("Online");
  const [interviewLink, setInterviewLink] = useState("");
  const [interviewNotes, setInterviewNotes] = useState("");

  // Assign Interviewer Modal
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignInterviewerId, setAssignInterviewerId] = useState("");
  const [assignInterviewerName, setAssignInterviewerName] = useState("");
  const [assignDate, setAssignDate] = useState("");
  const [assignMode, setAssignMode] = useState("Online");
  const [assignLink, setAssignLink] = useState("");
  const [assignNotes, setAssignNotes] = useState("");

  // Interview Feedback Modal
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackRating, setFeedbackRating] = useState<number>(4);
  const [feedbackRec, setFeedbackRec] = useState<string>("hire");
  const [feedbackNotes, setFeedbackNotes] = useState("");

  // Final Decision Modal
  const [showDecisionModal, setShowDecisionModal] = useState(false);
  const [decisionValue, setDecisionValue] = useState<string>("selected");
  const [decisionNotes, setDecisionNotes] = useState("");

  // Department Announcement State
  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementDept, setAnnouncementDept] = useState("All");
  const [announcementMsg, setAnnouncementMsg] = useState("");
  const [sendingAnnouncement, setSendingAnnouncement] = useState(false);

  // Export State
  const [exportType, setExportType] = useState<"applications" | "leaves">("applications");
  const [exportFormat, setExportFormat] = useState<"xlsx" | "csv">("xlsx");
  const [exportStatus, setExportStatus] = useState("all");
  const [exportDept, setExportDept] = useState("all");
  const [exportSource, setExportSource] = useState("all");
  const [exportStartDate, setExportStartDate] = useState("");
  const [exportEndDate, setExportEndDate] = useState("");
  const [isExporting, setIsExporting] = useState(false);

  // Onboarding modal
  const [showOnboardModal, setShowOnboardModal] = useState(false);
  const [onboardRole, setOnboardRole] = useState("member");
  const [onboardDept, setOnboardDept] = useState("");
  const [onboardDesignation, setOnboardDesignation] = useState("Volunteer / Contributor");
  const [onboardActivationLink, setOnboardActivationLink] = useState<string | null>(null);

  // Leave review modal
  const [selectedLeave, setSelectedLeave] = useState<LeaveItem | null>(null);
  const [leaveAction, setLeaveAction] = useState<"approve" | "reject">("approve");
  const [leaveReviewNotes, setLeaveReviewNotes] = useState("");

  // Recruitment pipeline: assignment + interview scheduling
  const [pipelineStage, setPipelineStage] = useState<string>("all");
  const [mineOnly, setMineOnly] = useState(false);
  const [hrAssignId, setHrAssignId] = useState("");
  const [schedDate, setSchedDate] = useState("");
  const [schedDuration, setSchedDuration] = useState(30);
  const [schedMode, setSchedMode] = useState("Online");
  const [schedLink, setSchedLink] = useState("");
  const [schedNotes, setSchedNotes] = useState("");
  const [hrBusy, setHrBusy] = useState<string | null>(null);

  const toLocalInput = (iso?: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  // Reset the panel forms whenever a different candidate is opened
  const selectedAppKey = selectedApp ? selectedApp._id || selectedApp.id : null;
  useEffect(() => {
    if (!selectedApp) return;
    setHrAssignId(selectedApp.assignedHR?.id || "");
    setSchedDate(toLocalInput(selectedApp.interviewDetails?.scheduledAt));
    setSchedDuration(selectedApp.interviewDetails?.durationMinutes || 30);
    setSchedMode(selectedApp.interviewDetails?.mode || "Online");
    setSchedLink(selectedApp.interviewDetails?.meetingLink || "");
    setSchedNotes(selectedApp.interviewDetails?.notes || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAppKey]);

  // Deep link from notifications: /portal/hr?tab=recruitment&appId=...
  const deepLinkAppId = searchParams.get("appId");
  useEffect(() => {
    if (!deepLinkAppId || applications.length === 0) return;
    const match = applications.find((a) => (a._id || a.id) === deepLinkAppId);
    if (match) setSelectedApp(match);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deepLinkAppId, applications.length]);

  const replaceApplication = (updated: ApplicationItem | undefined) => {
    if (!updated) return;
    const key = updated._id || updated.id;
    setApplications((prev) => prev.map((a) => ((a._id || a.id) === key ? { ...a, ...updated } : a)));
    setSelectedApp((prev) => (prev && (prev._id || prev.id) === key ? { ...prev, ...updated } : prev));
  };

  const handleAssignHR = async (appId: string) => {
    const member = employees.find((e) => (e._id || e.id) === hrAssignId);
    if (!member) return;
    const { confirmed, note } = await confirm({
      title: `Assign this candidate to ${member.name}?`,
      message: "They will be notified and can then schedule the interview and email the invitation.",
      confirmLabel: "Assign",
      withNote: { label: "Instructions for them (optional)", placeholder: "e.g. Focus on writing samples" },
    });
    if (!confirmed) return;
    setHrBusy("assign");
    try {
      const { ok, data, error } = await readApi(
        await fetchWithAuth(`/hr/applications/${appId}/assign-hr`, {
          method: "POST",
          body: JSON.stringify({ hrUserId: hrAssignId, note }),
        })
      );
      if (!ok) return notify(error, "error");
      replaceApplication(data.application);
      notify(data.message || "Candidate assigned.");
    } catch {
      notify("Network error while assigning.", "error");
    } finally {
      setHrBusy(null);
    }
  };

  const canDeleteAccounts = isHRCoordinationIncharge(user);

  const handleDeleteAccount = async (emp: EmployeeItem) => {
    const { confirmed } = await confirm({
      title: `Delete ${emp.name}'s account?`,
      message: "This permanently removes the account and cannot be undone. Their past tasks and audit history remain.",
      confirmLabel: "Delete account",
      tone: "danger",
      requireText: emp.email,
    });
    if (!confirmed) return;
    const id = emp._id || emp.id;
    setHrBusy(`delete-${id}`);
    try {
      const { ok, data, error } = await readApi(
        await fetchWithAuth(`/hr/users/${id}`, {
          method: "DELETE",
          body: JSON.stringify({ confirmEmail: emp.email }),
        })
      );
      if (!ok) return notify(error || "Could not delete the account.", "error");
      setEmployees((prev) => prev.filter((e) => (e._id || e.id) !== id));
      notify(data.message || "Account deleted.");
    } catch {
      notify("Network error while deleting the account.", "error");
    } finally {
      setHrBusy(null);
    }
  };

  const handleResetPassword = async (emp: EmployeeItem) => {
    const { confirmed } = await confirm({
      title: `Reset ${emp.name}'s password?`,
      message: "A one-time reset link (valid 24 hours) is emailed to them and they are signed out everywhere. The link is also copied for you to share.",
      confirmLabel: "Send reset link",
    });
    if (!confirmed) return;
    const id = emp._id || emp.id;
    setHrBusy(`reset-${id}`);
    try {
      const { ok, data, error } = await readApi(
        await fetchWithAuth(`/hr/users/${id}/reset-password`, { method: "POST", body: JSON.stringify({}) })
      );
      if (!ok) return notify(error || "Could not reset the password.", "error");
      if (data.resetUrl) await navigator.clipboard?.writeText(data.resetUrl).catch(() => null);
      notify(`${data.message || "Reset link issued."} Link copied.`);
    } catch {
      notify("Network error while resetting the password.", "error");
    } finally {
      setHrBusy(null);
    }
  };

  const handleSaveInterview = async (appId: string, sendInvite: boolean) => {
    if (!schedDate) return notify("Pick the interview date and time first.", "error");
    if (new Date(schedDate).getTime() < Date.now() - 60_000) return notify("The interview time is in the past.", "error");
    if (schedMode === "Online" && !/^https:\/\/\S+$/i.test(schedLink.trim()))
      return notify("Paste the full Google Meet link (https://meet.google.com/…).", "error");
    if (sendInvite && selectedApp) {
      const { confirmed } = await confirm({
        title: `Email the invitation to ${selectedApp.fullName}?`,
        message: (
          <>
            An invitation with the date, time{schedMode === "Online" ? " and Google Meet link" : ""} will be sent to{" "}
            <strong>{selectedApp.email}</strong>.
          </>
        ),
        confirmLabel: "Send invitation",
      });
      if (!confirmed) return;
    }
    setHrBusy("schedule");
    try {
      const { ok, data, error } = await readApi(
        await fetchWithAuth(`/hr/applications/${appId}/interview`, {
          method: "POST",
          body: JSON.stringify({
            scheduledAt: new Date(schedDate).toISOString(),
            durationMinutes: schedDuration,
            mode: schedMode,
            meetingLink: schedMode === "Online" ? schedLink.trim() : "",
            notes: schedNotes,
            sendInvite,
          }),
        })
      );
      if (!ok) return notify(error, "error");
      replaceApplication(data.application);
      if (sendInvite && !data.emailSent) {
        notify(`Interview saved, but the email was not sent: ${data.emailError || "email is not configured"}.`, "error");
      } else {
        notify(data.message || "Interview saved.");
      }
    } catch {
      notify("Network error while scheduling.", "error");
    } finally {
      setHrBusy(null);
    }
  };

  const handleResendInvite = async (appId: string) => {
    setHrBusy("invite");
    try {
      const { ok, data, error } = await readApi(await fetchWithAuth(`/hr/applications/${appId}/send-invite`, { method: "POST", body: "{}" }));
      if (data?.application) replaceApplication(data.application);
      if (!ok) return notify(error, "error");
      notify(data.message || "Invitation sent.");
    } catch {
      notify("Network error while sending.", "error");
    } finally {
      setHrBusy(null);
    }
  };

  const fetchHRData = useCallback(async () => {
    if (!user) return;
    try {
      setLoading(true);
      setError(null);

      // 1. Fetch Overview & Metrics
      const resOverview = await fetchWithAuth(`/hr/overview`, {
        credentials: "include",
        headers: { "X-Requested-With": "XMLHttpRequest" },
      });
      if (resOverview.ok) {
        const data = await resOverview.json();
        if (data.success) {
          setMetrics(data.metrics);
          setDeptDistribution(data.departmentDistribution || []);
          if (data.campaigns) setCampaigns(data.campaigns);
        }
      }

      // 2. Fetch Applications
      const resApps = await fetchWithAuth(`/hr/applications`, {
        credentials: "include",
        headers: { "X-Requested-With": "XMLHttpRequest" },
      });
      if (resApps.ok) {
        const data = await resApps.json();
        if (data.success) setApplications(data.applications || []);
      }

      // 3. Fetch Employees
      const resEmps = await fetchWithAuth(`/hr/employees`, {
        credentials: "include",
        headers: { "X-Requested-With": "XMLHttpRequest" },
      });
      if (resEmps.ok) {
        const data = await resEmps.json();
        if (data.success) setEmployees(data.employees || []);
      }

      // 4. Fetch Leaves
      const resLeaves = await fetchWithAuth(`/hr/leaves`, {
        credentials: "include",
        headers: { "X-Requested-With": "XMLHttpRequest" },
      });
      if (resLeaves.ok) {
        const data = await resLeaves.json();
        if (data.success) setLeaves(data.leaves || []);
      }

      // 5. Fetch Announcements
      const resAnn = await fetchWithAuth(`/hr/announcements`, {
        credentials: "include",
        headers: { "X-Requested-With": "XMLHttpRequest" },
      });
      if (resAnn.ok) {
        const data = await resAnn.json();
        if (data.success) setAnnouncements(data.announcements || []);
      }

      // 6. Fetch Accounts (Phase D.2.2.6)
      const resAccs = await fetchWithAuth(`/hr/accounts`, {
        credentials: "include",
        headers: { "X-Requested-With": "XMLHttpRequest" },
      });
      if (resAccs.ok) {
        const data = await resAccs.json();
        if (data.success) setAccounts(data.accounts || []);
      }
    } catch {
      notify("Unable to connect to the HR Management service.", "error");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchHRData();
  }, [fetchHRData]);

  // Handle Create Account (Phase D.2.2.6)
  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingAccount(true);
    setError(null);
    try {
      const res = await fetchWithAuth(`/hr/accounts`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({
          name: newAccName,
          email: newAccEmail,
          role: newAccRole,
          department: newAccDept,
          designation: newAccDesignation,
          phoneNumber: newAccPhone,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setShowCreateAccountModal(false);
        const actUrl = data.activationUrl || data.activation?.url;
        setGeneratedActivation({
          token: data.activation?.token || data.activationToken || "",
          url: actUrl,
          expiresAt: data.activation?.expiresAt || data.expiresAt || new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
          accountName: newAccName,
          accountEmail: newAccEmail,
          role: newAccRole,
          department: newAccDept,
          designation: newAccDesignation,
          status: "Pending Activation",
        });
        notify(`Account provisioned successfully for ${newAccName}! Copy the activation link below.`);
        setNewAccName("");
        setNewAccEmail("");
        setNewAccPhone("");
        fetchHRData();
      } else {
        notify(data.error || "Failed to create account.", "error");
      }
    } catch {
      notify("Network error while creating account.", "error");
    } finally {
      setCreatingAccount(false);
    }
  };

  // Handle Regenerate Activation Link (Phase D.2.2.6)
  const handleRegenerateActivation = async (accountId: string, accountName: string, accountEmail: string) => {
    setError(null);
    try {
      const res = await fetchWithAuth(`/hr/accounts/${accountId}/regenerate-activation`, {
        method: "POST",
        credentials: "include",
        headers: { "X-Requested-With": "XMLHttpRequest" },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const actUrl = data.activationUrl || data.activation?.url;
        const emp = employees.find((e) => e.id === accountId || e._id === accountId);
        setGeneratedActivation({
          token: data.activation?.token || data.activationToken || "",
          url: actUrl,
          expiresAt: data.activation?.expiresAt || data.expiresAt || new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
          accountName,
          accountEmail,
          role: emp?.role || "member",
          department: emp?.department || "General",
          designation: emp?.designation || "Staff",
          status: "Pending Activation",
        });
        notify(`New activation link generated for ${accountName} (valid for 7 days).`);
        fetchHRData();
      } else {
        notify(data.error || "Failed to regenerate activation link.", "error");
      }
    } catch {
      notify("Network error while regenerating activation link.", "error");
    }
  };

  const copyActivationLink = (url: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 3000);
    }
  };

  // Handle Create Campaign
  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCampaignTitle || !newCampaignDesc) return;
    try {
      const res = await fetchWithAuth(`/hr/campaigns`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({
          title: newCampaignTitle,
          department: newCampaignDept,
          description: newCampaignDesc,
          requirements: newCampaignReqs.split(",").map((r) => r.trim()).filter(Boolean),
          openingsCount: newCampaignOpenings,
          deadline: newCampaignDeadline || undefined,
        }),
      });
      if (res.ok) {
        notify("Recruitment campaign created successfully.");
        setShowCreateCampaignModal(false);
        setNewCampaignTitle("");
        setNewCampaignDesc("");
        setNewCampaignReqs("");
        fetchHRData();
      } else {
        const data = await res.json();
        notify(data.error || "Failed to create campaign.", "error");
      }
    } catch {
      notify("Error creating campaign.", "error");
    }
  };

  // Handle Application Status Update
  const handleUpdateAppStatus = async (appId: string, status: string, notes?: string) => {
    try {
      const res = await fetchWithAuth(`/hr/applications/${appId}/status`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({ status, notes: notes || `Moved to ${status}` }),
      });
      if (res.ok) {
        notify(`Application status changed to ${status}.`);
        if (selectedApp && (selectedApp._id === appId || selectedApp.id === appId)) {
          setSelectedApp((prev) => (prev ? { ...prev, status } : null));
        }
        fetchHRData();
      } else {
        const data = await res.json();
        notify(data.error || "Failed to update status.", "error");
      }
    } catch {
      notify("Error updating status.", "error");
    }
  };

  // Handle Schedule Interview
  const handleScheduleInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp || !interviewDate) return;
    const appId = selectedApp._id || selectedApp.id;
    try {
      const res = await fetchWithAuth(`/hr/applications/${appId}/interview`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({
          scheduledAt: interviewDate,
          mode: interviewMode,
          meetingLink: interviewLink,
          notes: interviewNotes,
          interviewers: [user?.name || "HR Panel"],
        }),
      });
      if (res.ok) {
        notify("Interview scheduled successfully.");
        setShowInterviewModal(false);
        fetchHRData();
      } else {
        const data = await res.json();
        notify(data.error || "Failed to schedule interview.", "error");
      }
    } catch {
      notify("Error scheduling interview.", "error");
    }
  };

  // Handle Onboard Candidate
  const handleOnboardCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp) return;
    const appId = selectedApp._id || selectedApp.id;
    try {
      const res = await fetchWithAuth(`/hr/applications/${appId}/onboard`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({
          role: onboardRole,
          department: onboardDept,
          designation: onboardDesignation,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        notify(`Candidate ${selectedApp.fullName} successfully onboarded!`);
        setOnboardActivationLink(data.activationUrl || `/portal/activate?token=${data.activationToken}`);
        fetchHRData();
      } else {
        notify(data.error || "Failed to onboard candidate.", "error");
      }
    } catch {
      notify("Error onboarding candidate.", "error");
    }
  };

  // Handle Review Leave
  const handleReviewLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLeave) return;
    const leaveId = selectedLeave._id || selectedLeave.id;
    try {
      const res = await fetchWithAuth(`/hr/leaves/${leaveId}/review`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({
          action: leaveAction,
          notes: leaveReviewNotes,
        }),
      });
      if (res.ok) {
        notify(`Leave request has been ${leaveAction === "approve" ? "approved" : "rejected"}.`);
        setSelectedLeave(null);
        setLeaveReviewNotes("");
        fetchHRData();
      } else {
        const data = await res.json();
        notify(data.error || "Failed to process leave review.", "error");
      }
    } catch {
      notify("Error processing leave review.", "error");
    }
  };

  // Handle Assign Interviewer
  const handleAssignInterviewer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp || !assignInterviewerId) return;
    const appId = selectedApp._id || selectedApp.id;
    try {
      const res = await fetchWithAuth(`/hr/applications/${appId}/assign-interviewer`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({
          interviewerId: assignInterviewerId,
          interviewerName: assignInterviewerName,
          scheduledAt: assignDate || undefined,
          mode: assignMode,
          meetingLink: assignLink,
          notes: assignNotes,
        }),
      });
      if (res.ok) {
        notify(`Interviewer assigned for ${selectedApp.fullName}.`);
        setShowAssignModal(false);
        fetchHRData();
      } else {
        const data = await res.json();
        notify(data.error || "Failed to assign interviewer.", "error");
      }
    } catch {
      notify("Error assigning interviewer.", "error");
    }
  };

  // Handle Interview Feedback
  const handleInterviewFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp) return;
    const appId = selectedApp._id || selectedApp.id;
    try {
      const res = await fetchWithAuth(`/hr/applications/${appId}/interview-feedback`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({
          rating: feedbackRating,
          recommendation: feedbackRec,
          feedbackNotes,
        }),
      });
      if (res.ok) {
        notify("Interview feedback and recommendation recorded.");
        setShowFeedbackModal(false);
        fetchHRData();
      } else {
        const data = await res.json();
        notify(data.error || "Failed to submit interview feedback.", "error");
      }
    } catch {
      notify("Error submitting interview feedback.", "error");
    }
  };

  // Handle Record Final Decision
  const handleRecordDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp) return;
    const appId = selectedApp._id || selectedApp.id;
    try {
      const res = await fetchWithAuth(`/hr/applications/${appId}/decision`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({
          decision: decisionValue,
          notes: decisionNotes,
        }),
      });
      if (res.ok) {
        notify(`Candidate final decision recorded as '${decisionValue}'.`);
        setShowDecisionModal(false);
        fetchHRData();
      } else {
        const data = await res.json();
        notify(data.error || "Failed to record decision.", "error");
      }
    } catch {
      notify("Error recording decision.", "error");
    }
  };

  // Handle Dispatch Department Announcement
  const handleDispatchAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementTitle || !announcementMsg) return;
    try {
      setSendingAnnouncement(true);
      const res = await fetchWithAuth(`/hr/announcements`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({
          title: announcementTitle,
          message: announcementMsg,
          targetDepartment: announcementDept,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        notify(`Announcement dispatched to ${announcementDept} successfully.`);
        setAnnouncementTitle("");
        setAnnouncementMsg("");
        fetchHRData();
      } else {
        notify(data.error || "Failed to dispatch announcement.", "error");
      }
    } catch {
      notify("Error dispatching announcement.", "error");
    } finally {
      setSendingAnnouncement(false);
    }
  };

  // Handle Data Export
  const handleExport = async (type: "applications" | "leaves") => {
    try {
      setIsExporting(true);
      const params = new URLSearchParams();
      params.append("format", exportFormat);
      if (type === "applications") {
        if (exportStatus !== "all") params.append("status", exportStatus);
        if (exportDept !== "all") params.append("department", exportDept);
        if (exportSource !== "all") params.append("source", exportSource);
        if (exportStartDate) params.append("startDate", exportStartDate);
        if (exportEndDate) params.append("endDate", exportEndDate);
      } else {
        if (exportStatus !== "all") params.append("status", exportStatus);
        if (exportDept !== "all") params.append("department", exportDept);
        if (exportStartDate) params.append("startDate", exportStartDate);
        if (exportEndDate) params.append("endDate", exportEndDate);
      }

      const url = `${API_BASE}/hr/export/${type}?${params.toString()}`;
      const res = await fetch(url, {
        credentials: "include",
        headers: { "X-Requested-With": "XMLHttpRequest" },
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        notify(data.error || "Export failed.", "error");
        setIsExporting(false);
        return;
      }

      const blob = await res.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `hr_${type}_export_${Date.now()}.${exportFormat}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(downloadUrl);
      notify(`Successfully exported ${type} in ${exportFormat.toUpperCase()} format.`);
    } catch {
      notify("Error downloading export file.", "error");
    } finally {
      setIsExporting(false);
    }
  };

  // Filtered applications
  const stageCounts: Record<string, number> = { all: applications.length };
  PIPELINE_STEPS.forEach((st) => {
    stageCounts[st.id] = applications.filter((a) => st.match(a.status)).length;
  });
  const myAssignedCount = applications.filter((a) => user && a.assignedHR?.id === user.id).length;
  const filteredApplications = applications.filter((app) => {
    if (pipelineStage !== "all") {
      const st = PIPELINE_STEPS.find((x) => x.id === pipelineStage);
      if (st && !st.match(app.status)) return false;
    }
    if (mineOnly && !(user && app.assignedHR?.id === user.id)) return false;
    if (appDeptFilter !== "all") {
      const d = appDeptFilter.toLowerCase();
      const matchDept = app.department?.toLowerCase() === d;
      const matchArea = app.areaOfInterest?.toLowerCase().includes(d);
      if (!matchDept && !matchArea) return false;
    }
    if (appSearch) {
      const s = appSearch.toLowerCase();
      const matchName = app.fullName.toLowerCase().includes(s);
      const matchEmail = app.email.toLowerCase().includes(s);
      const matchPhone = app.phoneNumber.includes(s);
      if (!matchName && !matchEmail && !matchPhone) return false;
    }
    return true;
  });

  // Filtered employees
  const filteredEmployees = employees.filter((emp) => {
    if (empDeptFilter !== "all" && emp.department !== empDeptFilter) return false;
    if (empSearch) {
      const s = empSearch.toLowerCase();
      const matchName = emp.name.toLowerCase().includes(s);
      const matchEmail = emp.email.toLowerCase().includes(s);
      if (!matchName && !matchEmail) return false;
    }
    return true;
  });

  // Filtered leaves
  const filteredLeaves = leaves.filter((leave) => {
    if (leaveStatusFilter !== "all" && leave.status !== leaveStatusFilter) return false;
    return true;
  });

  // Filtered accounts (Phase D.2.2.6)
  const filteredAccounts = accounts.filter((acc) => {
    if (accountStatusFilter !== "all" && acc.activationStatus !== accountStatusFilter) return false;
    if (accountRoleFilter !== "all" && acc.role !== accountRoleFilter) return false;
    if (accountSearch) {
      const q = accountSearch.toLowerCase();
      const matchName = acc.name.toLowerCase().includes(q);
      const matchEmail = acc.email.toLowerCase().includes(q);
      if (!matchName && !matchEmail) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {activeTab === "overview" ? (
        <>
      {/* Executive Command Header */}
      <div className="portal-hero text-white rounded-2xl p-5 sm:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border border-[#233550]">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-urdu text-lg sm:text-xl text-[#D7A84B] font-bold">
              شعبہ افرادی قوت
            </span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#800F35] text-white font-medium border border-[#9F1239]">
              Human Resources Portal
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            Human Resources & Recruitment
          </h1>
          <p className="text-xs text-slate-300 max-w-xl">
            Administer personnel rosters, account provisioning, candidate screening pipelines, official announcements, data exports, and final leave approvals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-stretch sm:self-auto shrink-0">
          <button
            onClick={() => fetchHRData()}
            disabled={loading}
            className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-lg border border-white/20 transition active:scale-95 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          {canCreateAccounts(user) && (
            <button
              onClick={() => setShowCreateAccountModal(true)}
              className="px-4 py-2 bg-[#D7A84B] hover:bg-[#C2943A] text-[#17243A] text-xs font-bold rounded-lg shadow-sm transition active:scale-95 flex items-center gap-1.5"
            >
              <KeyRound className="w-3.5 h-3.5" />
              Provision Account
            </button>
          )}
          <button
            onClick={() => setShowCreateCampaignModal(true)}
            className="px-4 py-2 bg-[#800F35] hover:bg-[#600B27] text-white text-xs font-semibold rounded-lg shadow-sm transition active:scale-95 flex items-center gap-1.5 border border-[#9F1239]"
          >
            <Plus className="w-3.5 h-3.5" />
            New Campaign
          </button>
        </div>
      </div>

        </>
      ) : (
        <SectionHeader
          title={HR_SECTION_TITLES[activeTab]?.title || "Human Resources"}
          description={HR_SECTION_TITLES[activeTab]?.description}
          actions={
            <button
              onClick={() => fetchHRData()}
              disabled={loading}
              className="px-3 py-2 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium rounded-lg border border-zinc-200 flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          }
        />
      )}

      {/* Alerts */}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between text-rose-800 text-sm animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600" />
            <span className="font-medium">{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-xs underline text-rose-700">Dismiss</button>
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Staff & Members</span>
                <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-[#17243A]">{metrics?.totalEmployees || 0}</span>
                <span className="text-xs text-emerald-600 font-semibold">{metrics?.activeEmployees || 0} Active</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Across all operational wings</p>
            </div>

            <div className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Active Campaigns</span>
                <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
                  <Briefcase className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-[#17243A]">{metrics?.activeCampaigns || 0}</span>
                <span className="text-xs text-blue-600 font-semibold">Drives Active</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">{campaigns.reduce((sum, c) => sum + (c.openingsCount || 0), 0)} open positions</p>
            </div>

            <div className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Applicant Pipeline</span>
                <div className="w-9 h-9 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
                  <UserPlus className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-[#17243A]">{metrics?.totalApplications || 0}</span>
                <span className="text-xs text-purple-600 font-semibold">{metrics?.pendingApplications || 0} Pending</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Volunteer & portal applications</p>
            </div>

            <div className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Leave Requests</span>
                <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
                  <Calendar className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-[#17243A]">{metrics?.pendingLeaves || 0}</span>
                <span className="text-xs text-amber-600 font-semibold">Pending Review</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Approved: {metrics?.approvedLeaves || 0}</p>
            </div>
          </div>

          {/* Department Headcount Breakdown */}
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs">
            <h2 className="text-base font-bold font-heading text-brand-pitch mb-4 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-brand-emerald" />
              Department Workforce Distribution
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
              {deptDistribution.length === 0 ? (
                <div className="col-span-full py-8 text-center bg-slate-50 rounded-xl border border-dashed border-gray-200">
                  <p className="text-xs text-gray-500">No departments configured yet.</p>
                </div>
              ) : (
                deptDistribution.map((dept) => (
                  <div key={dept.name} className="p-4 rounded-xl bg-slate-50 border border-gray-100 text-center">
                    <span className="text-2xs font-semibold text-gray-500 uppercase block tracking-wider truncate">{dept.name}</span>
                    <span className="text-2xl font-extrabold text-brand-dark block mt-1">{dept.count}</span>
                    <span className="text-2xs text-gray-400">members</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Dual Feed: Recent Applications & Recent Leaves */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Applications */}
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold font-heading text-brand-pitch flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-purple-600" />
                  Recent Candidate Applications
                </h3>
                <a href="/portal/hr?tab=recruitment" className="text-xs font-semibold text-brand-emerald hover:underline">
                  View All ({applications.length})
                </a>
              </div>
              <div className="divide-y divide-gray-100">
                {applications.slice(0, 5).map((app) => (
                  <div key={app._id || app.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-gray-900">{app.fullName}</p>
                      <p className="text-2xs sm:text-xs text-gray-500">{app.email} • {app.areaOfInterest || app.department || "General"}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-2xs font-semibold capitalize bg-purple-50 text-purple-700 border border-purple-200">
                      {app.status.replace(/_/g, " ")}
                    </span>
                  </div>
                ))}
                {applications.length === 0 && (
                  <p className="text-xs text-gray-400 py-4 text-center">No applications logged yet.</p>
                )}
              </div>
            </div>

            {/* Recent Leaves */}
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold font-heading text-brand-pitch flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-amber-600" />
                  Recent Leave Requests
                </h3>
                <a href="/portal/hr?tab=leaves" className="text-xs font-semibold text-brand-emerald hover:underline">
                  View All ({leaves.length})
                </a>
              </div>
              <div className="divide-y divide-gray-100">
                {leaves.slice(0, 5).map((leave) => (
                  <div key={leave._id || leave.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-gray-900">{leave.memberName}</p>
                      <p className="text-2xs sm:text-xs text-gray-500">{leave.department} • {leave.leaveType} Leave</p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-2xs font-semibold capitalize ${
                        leave.status === "approved"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : leave.status === "rejected"
                          ? "bg-rose-50 text-rose-700 border border-rose-200"
                          : "bg-amber-50 text-amber-700 border border-amber-200"
                      }`}
                    >
                      {leave.status}
                    </span>
                  </div>
                ))}
                {leaves.length === 0 && (
                  <p className="text-xs text-gray-400 py-4 text-center">No leave requests logged yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: ACCOUNT PROVISIONING & ACTIVATION MANAGEMENT (Phase D.2.2.6) */}
      {activeTab === "accounts" && (
        <div className="space-y-6">
          {/* Top Header Card */}
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-lg font-bold font-heading text-brand-pitch">Account Provisioning & Activation Links</h2>
                <p className="text-xs text-gray-500">Create portal member accounts and issue single-use cryptographic 7-day activation links.</p>
              </div>
              {canCreateAccounts(user) ? (
                <button
                  onClick={() => setShowCreateAccountModal(true)}
                  className="px-4 py-2 bg-[#800F35] hover:bg-[#600B27] text-white text-xs font-semibold rounded-xl shadow-xs transition flex items-center gap-2 self-start sm:self-auto"
                >
                  <KeyRound className="w-4 h-4" />
                  Provision New Account
                </button>
              ) : (
                <div className="text-xs text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">
                  Read-only: Account provisioning requires HR Leadership authorization.
                </div>
              )}
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <div className="p-4 rounded-xl bg-gray-50/80 border border-gray-100">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider block">Total Managed Accounts</span>
                <span className="text-2xl font-bold text-gray-900 mt-1 block">{accounts.length}</span>
              </div>
              <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-100">
                <span className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider block">Active & Verified</span>
                <span className="text-2xl font-bold text-emerald-800 mt-1 block">
                  {accounts.filter((a) => a.activationStatus === "Active").length}
                </span>
              </div>
              <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-100">
                <span className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider block">Pending Activation</span>
                <span className="text-2xl font-bold text-amber-800 mt-1 block">
                  {accounts.filter((a) => a.activationStatus === "Pending Activation").length}
                </span>
              </div>
              <div className="p-4 rounded-xl bg-rose-50/60 border border-rose-100">
                <span className="text-[11px] font-semibold text-rose-700 uppercase tracking-wider block">Expired Activation Links</span>
                <span className="text-2xl font-bold text-rose-800 mt-1 block">
                  {accounts.filter((a) => a.activationStatus === "Expired").length}
                </span>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-4 border-t border-gray-100">
              <div className="relative flex-1 w-full">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search accounts by name or email..."
                  value={accountSearch}
                  onChange={(e) => setAccountSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-emerald"
                />
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <select
                  value={accountStatusFilter}
                  onChange={(e) => setAccountStatusFilter(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="Active">Active</option>
                  <option value="Pending Activation">Pending Activation</option>
                  <option value="Expired">Expired</option>
                  <option value="Disabled">Disabled</option>
                </select>
                <select
                  value={accountRoleFilter}
                  onChange={(e) => setAccountRoleFilter(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none"
                >
                  <option value="all">All Technical Roles</option>
                  <option value="member">Member</option>
                  <option value="dept_literature">Dept Literature</option>
                  <option value="dept_media">Dept Media</option>
                  <option value="dept_marketing">Dept Marketing</option>
                  <option value="dept_outreach">Dept Outreach</option>
                  <option value="dept_content">Dept Content</option>
                  <option value="hr">HR</option>
                  <option value="finance">Finance</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </div>
            </div>
          </div>

          {/* Accounts Table */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-gray-50/70 border-b border-gray-100 text-gray-500 font-semibold">
                    <th className="py-3 px-4">Account Member</th>
                    <th className="py-3 px-4">Technical Role</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Designation</th>
                    <th className="py-3 px-4">Activation Status</th>
                    <th className="py-3 px-4">Registered Date</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredAccounts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-gray-400">
                        No accounts match the selected filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredAccounts.map((acc) => {
                      const accId = (acc.id || acc._id) as string;
                      const status = acc.activationStatus;
                      const canRegenerate = ["Pending Activation", "Expired"].includes(status);

                      let badgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200";
                      if (status === "Pending Activation") {
                        badgeClass = "bg-amber-50 text-amber-700 border-amber-200";
                      } else if (status === "Expired") {
                        badgeClass = "bg-rose-50 text-rose-700 border-rose-200";
                      } else if (status === "Disabled") {
                        badgeClass = "bg-slate-50 text-slate-700 border-slate-200";
                      }

                      return (
                        <tr key={accId} className="hover:bg-gray-50/60 transition-colors">
                          <td className="py-3 px-4">
                            <span className="font-semibold text-gray-900 block">{acc.name}</span>
                            <span className="text-gray-500 text-2xs block">{acc.email}</span>
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded-full text-2xs font-semibold bg-gray-100 text-gray-700 capitalize">
                              {acc.role.replace(/_/g, " ")}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-gray-700">{acc.department || "—"}</td>
                          <td className="py-3 px-4 text-gray-600 font-medium">
                            {acc.designation ? acc.designation.replace(/_/g, " ") : "Member"}
                          </td>
                          <td className="py-3 px-4">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-2xs font-bold border ${badgeClass}`}>
                              {status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-gray-500">
                            {acc.createdAt ? new Date(acc.createdAt).toLocaleDateString() : "—"}
                          </td>
                          <td className="py-3 px-4 text-right">
                            {canRegenerate ? (
                              canCreateAccounts(user) ? (
                                <button
                                  onClick={() => handleRegenerateActivation(accId, acc.name, acc.email)}
                                  className="px-2.5 py-1 rounded-lg text-2xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 flex items-center gap-1 transition-colors ml-auto"
                                  title="Regenerate single-use 7-day activation link"
                                >
                                  <Link2 className="w-3 h-3" />
                                  Regenerate Link
                                </button>
                              ) : (
                                <span className="text-2xs text-gray-400">View Only</span>
                              )
                            ) : (
                              <span className="text-2xs text-emerald-600 font-medium flex items-center gap-1 justify-end">
                                <CheckCircle2 className="w-3 h-3" /> Activated
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CAMPAIGNS */}
      {activeTab === "campaigns" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-lg font-bold font-heading text-brand-pitch">Recruitment Campaigns & Openings</h2>
                <p className="text-xs text-gray-500">Manage organizational talent acquisition drives and volunteer calls.</p>
              </div>
              <button
                onClick={() => setShowCreateCampaignModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-emerald text-white font-semibold text-xs hover:bg-brand-dark transition-colors"
              >
                <Plus className="w-4 h-4" />
                Create Drive
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {campaigns.map((camp) => (
                <div key={camp._id || camp.id} className="p-5 rounded-2xl border border-gray-100 bg-slate-50 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-2xs font-bold uppercase tracking-wider bg-brand-mint text-brand-dark">
                        {camp.department}
                      </span>
                      <span
                        className={`text-2xs font-semibold px-2 py-0.5 rounded-full capitalize ${
                          camp.status === "active" ? "bg-emerald-100 text-emerald-800" : "bg-gray-200 text-gray-600"
                        }`}
                      >
                        {camp.status}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-brand-pitch mt-3">{camp.title}</h3>
                    <p className="text-xs text-gray-600 mt-2 line-clamp-3">{camp.description}</p>
                    {camp.requirements && camp.requirements.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {camp.requirements.map((req, idx) => (
                          <span key={idx} className="px-2 py-0.5 bg-white text-gray-600 rounded-md text-2xs border border-gray-200">
                            {req}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="mt-5 pt-3 border-t border-gray-200 flex items-center justify-between text-xs text-gray-500">
                    <span>Openings: <strong>{camp.openingsCount}</strong></span>
                    {camp.deadline && <span>Deadline: {new Date(camp.deadline).toLocaleDateString()}</span>}
                  </div>
                </div>
              ))}
              {campaigns.length === 0 && (
                <div className="col-span-full py-12 text-center text-gray-400">
                  <Briefcase className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p>No recruitment campaigns created yet.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: RECRUITMENT PIPELINE */}
      {activeTab === "recruitment" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-lg font-bold font-heading text-brand-pitch">Candidate Applications Pool</h2>
                <p className="text-xs text-gray-500">Applications received through the public volunteer form and portal recruitment campaigns.</p>
              </div>

              {/* Filters */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search candidate..."
                    value={appSearch}
                    onChange={(e) => setAppSearch(e.target.value)}
                    className="pl-9 pr-3 py-1.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-emerald"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setMineOnly((v) => !v)}
                  className={`px-3 py-1.5 text-xs rounded-xl border font-medium ${mineOnly ? "bg-zinc-900 text-white border-zinc-900" : "bg-white text-zinc-700 border-gray-200"}`}
                >
                  Assigned to me ({myAssignedCount})
                </button>

                <select
                  value={appDeptFilter}
                  onChange={(e) => setAppDeptFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs rounded-xl border border-gray-200 bg-white text-gray-700"
                >
                  <option value="all">All Areas</option>
                  {deptDistribution.map((d) => (
                    <option key={d.name} value={d.name}>{d.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 mb-4">
              {[{ id: "all", label: "All" }, ...PIPELINE_STEPS].map((st) => (
                <button
                  key={st.id}
                  onClick={() => setPipelineStage(st.id)}
                  className={`px-3 py-1 rounded-full text-xs font-medium border transition ${
                    pipelineStage === st.id ? "bg-[#800F35] text-white border-[#800F35]" : "bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50"
                  }`}
                >
                  {st.label} <span className="opacity-70">{stageCounts[st.id] ?? 0}</span>
                </button>
              ))}
            </div>

            {/* Applications Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-100 bg-slate-50 text-gray-600 uppercase tracking-wider font-semibold">
                    <th className="py-3 px-4">Applicant</th>
                    <th className="py-3 px-4">Area / Dept</th>
                    <th className="py-3 px-4">Contact</th>
                    <th className="py-3 px-4">Handled by</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Submitted</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredApplications.map((app) => (
                    <tr key={app._id || app.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-bold text-gray-900">
                        {app.fullName}
                        {app.city && <span className="block text-2xs font-normal text-gray-500">{app.city}</span>}
                      </td>
                      <td className="py-3 px-4 text-gray-700 font-medium">
                        {app.areaOfInterest || app.department || "General"}
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        <span className="block">{app.email}</span>
                        <span className="block text-2xs text-gray-400">{app.phoneNumber}</span>
                      </td>
                      <td className="py-3 px-4 text-gray-700">
                        {app.assignedHR?.name || <span className="text-gray-400">Unassigned</span>}
                        {app.interviewDetails?.scheduledAt && app.status === "interview_scheduled" && (
                          <span className="block text-2xs text-sky-700">
                            {new Date(app.interviewDetails.scheduledAt).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-2xs font-semibold capitalize ${
                            app.status === "shortlisted"
                              ? "bg-purple-100 text-purple-800"
                              : app.status === "interview_scheduled"
                              ? "bg-blue-100 text-blue-800"
                              : app.status === "selected"
                              ? "bg-emerald-100 text-emerald-800"
                              : app.status === "rejected"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {app.status.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-500 whitespace-nowrap">
                        {new Date(app.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => setSelectedApp(app)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-gray-200 text-gray-700 hover:bg-white hover:text-brand-dark transition-colors font-medium text-2xs shadow-2xs"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Open
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredApplications.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-gray-400">
                        No applications matching the filter criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: EMPLOYEE DIRECTORY */}
      {activeTab === "employees" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-lg font-bold font-heading text-brand-pitch">Staff & Volunteer Directory</h2>
                <p className="text-xs text-gray-500">Official roster of active contributors, heads, and members.</p>
              </div>

              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search staff..."
                    value={empSearch}
                    onChange={(e) => setEmpSearch(e.target.value)}
                    className="pl-9 pr-3 py-1.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-emerald"
                  />
                </div>

                <select
                  value={empDeptFilter}
                  onChange={(e) => setEmpDeptFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs rounded-xl border border-gray-200 bg-white text-gray-700"
                >
                  <option value="all">All Departments</option>
                  {deptDistribution.map((d) => (
                    <option key={d.name} value={d.name}>{d.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-100 bg-slate-50 text-gray-600 uppercase tracking-wider font-semibold">
                    <th className="py-3 px-4">Name</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Designation</th>
                    <th className="py-3 px-4">Contact</th>
                    <th className="py-3 px-4">Status</th>
                    {canDeleteAccounts && <th className="py-3 px-4 text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredEmployees.map((emp) => (
                    <tr key={emp._id || emp.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-bold text-gray-900">{emp.name}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full text-2xs font-semibold capitalize bg-slate-100 text-slate-700">
                          {emp.role.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-medium text-gray-700">{emp.department || "Organization-wide"}</td>
                      <td className="py-3 px-4 text-gray-600">{emp.designation || "Contributor"}</td>
                      <td className="py-3 px-4 text-gray-500">{emp.email}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-2xs font-semibold capitalize ${
                            emp.status === "active"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {emp.status}
                        </span>
                      </td>
                      {canDeleteAccounts && (
                        <td className="py-3 px-4 text-right">
                          {emp.role !== "super_admin" && (emp._id || emp.id) !== user?.id && (
                            <span className="inline-flex gap-1.5">
                            <button
                              onClick={() => handleResetPassword(emp)}
                              disabled={hrBusy === `reset-${emp._id || emp.id}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-2xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 disabled:opacity-50"
                            >
                              <KeyRound className="w-3 h-3" /> Reset password
                            </button>
                            <button
                              onClick={() => handleDeleteAccount(emp)}
                              disabled={hrBusy === `delete-${emp._id || emp.id}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-2xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 disabled:opacity-50"
                            >
                              <Trash2 className="w-3 h-3" /> Delete
                            </button>
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: LEAVE MANAGEMENT */}
      {activeTab === "leaves" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-lg font-bold font-heading text-brand-pitch">Organization Leave Requests</h2>
                <p className="text-xs text-gray-500">Centralized oversight of all staff and volunteer leave applications.</p>
              </div>

              <select
                value={leaveStatusFilter}
                onChange={(e) => setLeaveStatusFilter(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-xl border border-gray-200 bg-white text-gray-700"
              >
                <option value="all">All Leave Statuses</option>
                <option value="pending">Pending Review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-100 bg-slate-50 text-gray-600 uppercase tracking-wider font-semibold">
                    <th className="py-3 px-4">Member</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Dates</th>
                    <th className="py-3 px-4">Reason</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredLeaves.map((leave) => (
                    <tr key={leave._id || leave.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-bold text-gray-900">{leave.memberName}</td>
                      <td className="py-3 px-4 text-gray-700 font-medium">{leave.department}</td>
                      <td className="py-3 px-4 text-gray-700">{leave.leaveType}</td>
                      <td className="py-3 px-4 text-gray-600 whitespace-nowrap">
                        {new Date(leave.startDate).toLocaleDateString()} - {new Date(leave.endDate).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-gray-600 max-w-xs truncate" title={leave.reason}>
                        {leave.reason}
                        {leave.supportingDoc && (
                          <a
                            href={leave.supportingDoc}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-2xs text-brand-emerald hover:underline ml-1.5"
                          >
                            <ExternalLink className="w-3 h-3" />
                            Doc
                          </a>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-2xs font-semibold capitalize ${
                            leave.status === "approved"
                              ? "bg-emerald-100 text-emerald-800"
                              : leave.status === "rejected"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {leave.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {leave.status === "pending" && (
                          <button
                            onClick={() => {
                              setSelectedLeave(leave);
                              setLeaveAction("approve");
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-brand-emerald text-white text-2xs font-semibold hover:bg-brand-dark transition-colors"
                          >
                            Review
                          </button>
                        )}
                        {leave.status !== "pending" && (
                          <span className="text-2xs text-gray-400">
                            Reviewed by {leave.reviewedByName || "Admin"}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredLeaves.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-gray-400">
                        No leave records matching the filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: DATA EXPORT */}
      {activeTab === "export" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-lg font-bold font-heading text-brand-pitch flex items-center gap-2">
                  <Download className="w-5 h-5 text-brand-emerald" />
                  HR Data Export Center
                </h2>
                <p className="text-xs text-gray-500">
                  Export structured recruitment and leave datasets in Excel (.xlsx) or RFC 4180 CSV with UTF-8 BOM.
                </p>
              </div>
              <span className="text-2xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                Phase D.2.2.4 Export Engine
              </span>
            </div>

            {!canExportHRData(user) ? (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                <strong>Access Restricted:</strong> HR Team Members hold view-only permissions. Generating data exports requires authorization from HR Head, HR Director, HR Coordination In-charge, or Super Admin.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Export Config Form */}
                <div className="lg:col-span-2 space-y-4 p-5 bg-slate-50 rounded-2xl border border-gray-200/70">
                  <h3 className="text-sm font-bold text-gray-900">Export Parameters</h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Dataset Type</label>
                      <select
                        value={exportType}
                        onChange={(e) => setExportType(e.target.value as "applications" | "leaves")}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 bg-white"
                      >
                        <option value="applications">Candidate Applications ({applications.length} records)</option>
                        <option value="leaves">Leave Requests ({leaves.length} records)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">File Format</label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setExportFormat("xlsx")}
                          className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all flex items-center justify-center gap-1.5 ${
                            exportFormat === "xlsx"
                              ? "bg-brand-emerald text-white border-brand-emerald shadow-xs"
                              : "bg-white text-gray-700 border-gray-200 hover:bg-gray-100"
                          }`}
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                          Excel (.xlsx)
                        </button>
                        <button
                          type="button"
                          onClick={() => setExportFormat("csv")}
                          className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all flex items-center justify-center gap-1.5 ${
                            exportFormat === "csv"
                              ? "bg-brand-emerald text-white border-brand-emerald shadow-xs"
                              : "bg-white text-gray-700 border-gray-200 hover:bg-gray-100"
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5" />
                          CSV (.csv)
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Filter by Department</label>
                      <select
                        value={exportDept}
                        onChange={(e) => setExportDept(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 bg-white"
                      >
                        <option value="all">All Departments</option>
                        <option value="Literature">Literature</option>
                        <option value="Media">Media</option>
                        <option value="Marketing">Marketing</option>
                        <option value="Outreach">Outreach</option>
                        <option value="Content Creation">Content Creation</option>
                        <option value="HR">HR</option>
                        <option value="Finance">Finance</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Filter by Status</label>
                      <select
                        value={exportStatus}
                        onChange={(e) => setExportStatus(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 bg-white"
                      >
                        <option value="all">All Statuses</option>
                        {exportType === "applications" ? (
                          <>
                            <option value="submitted">Submitted</option>
                            <option value="under_review">Under Review</option>
                            <option value="shortlisted">Shortlisted</option>
                            <option value="interview_scheduled">Interview Scheduled</option>
                            <option value="interview_completed">Interview Completed</option>
                            <option value="selected">Selected</option>
                            <option value="not_selected">Not Selected</option>
                            <option value="rejected">Rejected</option>
                          </>
                        ) : (
                          <>
                            <option value="pending">Pending</option>
                            <option value="approved">Approved</option>
                            <option value="rejected">Rejected</option>
                          </>
                        )}
                      </select>
                    </div>

                    {exportType === "applications" && (
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Filter by Source</label>
                        <select
                          value={exportSource}
                          onChange={(e) => setExportSource(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 bg-white"
                        >
                          <option value="all">All Sources</option>
                          <option value="website_volunteer_form">Official Website Volunteer Form</option>
                          <option value="official_website">Official Website</option>
                          <option value="portal">Internal Portal</option>
                          <option value="referral">Referral</option>
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Start Date</label>
                      <input
                        type="date"
                        value={exportStartDate}
                        onChange={(e) => setExportStartDate(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">End Date</label>
                      <input
                        type="date"
                        value={exportEndDate}
                        onChange={(e) => setExportEndDate(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 bg-white"
                      />
                    </div>
                  </div>

                  <div className="pt-3 flex justify-end">
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => handleExport(exportType)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-emerald text-white font-semibold text-xs hover:bg-brand-dark transition-colors shadow-xs disabled:opacity-50"
                    >
                      <Download className={`w-4 h-4 ${isExporting ? "animate-bounce" : ""}`} />
                      {isExporting ? "Generating Export..." : `Download ${exportType === "applications" ? "Applications" : "Leaves"} (${exportFormat.toUpperCase()})`}
                    </button>
                  </div>
                </div>

                {/* Audit & Compliance Sidebar */}
                <div className="p-5 bg-white rounded-2xl border border-gray-100 shadow-2xs space-y-3.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">Export Security & Compliance</h4>
                  <ul className="text-2xs text-gray-600 space-y-2 list-disc pl-4">
                    <li>All exports are logged to the immutable <strong>Audit Trail</strong> with user identification and timestamp.</li>
                    <li>Pure JavaScript binary generator formats <code>.xlsx</code> with zero native build dependencies.</li>
                    <li>CSV files include UTF-8 Byte Order Mark (BOM) to ensure clean rendering in Microsoft Excel without character corruption.</li>
                    <li>Google Sheets integration automatically receives volunteer submissions and operates independently from file export.</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 7: DEPARTMENT ANNOUNCEMENTS */}
      {activeTab === "letters" && <LettersSection />}
      {activeTab === "departments" && <OrgDepartmentsView />}

      {activeTab === "announcements" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-lg font-bold font-heading text-brand-pitch flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-brand-emerald" />
                  Official Department Announcements
                </h2>
                <p className="text-xs text-gray-500">
                  Broadcast authoritative departmental notices and organizational updates to specific departments.
                </p>
              </div>
              <span className="text-2xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-brand-mint text-brand-dark">
                HR Coordination Authority
              </span>
            </div>

            {/* Announcement Dispatch Form: Restricted exclusively to HR Coordination In-charge (and Super Admin) */}
            {canSendDepartmentAnnouncements(user) ? (
              <form onSubmit={handleDispatchAnnouncement} className="mb-8 p-5 bg-slate-50 rounded-2xl border border-gray-200/70 space-y-4">
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <Send className="w-4 h-4 text-brand-emerald" />
                  Dispatch New Department Announcement
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Announcement Title *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Schedule Update for Literature Circle Review"
                      value={announcementTitle}
                      onChange={(e) => setAnnouncementTitle(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-emerald bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Target Department *</label>
                    <select
                      value={announcementDept}
                      onChange={(e) => setAnnouncementDept(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 bg-white"
                    >
                      <option value="All">All Departments (Broadcast)</option>
                      <option value="Literature">Literature</option>
                      <option value="Media">Media</option>
                      <option value="Marketing">Marketing</option>
                      <option value="Outreach">Outreach</option>
                      <option value="Content Creation">Content Creation</option>
                      <option value="HR">HR</option>
                      <option value="Finance">Finance</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Announcement Message *</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Enter official departmental notification text. Notifications will be dispatched to all members of the target department..."
                    value={announcementMsg}
                    onChange={(e) => setAnnouncementMsg(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-emerald bg-white"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={sendingAnnouncement}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-emerald text-white font-semibold text-xs hover:bg-brand-dark transition-colors shadow-xs disabled:opacity-50"
                  >
                    <Send className={`w-3.5 h-3.5 ${sendingAnnouncement ? "animate-spin" : ""}`} />
                    {sendingAnnouncement ? "Broadcasting..." : `Dispatch Announcement to ${announcementDept}`}
                  </button>
                </div>
              </form>
            ) : (
              <div className="mb-8 p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs">
                <strong>Dispatch Authority Notice:</strong> Only the <strong>HR Coordination In-charge</strong> holds authorization to broadcast official department announcements. You are viewing sent announcements in read-only audit mode.
              </div>
            )}

            {/* List of Sent Announcements */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-gray-900">Dispatched Announcements History</h3>
              <div className="divide-y divide-gray-100 border border-gray-100 rounded-2xl overflow-hidden">
                {announcements.map((ann) => (
                  <div key={ann._id || ann.id || ann.announcementId} className="p-4 bg-white hover:bg-slate-50/70 transition-colors">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full text-2xs font-bold uppercase tracking-wider bg-brand-mint text-brand-dark">
                          {ann.targetDepartment}
                        </span>
                        <h4 className="font-bold text-gray-900 text-sm">{ann.title}</h4>
                      </div>
                      <span className="text-2xs text-gray-400">
                        {new Date(ann.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-gray-700 whitespace-pre-wrap">{ann.message}</p>
                    <div className="mt-3 flex items-center gap-4 text-2xs text-gray-500">
                      <span>Sender: <strong>{ann.senderName}</strong> ({ann.senderRole.replace(/_/g, " ")})</span>
                      <span>Target: <strong>{ann.targetDepartment}</strong></span>
                      <span>Recipients: <strong>{ann.recipientCount} members</strong></span>
                    </div>
                  </div>
                ))}

                {announcements.length === 0 && (
                  <div className="text-center py-12 text-gray-400 text-xs">
                    No official department announcements dispatched yet.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CREATE CAMPAIGN */}
      {showCreateCampaignModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-100 animate-in zoom-in-95">
            <h3 className="text-lg font-bold font-heading text-brand-pitch">Create Recruitment Campaign</h3>
            <p className="text-xs text-gray-500 mt-1">Publish a new volunteer or talent recruitment drive.</p>

            <form onSubmit={handleCreateCampaign} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Campaign Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Summer 2026 Literature Scholars Drive"
                  value={newCampaignTitle}
                  onChange={(e) => setNewCampaignTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-emerald"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Target Department</label>
                  <select
                    value={newCampaignDept}
                    onChange={(e) => setNewCampaignDept(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 bg-white"
                  >
                    <option value="General">General (Cross-Wing)</option>
                    <option value="Literature">Literature</option>
                    <option value="Media">Media</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Outreach">Outreach</option>
                    <option value="Content Creation">Content Creation</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Openings Count</label>
                  <input
                    type="number"
                    min="1"
                    value={newCampaignOpenings}
                    onChange={(e) => setNewCampaignOpenings(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Description *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Outline the campaign goals, responsibilities, and target audience..."
                  value={newCampaignDesc}
                  onChange={(e) => setNewCampaignDesc(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-emerald"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Requirements (Comma separated)</label>
                <input
                  type="text"
                  placeholder="e.g. Urdu writing, Video editing, 6 months commitment"
                  value={newCampaignReqs}
                  onChange={(e) => setNewCampaignReqs(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Application Deadline</label>
                <input
                  type="date"
                  value={newCampaignDeadline}
                  onChange={(e) => setNewCampaignDeadline(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateCampaignModal(false)}
                  className="px-4 py-2 text-xs font-medium text-gray-600 hover:text-gray-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-brand-emerald rounded-xl hover:bg-brand-dark transition-colors shadow-xs"
                >
                  Publish Campaign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CANDIDATE PANEL: assign → schedule (Google Meet) → email invite → feedback → decision */}
      <SidePanel
        open={Boolean(selectedApp)}
        onClose={() => setSelectedApp(null)}
        title={selectedApp?.fullName || "Candidate"}
        subtitle={selectedApp ? `${selectedApp.email} · ${selectedApp.phoneNumber}` : undefined}
        width="max-w-2xl"
      >
        {selectedApp && (() => {
          const appId = (selectedApp._id || selectedApp.id) as string;
          const leader = canManageRecruitment(user);
          const assignedToMe = Boolean(user && selectedApp.assignedHR?.id && selectedApp.assignedHR.id === user.id);
          const canWork = leader || assignedToMe;
          const stageIndex = PIPELINE_STEPS.findIndex((st) => st.match(selectedApp.status));
          const hrTeam = employees.filter((e) => e.role === "hr" && e.status === "active");
          const scheduled = selectedApp.interviewDetails?.scheduledAt;
          return (
            <div className="space-y-6 text-sm">
              {/* Progress */}
              <ol className="flex items-center gap-1 overflow-x-auto pb-1">
                {PIPELINE_STEPS.map((st, i) => (
                  <li key={st.id} className="flex items-center gap-1 shrink-0">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium ${
                        i < stageIndex
                          ? "bg-emerald-50 text-emerald-700"
                          : i === stageIndex
                          ? "bg-[#800F35] text-white"
                          : "bg-zinc-100 text-zinc-500"
                      }`}
                    >
                      {st.label}
                    </span>
                    {i < PIPELINE_STEPS.length - 1 && <ChevronRight className="w-3 h-3 text-zinc-300" />}
                  </li>
                ))}
              </ol>

              <div className="grid grid-cols-2 gap-3">
                {[
                  ["Area of interest", selectedApp.areaOfInterest || selectedApp.department || "General"],
                  ["City", selectedApp.city || "—"],
                  ["Instagram", selectedApp.instagramId || "—"],
                  ["Age", selectedApp.age || "—"],
                ].map(([k, v]) => (
                  <div key={k} className="bg-zinc-50 rounded-lg p-3">
                    <div className="text-xs text-zinc-500">{k}</div>
                    <div className="font-medium text-zinc-900 mt-0.5 break-words">{v}</div>
                  </div>
                ))}
              </div>

              <div>
                <h4 className="text-xs font-semibold text-zinc-700 mb-1.5">Motivation</h4>
                <p className="text-zinc-700 p-3 bg-zinc-50 rounded-lg leading-relaxed whitespace-pre-wrap">
                  {selectedApp.motivation || "No statement provided."}
                </p>
              </div>

              {/* Step 1: Assign to HR member */}
              <section className="rounded-xl border border-zinc-200 p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-semibold text-zinc-900">1. Handled by</h4>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {selectedApp.assignedHR?.name
                        ? `${selectedApp.assignedHR.name}${selectedApp.assignedHR.assignedByName ? ` · assigned by ${selectedApp.assignedHR.assignedByName}` : ""}`
                        : "Not assigned yet."}
                    </p>
                  </div>
                  {assignedToMe && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 font-medium">Assigned to you</span>
                  )}
                </div>
                {leader && (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={hrAssignId}
                      onChange={(e) => setHrAssignId(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg border border-zinc-200 bg-white text-sm"
                    >
                      <option value="">Choose an HR team member…</option>
                      {hrTeam.map((emp) => (
                        <option key={emp._id || emp.id} value={emp._id || emp.id}>
                          {emp.name} — {(emp.designation || "hr member").replace(/_/g, " ")}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => handleAssignHR(appId)}
                      disabled={!hrAssignId || hrBusy === "assign"}
                      className="px-3 py-2 rounded-lg text-xs font-semibold bg-zinc-900 text-white hover:bg-zinc-800 disabled:opacity-40"
                    >
                      {hrBusy === "assign" ? "Assigning…" : selectedApp.assignedHR?.name ? "Reassign" : "Assign"}
                    </button>
                  </div>
                )}
                {leader && hrTeam.length === 0 && (
                  <p className="text-xs text-amber-700">No active HR team members found in the staff directory.</p>
                )}
              </section>

              {/* Step 2: Schedule & invite */}
              <section className="rounded-xl border border-zinc-200 p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-semibold text-zinc-900">2. Interview</h4>
                    {scheduled ? (
                      <p className="text-xs text-zinc-600 mt-0.5">
                        {new Date(scheduled).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                        {" · "}
                        {selectedApp.interviewDetails?.durationMinutes || 30} min · {selectedApp.interviewDetails?.mode || "Online"}
                      </p>
                    ) : (
                      <p className="text-xs text-zinc-500 mt-0.5">Not scheduled yet.</p>
                    )}
                  </div>
                  {selectedApp.interviewDetails?.inviteSentAt ? (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium flex items-center gap-1 shrink-0">
                      <Mail className="w-3 h-3" /> Invite sent {new Date(selectedApp.interviewDetails.inviteSentAt).toLocaleDateString()}
                    </span>
                  ) : scheduled ? (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 font-medium shrink-0">Invite not sent</span>
                  ) : null}
                </div>
                {selectedApp.interviewDetails?.meetingLink && (
                  <a
                    href={selectedApp.interviewDetails.meetingLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-sky-700 hover:underline break-all"
                  >
                    <ExternalLink className="w-3 h-3" /> {selectedApp.interviewDetails.meetingLink}
                  </a>
                )}

                {canWork ? (
                  <div className="space-y-3 pt-1">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <label className="text-xs text-zinc-600 sm:col-span-2">
                        Date & time
                        <input
                          type="datetime-local"
                          value={schedDate}
                          onChange={(e) => setSchedDate(e.target.value)}
                          className="mt-1 w-full px-3 py-2 rounded-lg border border-zinc-200 text-sm"
                        />
                      </label>
                      <label className="text-xs text-zinc-600">
                        Duration
                        <select
                          value={schedDuration}
                          onChange={(e) => setSchedDuration(Number(e.target.value))}
                          className="mt-1 w-full px-3 py-2 rounded-lg border border-zinc-200 text-sm bg-white"
                        >
                          {[15, 20, 30, 45, 60, 90].map((m) => (
                            <option key={m} value={m}>
                              {m} min
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <label className="text-xs text-zinc-600">
                        Format
                        <select
                          value={schedMode}
                          onChange={(e) => setSchedMode(e.target.value)}
                          className="mt-1 w-full px-3 py-2 rounded-lg border border-zinc-200 text-sm bg-white"
                        >
                          <option value="Online">Google Meet</option>
                          <option value="Phone">Phone call</option>
                          <option value="In-Person">In person</option>
                        </select>
                      </label>
                      {schedMode === "Online" && (
                        <label className="text-xs text-zinc-600 sm:col-span-2">
                          <span className="flex items-center justify-between">
                            Google Meet link
                            <a href="https://meet.google.com/new" target="_blank" rel="noreferrer" className="text-sky-700 hover:underline">
                              Create a Meet ↗
                            </a>
                          </span>
                          <input
                            type="url"
                            placeholder="https://meet.google.com/abc-defg-hij"
                            value={schedLink}
                            onChange={(e) => setSchedLink(e.target.value)}
                            className="mt-1 w-full px-3 py-2 rounded-lg border border-zinc-200 text-sm"
                          />
                        </label>
                      )}
                    </div>
                    <label className="block text-xs text-zinc-600">
                      Message to the candidate (optional)
                      <textarea
                        rows={2}
                        value={schedNotes}
                        onChange={(e) => setSchedNotes(e.target.value)}
                        placeholder="e.g. Please keep your portfolio ready to share."
                        className="mt-1 w-full px-3 py-2 rounded-lg border border-zinc-200 text-sm"
                      />
                    </label>
                    <div className="flex flex-wrap justify-end gap-2">
                      <button
                        onClick={() => handleSaveInterview(appId, false)}
                        disabled={hrBusy === "schedule"}
                        className="px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-zinc-200 text-zinc-800 hover:bg-zinc-50 disabled:opacity-40"
                      >
                        Save without emailing
                      </button>
                      <button
                        onClick={() => handleSaveInterview(appId, true)}
                        disabled={hrBusy === "schedule"}
                        className="px-3 py-2 rounded-lg text-xs font-semibold bg-[#800F35] text-white hover:bg-[#6A0C2B] disabled:opacity-40 flex items-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {hrBusy === "schedule" ? "Sending…" : "Save & email invite"}
                      </button>
                    </div>
                    {scheduled && (
                      <div className="flex justify-end">
                        <button
                          onClick={() => handleResendInvite(appId)}
                          disabled={hrBusy === "invite"}
                          className="text-xs text-zinc-600 hover:text-zinc-900 underline disabled:opacity-40"
                        >
                          {hrBusy === "invite" ? "Sending…" : "Resend the saved invite"}
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500">Only HR leadership or the assigned HR member can schedule this interview.</p>
                )}
              </section>

              {/* Step 3: Outcome */}
              <section className="rounded-xl border border-zinc-200 p-4 space-y-3">
                <h4 className="font-semibold text-zinc-900">3. Outcome</h4>
                <div className="flex flex-wrap gap-2">
                  {canWork && (
                    <button
                      onClick={() => setShowFeedbackModal(true)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100"
                    >
                      Interview feedback
                    </button>
                  )}
                  {leader && (
                    <>
                      <button
                        onClick={() => handleUpdateAppStatus(appId, "shortlisted")}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100"
                      >
                        Shortlist
                      </button>
                      <button
                        onClick={() => setShowDecisionModal(true)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                      >
                        Final decision
                      </button>
                      <button
                        onClick={() => setShowOnboardModal(true)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        Onboard as member
                      </button>
                      <button
                        onClick={async () => {
                          const { confirmed, note } = await confirm({
                            title: `Reject ${selectedApp.fullName}?`,
                            message: "The application will be closed as rejected.",
                            confirmLabel: "Reject",
                            tone: "danger",
                            withNote: { label: "Reason (kept in the timeline)", placeholder: "Optional" },
                          });
                          if (confirmed) handleUpdateAppStatus(appId, "rejected", note || "Rejected");
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {!canWork && <p className="text-xs text-zinc-500">View only.</p>}
                </div>
                {selectedApp.onboardingDetails?.onboardedAt && (
                  <p className="text-xs text-emerald-700">
                    Onboarded as {selectedApp.onboardingDetails.assignedRole} ({selectedApp.onboardingDetails.assignedDepartment}).
                  </p>
                )}
              </section>

              {selectedApp.statusHistory && selectedApp.statusHistory.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-zinc-700 mb-2">Timeline</h4>
                  <ol className="space-y-2.5 border-l-2 border-zinc-200 pl-3">
                    {[...selectedApp.statusHistory].reverse().map((hist, idx) => (
                      <li key={idx} className="text-xs">
                        <span className="font-medium text-zinc-800 capitalize">{hist.status.replace(/_/g, " ")}</span>
                        <span className="text-zinc-400 ml-1.5">
                          {new Date(hist.changedAt).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                          {hist.changedByName ? ` · ${hist.changedByName}` : ""}
                        </span>
                        {hist.note && <p className="text-zinc-500 mt-0.5">{hist.note}</p>}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          );
        })()}
      </SidePanel>

      {/* MODAL: ONBOARD CANDIDATE */}
      {showOnboardModal && selectedApp && (
        <div className="fixed inset-0 z-[55] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 animate-in zoom-in-95">
            <h3 className="text-base font-bold font-heading text-brand-pitch">Onboard Candidate as Official Staff</h3>
            <p className="text-xs text-gray-500 mt-1">Creates user account and issues secure activation credentials for <strong>{selectedApp.fullName}</strong>.</p>

            {onboardActivationLink ? (
              <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs space-y-2">
                <p className="font-bold text-emerald-900">Account Created & Ready for Activation!</p>
                <p className="text-emerald-800">Provide this official activation link to the candidate:</p>
                <div className="p-2 bg-white rounded-lg border border-emerald-300 font-mono text-2xs break-all select-all">
                  {typeof window !== "undefined" ? window.location.origin : ""}{onboardActivationLink}
                </div>
                <button
                  onClick={() => {
                    setOnboardActivationLink(null);
                    setShowOnboardModal(false);
                    setSelectedApp(null);
                  }}
                  className="mt-3 w-full py-2 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-700"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleOnboardCandidate} className="mt-4 space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Assigned Role</label>
                  <select
                    value={onboardRole}
                    onChange={(e) => setOnboardRole(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 bg-white"
                  >
                    <option value="member">member (Volunteer / Contributor)</option>
                    <option value="dept_literature">dept_literature (Literature Head)</option>
                    <option value="dept_media">dept_media (Media Head)</option>
                    <option value="dept_marketing">dept_marketing (Marketing Head)</option>
                    <option value="dept_outreach">dept_outreach (Outreach Head)</option>
                    <option value="dept_content">dept_content (Content Head)</option>
                    <option value="hr">hr (Human Resources)</option>
                    <option value="finance">finance (Finance Lead)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Department</label>
                  <select
                    value={onboardDept}
                    onChange={(e) => setOnboardDept(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 bg-white"
                  >
                    {deptDistribution.length === 0 ? (
                      <option value="">No departments configured</option>
                    ) : (
                      deptDistribution.map((d) => (
                        <option key={d.name} value={d.name}>
                          {d.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Designation Title</label>
                  <input
                    type="text"
                    required
                    value={onboardDesignation}
                    onChange={(e) => setOnboardDesignation(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200"
                  />
                </div>

                <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowOnboardModal(false)}
                    className="px-3 py-1.5 text-xs text-gray-600 hover:text-gray-900"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-brand-emerald rounded-xl hover:bg-brand-dark"
                  >
                    Complete Onboarding
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL: REVIEW LEAVE */}
      {selectedLeave && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 animate-in zoom-in-95">
            <h3 className="text-base font-bold font-heading text-brand-pitch">Review Leave Request</h3>
            <p className="text-xs text-gray-500 mt-1">Applicant: <strong>{selectedLeave.memberName}</strong> ({selectedLeave.department})</p>

            <div className="mt-3.5 p-3.5 bg-slate-50 rounded-xl text-xs space-y-1.5">
              <p><strong>Leave Type:</strong> {selectedLeave.leaveType}</p>
              <p><strong>Duration:</strong> {new Date(selectedLeave.startDate).toLocaleDateString()} to {new Date(selectedLeave.endDate).toLocaleDateString()}</p>
              <p><strong>Reason:</strong> {selectedLeave.reason}</p>
            </div>

            <form onSubmit={handleReviewLeave} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Review Decision</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setLeaveAction("approve")}
                    className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                      leaveAction === "approve"
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                        : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    Approve Leave
                  </button>
                  <button
                    type="button"
                    onClick={() => setLeaveAction("reject")}
                    className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                      leaveAction === "reject"
                        ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                        : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    Reject Leave
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Review Notes & Feedback</label>
                <textarea
                  rows={2}
                  placeholder="Notes explaining approval or reason for rejection..."
                  value={leaveReviewNotes}
                  onChange={(e) => setLeaveReviewNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedLeave(null)}
                  className="px-3 py-1.5 text-xs text-gray-600 hover:text-gray-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 text-xs font-semibold text-white rounded-xl shadow-xs ${
                    leaveAction === "approve" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-rose-600 hover:bg-rose-700"
                  }`}
                >
                  Submit Decision
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: SUBMIT INTERVIEW FEEDBACK */}
      {showFeedbackModal && selectedApp && (
        <div className="fixed inset-0 z-[55] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 animate-in zoom-in-95">
            <h3 className="text-base font-bold font-heading text-brand-pitch">Submit Interview Feedback</h3>
            <p className="text-xs text-gray-500 mt-1">Candidate: <strong>{selectedApp.fullName}</strong></p>

            <form onSubmit={handleInterviewFeedback} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Recommendation *</label>
                  <select
                    value={feedbackRec}
                    onChange={(e) => setFeedbackRec(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 bg-white"
                  >
                    <option value="strong_hire">Strong Hire</option>
                    <option value="hire">Hire</option>
                    <option value="on_hold">On Hold</option>
                    <option value="reject">Reject</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Rating (1 to 5)</label>
                  <input
                    type="number"
                    min="1"
                    max="5"
                    value={feedbackRating}
                    onChange={(e) => setFeedbackRating(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Feedback Notes *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Summary of performance, strengths, literary aptitude, and fit..."
                  value={feedbackNotes}
                  onChange={(e) => setFeedbackNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowFeedbackModal(false)}
                  className="px-3 py-1.5 text-xs text-gray-600 hover:text-gray-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 shadow-xs"
                >
                  Submit Recommendation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: FINAL RECRUITMENT DECISION */}
      {showDecisionModal && selectedApp && (
        <div className="fixed inset-0 z-[55] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 animate-in zoom-in-95">
            <h3 className="text-base font-bold font-heading text-brand-pitch">Record Final Recruitment Decision</h3>
            <p className="text-xs text-gray-500 mt-1">Candidate: <strong>{selectedApp.fullName}</strong></p>

            <form onSubmit={handleRecordDecision} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Final Decision *</label>
                <select
                  value={decisionValue}
                  onChange={(e) => setDecisionValue(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 bg-white"
                >
                  <option value="selected">Selected (Approved for Onboarding)</option>
                  <option value="not_selected">Not Selected (Retain in Pool)</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Decision Notes</label>
                <textarea
                  rows={2}
                  placeholder="Rationale or committee feedback notes..."
                  value={decisionNotes}
                  onChange={(e) => setDecisionNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowDecisionModal(false)}
                  className="px-3 py-1.5 text-xs text-gray-600 hover:text-gray-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-brand-emerald rounded-xl hover:bg-brand-dark shadow-xs"
                >
                  Confirm Decision
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PROVISION NEW ACCOUNT (Phase D.2.2.6) */}
      {showCreateAccountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-100 animate-in zoom-in-95">
            <div className="flex items-center gap-2.5 text-[#17243A] mb-1">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <KeyRound className="w-4 h-4" />
              </div>
              <h3 className="text-base font-bold font-heading">Provision Staff / Member Account</h3>
            </div>
            <p className="text-xs text-gray-500 mb-4">
              Enter user credentials and role. A single-use 7-day cryptographic activation link will be generated.
            </p>

            <form onSubmit={handleCreateAccount} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Tariq Mehmood"
                  value={newAccName}
                  onChange={(e) => setNewAccName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-emerald"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. tariq@tameer-rekhta.org"
                  value={newAccEmail}
                  onChange={(e) => setNewAccEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-emerald"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Technical Role *</label>
                  <select
                    value={newAccRole}
                    onChange={(e) => {
                      const r = e.target.value;
                      setNewAccRole(r);
                      if (r === "dept_literature") setNewAccDept("Literature");
                      else if (r === "dept_media") setNewAccDept("Media");
                      else if (r === "dept_marketing") setNewAccDept("Marketing");
                      else if (r === "dept_outreach") setNewAccDept("Outreach");
                      else if (r === "dept_content") setNewAccDept("Content Creation");
                      else if (r === "hr") setNewAccDept("HR");
                      else if (r === "finance") setNewAccDept("Finance");
                    }}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none bg-white"
                  >
                    <option value="member">Member</option>
                    <option value="dept_literature">Dept Literature</option>
                    <option value="dept_media">Dept Media</option>
                    <option value="dept_marketing">Dept Marketing</option>
                    <option value="dept_outreach">Dept Outreach</option>
                    <option value="dept_content">Dept Content</option>
                    <option value="hr">HR</option>
                    <option value="finance">Finance</option>
                    {user?.role === "super_admin" && <option value="super_admin">Super Admin</option>}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Department</label>
                  <select
                    value={newAccDept}
                    onChange={(e) => setNewAccDept(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none bg-white"
                  >
                    {deptDistribution.length === 0 ? (
                      <option value="">No departments configured</option>
                    ) : (
                      deptDistribution.map((d) => (
                        <option key={d.name} value={d.name}>
                          {d.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Designation</label>
                  <select
                    value={newAccDesignation}
                    onChange={(e) => setNewAccDesignation(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none bg-white"
                  >
                    {newAccRole === "hr" ? (
                      <>
                        <option value="hr_member">HR Team Member</option>
                        <option value="hr_coordination_incharge">HR Coordination In-charge</option>
                        <option value="hr_director">HR Director</option>
                        <option value="hr_head">HR Head</option>
                      </>
                    ) : (
                      <>
                        <option value="member">Member</option>
                        <option value="assistant_director">Assistant Director</option>
                        {user?.role === "super_admin" && (
                          <>
                            <option value="director">Director</option>
                            <option value="head">Department Head</option>
                          </>
                        )}
                      </>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Phone Number (Optional)</label>
                  <input
                    type="tel"
                    placeholder="+92 300 1234567"
                    value={newAccPhone}
                    onChange={(e) => setNewAccPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowCreateAccountModal(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-900 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingAccount}
                  className="px-4 py-2 bg-[#800F35] hover:bg-[#600B27] text-white font-semibold rounded-xl shadow-xs flex items-center gap-1.5"
                >
                  {creatingAccount ? "Provisioning..." : "Provision Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ACTIVATION LINK (Phase D.2.2.6) */}
      {generatedActivation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-100 animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-3 text-[#17243A] mb-2 pb-3 border-b border-gray-100">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold font-heading text-gray-900">Account Activation Link</h3>
                <p className="text-xs text-gray-500">Official onboarding link for new account credentials</p>
              </div>
            </div>

            {/* Account Details Summary */}
            <div className="grid grid-cols-2 gap-2.5 p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 mb-4 text-xs">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Account Holder</span>
                <span className="font-semibold text-slate-900 truncate block">{generatedActivation.accountName}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Email Address</span>
                <span className="font-semibold text-slate-900 truncate block">{generatedActivation.accountEmail}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Assigned Role</span>
                <span className="font-semibold text-[#800F35] block">{generatedActivation.role || "member"}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Department / Designation</span>
                <span className="font-semibold text-slate-800 block">
                  {generatedActivation.department || "General"} {generatedActivation.designation ? `• ${generatedActivation.designation}` : ""}
                </span>
              </div>
              <div className="col-span-2 flex items-center justify-between pt-2 border-t border-slate-200">
                <span className="text-[11px] text-slate-500 font-medium">Account Status:</span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Pending Activation
                </span>
              </div>
            </div>

            {/* Activation URL & Copy Button */}
            <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 mb-4">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-bold text-gray-700">Generated Activation URL</label>
                <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Valid for 7 Days
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={generatedActivation.url}
                  className="flex-1 bg-white px-3 py-2 border border-gray-200 rounded-lg text-xs font-mono select-all focus:outline-none text-slate-700"
                />
                <button
                  type="button"
                  onClick={() => copyActivationLink(generatedActivation.url)}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 shadow-xs active:scale-95 ${
                    copiedLink
                      ? "bg-emerald-600 text-white"
                      : "bg-[#800F35] hover:bg-[#6A0C2B] text-white"
                  }`}
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedLink ? "Copied!" : "Copy Activation Link"}
                </button>
              </div>
            </div>

            {/* Security Warning Notice */}
            <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 text-amber-800 text-xs mb-5 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <p className="font-bold text-amber-900">Single-Use Security Notice</p>
                <p className="mt-0.5 text-[11px] text-amber-700 leading-relaxed">
                  This cryptographic activation link is valid for exactly 7 days and can only be used once. Once the user activates their account and chooses a password, this link is permanently deactivated. Link expires on: <strong>{new Date(generatedActivation.expiresAt).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</strong>.
                </p>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setGeneratedActivation(null)}
                className="px-5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold text-xs rounded-xl transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function HRDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[50vh] flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-3 border-brand-emerald/30 border-t-brand-emerald rounded-full animate-spin" />
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Loading HR Portal...</p>
          </div>
        </div>
      }
    >
      <HRDashboardContent />
    </Suspense>
  );
}
