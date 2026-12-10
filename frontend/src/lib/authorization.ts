/**
 * Frontend Authorization & Hierarchy Helpers
 * Ta'meer-e-Rekhta Management Portal
 * 
 * Consumes both Technical Role and Organizational Designation.
 * Provides client-side permission evaluation to conditionally display actions.
 * NOTE: All security boundaries are independently enforced on the backend API.
 */

import { PortalUser } from "@/context/AuthContext";

export type TechnicalRole =
  | "super_admin"
  | "dept_literature"
  | "dept_media"
  | "dept_marketing"
  | "dept_outreach"
  | "dept_oam"
  | "dept_content"
  | "dept_welfare"
  | "hr"
  | "finance"
  | "developer"
  | "member";

export type OperationalDesignation =
  | "head"
  | "head_of_punjab"
  | "head_of_sindh"
  | "director"
  | "director_graphics"
  | "assistant_director"
  | "coordination_incharge"
  | "member"
  | "volunteer";
export type HRDesignation = "hr_head" | "hr_director" | "hr_coordination_incharge" | "hr_member";
export type FinanceDesignation = "head_of_finance" | "finance_member";
export type Designation = OperationalDesignation | HRDesignation | FinanceDesignation;

export const OPERATIONAL_ROLES: TechnicalRole[] = [
  "dept_literature",
  "dept_media",
  "dept_marketing",
  "dept_outreach",
  "dept_oam",
  "dept_content",
  "dept_welfare",
];

export const DESIGNATION_LABELS: Record<string, string> = {
  head: "Department Head",
  head_of_punjab: "Head of Punjab",
  head_of_sindh: "Head of Sindh",
  director: "Director",
  director_graphics: "Director (Graphics Designing)",
  assistant_director: "Assistant Director",
  coordination_incharge: "Co-ordination Incharge",
  member: "Team Member",
  volunteer: "Volunteer",
  hr_head: "HR Head",
  hr_director: "HR Director",
  hr_coordination_incharge: "HR Coordination In-charge",
  hr_member: "HR Team Member",
  head_of_finance: "Head of Finance",
  finance_head: "Head of Finance",
  finance_member: "Finance Team Member",
};

/** HR accounts stored with a generic title (e.g. "coordination_incharge") hold the HR equivalent. */
const HR_GENERIC_TO_HR: Record<string, string> = {
  coordination_incharge: "hr_coordination_incharge",
  head: "hr_head",
  director: "hr_director",
};
export function userDesignation(user?: { role?: string; designation?: string | null } | null): string | null {
  const d = normalizeDesignation(user?.designation);
  if (user?.role === "hr" && d && HR_GENERIC_TO_HR[d]) return HR_GENERIC_TO_HR[d];
  return d;
}

/**
 * Normalizes user designation string from API or token.
 */
export function normalizeDesignation(designation?: string | null): string | null {
  if (!designation) return null;
  let trimmed = designation.trim();
  if (trimmed.startsWith("(") && trimmed.endsWith(")")) {
    trimmed = trimmed.substring(1, trimmed.length - 1).trim();
  }
  const lower = trimmed.toLowerCase().replace(/[\s-]+/g, "_");
  if (lower in DESIGNATION_LABELS) return lower;
  if (lower === "none" || lower === "null" || lower === "") return null;
  // Handle common aliases
  if (lower.includes("finance") && lower.includes("head")) return "head_of_finance";
  if (lower === "head_of_finance" || lower === "finance_head") return "head_of_finance";
  if (lower.includes("finance") && lower.includes("member")) return "finance_member";
  if (lower.includes("punjab")) return "head_of_punjab";
  if (lower.includes("sindh")) return "head_of_sindh";
  if (lower.includes("graphic")) return "director_graphics";
  if (lower.includes("volunteer")) return "volunteer";
  if (lower.includes("head") && lower.includes("hr")) return "hr_head";
  if (lower.includes("director") && lower.includes("hr")) return "hr_director";
  if (lower.includes("coordination") || lower.includes("incharge")) return "hr_coordination_incharge";
  if (lower.includes("assistant")) return "assistant_director";
  if (lower.includes("director")) return "director";
  if (lower.includes("head")) return "head";
  if (lower.includes("member")) return lower.includes("hr") ? "hr_member" : "member";
  return lower;
}

