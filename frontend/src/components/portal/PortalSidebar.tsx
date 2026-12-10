"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { getDesignationDisplayName, canManageRecruitment } from "@/lib/authorization";
import { usePortalUI } from "@/components/portal/PortalUI";
import {
  LayoutDashboard,
  Mail,
  HardDrive,
  Building2,
  CheckSquare,
  Users,
  Briefcase,
  DollarSign,
  Award,
  ScrollText,
  FileText,
  Calendar,
  LogOut,
  ExternalLink,
  X,
  ClipboardList,
  UserPlus,
  Download,
  Megaphone,
  Receipt,
  CreditCard,
  Wallet,
  Image as ImageIcon,
  Lock,
  Clapperboard,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  confidential?: boolean;
  isExternal?: boolean;
}

interface PortalSidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function PortalSidebar({ mobileOpen, onCloseMobile }: PortalSidebarProps) {
  const { user, logout } = useAuth();
  const { confirm } = usePortalUI();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  if (!user) return null;

  const role = user.role;
  const isSuperAdmin = role === "super_admin";
  const isDeveloper = role === "developer";
  const isDeptLead = role.startsWith("dept_");
  const isHR = role === "hr";
  const isFinance = role === "finance";
  const isMember = role === "member";

  // Build role-specific navigation items exactly matching REKHTA PORTAL 2
  const getNavItems = (): NavItem[] => {
    if (isDeveloper) {
      return [
        { label: "Developer Console", href: "/portal/developer", icon: LayoutDashboard },
        { label: "System Telemetry", href: "/portal/developer?tab=diagnostics", icon: ScrollText },
        { label: "Audited Impersonation", href: "/portal/developer?tab=impersonate", icon: Users },
        { label: "Public Website", href: "/", icon: ExternalLink, isExternal: true },
      ];
    }

    if (isSuperAdmin) {
      return [
        { label: "Executive Dashboard", href: "/portal/super-admin", icon: LayoutDashboard },
        { label: "User Directory", href: "/portal/super-admin?tab=users", icon: Users },
        { label: "Departments", href: "/portal/super-admin?tab=departments", icon: Building2 },
        { label: "Organization Tasks", href: "/portal/super-admin?tab=tasks", icon: CheckSquare },
        { label: "Leave Management", href: "/portal/super-admin?tab=leaves", icon: Calendar },
        { label: "HR Management", href: "/portal/hr", icon: Briefcase },
        { label: "Finance & Accounts", href: "/portal/finance", icon: DollarSign },
        { label: "Media Bank", href: "/portal/media", icon: ImageIcon },
        { label: "Media Requests", href: "/portal/media?tab=handoffs", icon: Clapperboard },
        { label: "Confidential Grading", href: "/portal/super-admin?tab=assessments", icon: Award, confidential: true },
        { label: "System Audit Logs", href: "/portal/super-admin?tab=audit", icon: ScrollText },
        { label: "Letters", href: "/portal/super-admin?tab=letters", icon: Mail },
        { label: "Google Drive", href: "/portal/super-admin?tab=integrations", icon: HardDrive },
        { label: "Public Website", href: "/", icon: ExternalLink, isExternal: true },
      ];
    }

    if (isHR) {
      return [
        { label: "HR Overview", href: "/portal/hr", icon: LayoutDashboard },
        { label: "Account Provisioning", href: "/portal/hr?tab=accounts", icon: UserPlus },
        { label: "Candidate Pipeline", href: "/portal/hr?tab=recruitment", icon: ClipboardList },
        { label: "Campaigns & Openings", href: "/portal/hr?tab=campaigns", icon: Briefcase },
        { label: "Staff Directory", href: "/portal/hr?tab=employees", icon: Users },
        ...(canManageRecruitment(user) ? [{ label: "All Departments", href: "/portal/hr?tab=departments", icon: Building2 }] : []),
        { label: "Leave Management", href: "/portal/hr?tab=leaves", icon: Calendar },
        { label: "Export HR Data", href: "/portal/hr?tab=export", icon: Download },
        { label: "Media Bank", href: "/portal/media", icon: ImageIcon },
        { label: "Letters", href: "/portal/hr?tab=letters", icon: Mail },
        { label: "Announcements", href: "/portal/hr?tab=announcements", icon: Megaphone },
        { label: "Public Website", href: "/", icon: ExternalLink, isExternal: true },
      ];
    }

    if (isFinance) {
      return [
        { label: "Finance Overview", href: "/portal/finance", icon: LayoutDashboard },
        { label: "Income & Donations", href: "/portal/finance?tab=income", icon: Receipt },
        { label: "Expense Claims", href: "/portal/finance?tab=expenses", icon: CreditCard },
        { label: "Department Budgets", href: "/portal/finance?tab=budgets", icon: Wallet },
        { label: "Financial Reports", href: "/portal/finance?tab=reports", icon: FileText },
        { label: "Public Website", href: "/", icon: ExternalLink, isExternal: true },
      ];
    }

    if (isDeptLead) {
      const isMedia = role === "dept_media" || user.department === "Media";
      const baseOverviewHref = isMedia ? "/portal/media" : "/portal/department";
      return [
        { label: isMedia ? "Media Overview" : "Department Overview", href: baseOverviewHref, icon: LayoutDashboard },
        { label: isMedia ? "Media Tasks" : "Task Management", href: `${baseOverviewHref}?tab=tasks`, icon: CheckSquare },
        isMedia
          ? { label: "Media Requests", href: "/portal/media?tab=handoffs", icon: Clapperboard }
          : { label: "Media Handoffs", href: "/portal/department?tab=media", icon: Clapperboard },
        { label: "Team Members", href: `${baseOverviewHref}?tab=members`, icon: Users },
        { label: "Review Submissions", href: `${baseOverviewHref}?tab=submissions`, icon: ClipboardList },
        { label: "Department Leaves", href: `${baseOverviewHref}?tab=leaves`, icon: Calendar },
        { label: "Blind Assessment", href: `${baseOverviewHref}?tab=assessment`, icon: Award, confidential: true },
        { label: "Media Bank", href: "/portal/media?tab=gallery", icon: ImageIcon },
        { label: "Letters", href: `${baseOverviewHref}?tab=letters`, icon: Mail },
        { label: "Announcements", href: `${baseOverviewHref}?tab=announcements`, icon: Megaphone },
        { label: "Public Website", href: "/", icon: ExternalLink, isExternal: true },
      ];
    }

    // Default Member Navigation
    const isMediaMember = user.department === "Media";
    return [
      { label: "My Workspace", href: "/portal/member", icon: LayoutDashboard },
      { label: "Assigned Tasks", href: "/portal/member?tab=tasks", icon: CheckSquare },
      { label: "Leave Requests", href: "/portal/member?tab=leaves", icon: Calendar },
      ...(isMediaMember ? [{ label: "Media Requests", href: "/portal/media?tab=handoffs", icon: Clapperboard }] : []),
      { label: "Media Bank", href: "/portal/media", icon: ImageIcon },
      { label: "Letters", href: "/portal/member?tab=letters", icon: Mail },
      { label: "Announcements", href: "/portal/member?tab=announcements", icon: Megaphone },
      { label: "Public Website", href: "/", icon: ExternalLink, isExternal: true },
    ];
  };