/**
 * Format designation for UI display.
 */
export function getDesignationDisplayName(designation?: string | null, fallbackRole?: string): string {
  const normalized = normalizeDesignation(designation);
  if (normalized && DESIGNATION_LABELS[normalized]) {
    return DESIGNATION_LABELS[normalized];
  }
  if (fallbackRole === "super_admin") return "Super Administrator";
  if (fallbackRole === "finance") return "Head of Finance";
  return designation || "Member";
}

// ---------------------------------------------------------------------------
// Role & Designation Checkers
// ---------------------------------------------------------------------------

export function isSuperAdmin(user?: PortalUser | null): boolean {
  return user?.role === "super_admin";
}

export function isDepartmentHead(user?: PortalUser | null): boolean {
  if (!user) return false;
  if (user.role === "super_admin") return true;
  const currentRole = user.activeRole || user.role;
  const currentDesig = normalizeDesignation(user.activeDesignation || user.designation);
  return (
    OPERATIONAL_ROLES.includes(currentRole as TechnicalRole) &&
    ["head", "head_of_punjab", "head_of_sindh"].includes(currentDesig || "")
  );
}

export function isDepartmentDirector(user?: PortalUser | null): boolean {
  if (!user) return false;
  if (user.role === "super_admin") return true;
  const currentRole = user.activeRole || user.role;
  const currentDesig = normalizeDesignation(user.activeDesignation || user.designation);
  return (
    OPERATIONAL_ROLES.includes(currentRole as TechnicalRole) &&
    ["director", "director_graphics"].includes(currentDesig || "")
  );
}

export function isAssistantDirector(user?: PortalUser | null): boolean {
  if (!user) return false;
  const currentRole = user.activeRole || user.role;
  const currentDesig = normalizeDesignation(user.activeDesignation || user.designation);
  return (
    OPERATIONAL_ROLES.includes(currentRole as TechnicalRole) &&
    currentDesig === "assistant_director"
  );
}

export function isDepartmentMember(user?: PortalUser | null): boolean {
  if (!user) return false;
  return user.role === "member" || userDesignation(user) === "member";
}

export function isHRHead(user?: PortalUser | null): boolean {
  if (!user) return false;
  if (user.role === "super_admin") return true;
  return user.role === "hr" && userDesignation(user) === "hr_head";
}

export function isHRDirector(user?: PortalUser | null): boolean {
  if (!user) return false;
  if (user.role === "super_admin") return true;
  return user.role === "hr" && userDesignation(user) === "hr_director";
}

export function isHRCoordinationIncharge(user?: PortalUser | null): boolean {
  if (!user) return false;
  if (user.role === "super_admin") return true;
  return user.role === "hr" && userDesignation(user) === "hr_coordination_incharge";
}

export function isHRMember(user?: PortalUser | null): boolean {
  if (!user) return false;
  return user.role === "hr" && ["hr_member", "hr_assistant", "member"].includes(userDesignation(user) || "");
}

/**
 * Can user manage HR recruitment (create campaigns, schedule interviews, assign interviewers, onboard)?
 * Super Admin, HR Head, HR Director, HR Coordination In-charge.
 * HR Member / Assistant is view-only (false).
 */
export function canManageRecruitment(user?: PortalUser | null): boolean {
  if (!user) return false;
  if (user.role === "super_admin") return true;
  if (user.role !== "hr") return false;
  const desig = userDesignation(user);
  return ["hr_head", "hr_director", "hr_coordination_incharge"].includes(desig || "");
}

/**
 * Can user export HR data (.xlsx and .csv)?
 * Super Admin, HR Head, HR Director, HR Coordination In-charge.
 * HR Member / Assistant is denied (false).
 */
export function canExportHRData(user?: PortalUser | null): boolean {
  if (!user) return false;
  if (user.role === "super_admin") return true;
  if (user.role !== "hr") return false;
  const desig = userDesignation(user);
  return ["hr_head", "hr_director", "hr_coordination_incharge"].includes(desig || "");
}

/**
 * Can user dispatch official department-wise announcements?
 * Super Admin and HR Coordination In-charge ONLY.
 * HR Head, HR Director, HR Member are denied (false).
 */
export function canSendDepartmentAnnouncements(user?: PortalUser | null): boolean {
  if (!user) return false;
  if (user.role === "super_admin") return true;
  if (user.role !== "hr") return false;
  const desig = userDesignation(user);
  return desig === "hr_coordination_incharge";
}

// ---------------------------------------------------------------------------
// Fine-Grained Capability Checkers
// ---------------------------------------------------------------------------

/**
 * Can user view confidential assessment / performance grading?
 * Only Super Admin and Department Heads (for their own department).
 */
export function canViewConfidentialGrading(user?: PortalUser | null, targetDepartment?: string): boolean {
  if (!user) return false;
  if (user.role === "super_admin") return true;
  if (!isDepartmentHead(user)) return false;
  if (targetDepartment && user.department) {
    return targetDepartment.toLowerCase().trim() === user.department.toLowerCase().trim();
  }
  return true;
}

/**
 * Can user approve / finalize tasks?
 * Super Admin, Department Head, and Director (own department).
 */
export function canApproveTasks(user?: PortalUser | null, targetDepartment?: string): boolean {
  if (!user) return false;
  if (user.role === "super_admin") return true;
  const currentRole = user.activeRole || user.role;
  const desig = userDesignation({ role: user.role, designation: user.activeDesignation || user.designation });
  if (!OPERATIONAL_ROLES.includes(currentRole as TechnicalRole)) return false;
  if (!["head", "head_of_punjab", "head_of_sindh", "director", "director_graphics"].includes(desig || "")) return false;
  const userDept = user.activeDepartment || user.department;
  if (targetDepartment && userDept) {
    return targetDepartment.toLowerCase().trim() === userDept.toLowerCase().trim();
  }
  return true;
}

/**
 * Can user submit task recommendations?
 * Super Admin, Head, Director, and Assistant Director (own department).
 */
export function canRecommendTasks(user?: PortalUser | null, targetDepartment?: string): boolean {
  if (!user) return false;
  if (user.role === "super_admin") return true;
  const desig = userDesignation(user);
  if (!OPERATIONAL_ROLES.includes(user.role as TechnicalRole)) return false;
  if (!["head", "director", "assistant_director"].includes(desig || "")) return false;
  if (targetDepartment && user.department) {
    return targetDepartment.toLowerCase().trim() === user.department.toLowerCase().trim();
  }
  return true;
}

/**
 * Can user approve leave requests?
 * Super Admin, Department Head, and Director (own department).
 */
export function canApproveLeaves(user?: PortalUser | null, targetDepartment?: string): boolean {
  if (!user) return false;
  if (user.role === "super_admin") return true;
  const desig = userDesignation(user);
  if (OPERATIONAL_ROLES.includes(user.role as TechnicalRole)) {
    if (!["head", "director"].includes(desig || "")) return false;
    if (targetDepartment && user.department) {
      return targetDepartment.toLowerCase().trim() === user.department.toLowerCase().trim();
    }
    return true;
  }
  if (user.role === "hr") {
    return ["hr_head", "hr_director"].includes(desig || "") && targetDepartment?.toLowerCase() === "hr";
  }
  return false;
}

/**
 * Can user perform administrative password resets?
 * Super Admin, HR Head, and HR Coordination In-charge.
 */