  const navItems = getNavItems();
  const currentTab = searchParams.get("tab");

  // Determine active item
  const isItemActive = (itemHref: string) => {
    if (itemHref === "/") return false;
    const [path, queryString] = itemHref.split("?");
    if (path !== pathname) return false;

    if (!queryString) {
      return !currentTab || currentTab === "overview";
    }

    const itemParams = new URLSearchParams(queryString);
    const itemTab = itemParams.get("tab");
    return itemTab === currentTab;
  };

  const roleDisplayName = (() => {
    if (isDeveloper) return "Developer";
    if (isSuperAdmin) return "Super Admin";
    if (isHR) return "HR Portal";
    if (isFinance) return "Finance Officer";
    if (isDeptLead) return `${user.department || "Dept"} Head`;
    return "Member";
  })();

  const designationDisplay = getDesignationDisplayName(user.designation, user.role);

  const handleLogout = async () => {
    const { confirmed } = await confirm({
      title: "Sign out?",
      message: "You will need to sign in again to use the portal.",
      confirmLabel: "Sign out",
    });
    if (confirmed) await logout();
  };

  const primaryItems = navItems.filter((i) => !i.isExternal);
  const externalItems = navItems.filter((i) => i.isExternal);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-zinc-200/80 select-none">
      {/* Brand */}
      <div className="h-16 px-4 flex items-center gap-3 shrink-0 border-b border-zinc-100">
        <div className="w-9 h-9 rounded-xl bg-zinc-950 flex items-center justify-center shrink-0">
          <Image
            src="/images/logo-mark.png"
            alt="Ta'meer-e-Rekhta Logo"
            width={22}
            height={22}
            className="object-contain brightness-0 invert"
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold text-zinc-900 leading-tight truncate">Tameer-e-Rekhta</p>
          <p className="text-[11px] text-zinc-500 leading-tight truncate">{roleDisplayName}</p>
        </div>
        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="md:hidden p-1.5 text-zinc-500 hover:text-zinc-900 rounded-lg hover:bg-zinc-100 transition"
            aria-label="Close Sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="portal-sidebar-scroll flex-1 overflow-y-auto px-3 py-4">
        <p className="px-2.5 pb-2 text-[11px] font-medium text-zinc-400">Workspace</p>
        <div className="space-y-0.5">
          {primaryItems.map((item) => {
            const Icon = item.icon;
            const isActive = isItemActive(item.href);
            return (
              <Link
                key={item.label}
                href={item.href}
                scroll={false}
                onClick={onCloseMobile}
                className={cn(
                  "group relative flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13.5px] transition-colors duration-150",
                  isActive
                    ? "bg-zinc-100 text-zinc-950 font-medium"
                    : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
                )}
              >
                {isActive && (
                  <span className="absolute -left-3 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-[#800F35]" />
                )}
                <Icon
                  className={cn(
                    "w-[18px] h-[18px] shrink-0",
                    isActive ? "text-[#800F35]" : "text-zinc-400 group-hover:text-zinc-600"
                  )}
                />
                <span className="flex-1 truncate">{item.label}</span>
                {item.confidential && (
                  <Lock className="w-3.5 h-3.5 text-zinc-400" aria-label="Confidential" />
                )}
              </Link>
            );
          })}
        </div>