export function canPerformAdminPasswordReset(user?: PortalUser | null): boolean {
  if (!user) return false;
  if (user.role === "super_admin") return true;
  if (user.role === "hr") {
    const desig = userDesignation(user);
    return desig === "hr_head" || desig === "hr_coordination_incharge";
  }
  return false;
}

// ---------------------------------------------------------------------------
// Phase D.2.2.3: Tester, Moderator & Workflow Capability Checkers
// ---------------------------------------------------------------------------

/**
 * Checks if user holds Tester verification capabilities.
 * Testers can review submissions and pass or request corrections, but cannot final-approve.
 */
export function isTester(user?: PortalUser | null): boolean {
  if (!user) return false;
  if (user.role === "super_admin") return true;
  return Boolean(user.isTester || user.capabilities?.includes("TESTER_REVIEW"));
}

/**
 * Checks if user holds Moderator capabilities.
 * Moderators can edit deliverables and forward for approval, but cannot final-approve.
 */
export function isModerator(user?: PortalUser | null): boolean {
  if (!user) return false;
  if (user.role === "super_admin") return true;
  return Boolean(user.isModerator || user.capabilities?.includes("MODERATOR_REVIEW"));
}

/**
 * Media Gallery Publishing Checker:
 * The Media Department Head and Media Director (incl. Director Graphics) can publish to the
 * internal gallery and the public website Gallery. Assistant Directors and Members cannot.
 */
export function canPublishMediaGallery(user?: PortalUser | null): boolean {
  if (!user) return false;
  if (user.role === "super_admin") return true;
  return isMediaWebsitePublisher(user);
}

/** Head / Director of Media only (matches the backend's requireMediaPublisher gate; excludes Super Admin). */
export function isMediaWebsitePublisher(user?: PortalUser | null): boolean {
  if (!user) return false;
  const role = user.activeRole || user.role;
  const desig = userDesignation({ role: user.role, designation: user.activeDesignation || user.designation });
  return role === "dept_media" && ["head", "director", "director_graphics"].includes(desig || "");
}

/**
 * Task Final Approval Authority Checker:
 * CRITICAL RULE: ONLY the original owning department Head or Director (or Super Admin)
 * can give final approval to a task.
 * Testers, moderators, assistant directors, members, HR, Finance, and other department
 * heads/directors CANNOT give final approval.
 */
export function canFinalApproveTask(user?: PortalUser | null, originalDepartment?: string): boolean {
  if (!user) return false;
  if (user.role === "super_admin") return true;
  const currentRole = user.activeRole || user.role;
  const desig = userDesignation({ role: user.role, designation: user.activeDesignation || user.designation });
  if (!OPERATIONAL_ROLES.includes(currentRole as TechnicalRole)) return false;
  if (!["head", "head_of_punjab", "head_of_sindh", "director", "director_graphics"].includes(desig || "")) return false;
  const userDept = user.activeDepartment || user.department;
  if (originalDepartment && userDept) {
    return originalDepartment.toLowerCase().trim() === userDept.toLowerCase().trim();
  }
  return true;
}

/**
 * Can user perform Department Task Rechecking & Reassignment:
 * Original department Head or Director only (or Super Admin).
 */
export function canRecheckTask(user?: PortalUser | null, originalDepartment?: string): boolean {
  return canFinalApproveTask(user, originalDepartment);
}

/**
 * Phase D.2.2.6: Can user create portal accounts and manage activation links:
 * Authorized roles: Super Admin, HR Head, HR Director, HR Coordination In-charge.
 * Denied: HR Member / Assistant, Department leads/members, Finance, Testers, Moderators.
 */
export function canCreateAccounts(user?: PortalUser | null): boolean {
  if (!user) return false;
  if (user.role === "super_admin") return true;
  if (user.role === "hr") {
    const desig = userDesignation(user);
    return desig === "hr_head" || desig === "hr_director" || desig === "hr_coordination_incharge";
  }
  return false;
}