        {externalItems.length > 0 && (
          <>
            <p className="px-2.5 pt-6 pb-2 text-[11px] font-medium text-zinc-400">Links</p>
            <div className="space-y-0.5">
              {externalItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    onClick={onCloseMobile}
                    className="group flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13.5px] text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 transition-colors"
                  >
                    <Icon className="w-[18px] h-[18px] shrink-0 text-zinc-400 group-hover:text-zinc-600" />
                    <span className="flex-1 truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </nav>

      {/* User */}
      <div className="p-3 shrink-0 border-t border-zinc-100">
        <div className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-zinc-50 transition-colors">
          <div className="w-9 h-9 rounded-full bg-[#800F35] text-white flex items-center justify-center font-semibold text-sm uppercase shrink-0">
            {user.name.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-medium text-zinc-900 truncate">{user.name}</p>
            <p className="text-[11px] text-zinc-500 truncate">{designationDisplay}</p>
          </div>
          <button
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
            className="p-2 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Pinned Sidebar */}
      <aside className="hidden md:flex w-64 h-full shrink-0 flex-col z-40">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-in Drawer with Backdrop */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-zinc-950/40 backdrop-blur-[2px] transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="fixed inset-y-0 left-0 w-72 max-w-[85vw] h-full z-50 shadow-2xl animate-in slide-in-from-left duration-200">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
