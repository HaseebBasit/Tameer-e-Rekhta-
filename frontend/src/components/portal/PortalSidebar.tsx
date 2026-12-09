"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { getDesignationDisplayName } from "@/lib/authorization";
import {
  LayoutDashboard,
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
  PiggyBank,
  Image as ImageIcon,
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
        { label: "Confidential Grading", href: "/portal/super-admin?tab=assessments", icon: Award, confidential: true },
        { label: "System Audit Logs", href: "/portal/super-admin?tab=audit", icon: ScrollText },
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
        { label: "Leave Management", href: "/portal/hr?tab=leaves", icon: Calendar },
        { label: "Export HR Data", href: "/portal/hr?tab=export", icon: Download },
        { label: "Media Bank", href: "/portal/media", icon: ImageIcon },
        { label: "Announcements", href: "/portal/hr?tab=announcements", icon: Megaphone },
        { label: "Public Website", href: "/", icon: ExternalLink, isExternal: true },
      ];
    }

    if (isFinance) {
      return [
        { label: "Finance Overview", href: "/portal/finance", icon: LayoutDashboard },
        { label: "Income & Donations", href: "/portal/finance?tab=income", icon: Receipt },
        { label: "Expense Claims", href: "/portal/finance?tab=expenses", icon: CreditCard },
        { label: "Department Budgets", href: "/portal/finance?tab=budgets", icon: PiggyBank },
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
        { label: "Team Members", href: `${baseOverviewHref}?tab=members`, icon: Users },
        { label: "Review Submissions", href: `${baseOverviewHref}?tab=submissions`, icon: ClipboardList },
        { label: "Department Leaves", href: `${baseOverviewHref}?tab=leaves`, icon: Calendar },
        { label: "Blind Assessment", href: `${baseOverviewHref}?tab=assessment`, icon: Award, confidential: true },
        { label: "Media Bank", href: "/portal/media?tab=gallery", icon: ImageIcon },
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
      { label: "Media Bank", href: "/portal/media", icon: ImageIcon },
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
    if (isSuperAdmin) return "Super Admin";
    if (isHR) return "HR Portal";
    if (isFinance) return "Finance Officer";
    if (isDeptLead) return `${user.department || "Dept"} Head`;
    return "Member";
  })();

  const designationDisplay = getDesignationDisplayName(user.designation, user.role);

  const handleLogout = async () => {
    if (confirm("Are you sure you want to end your portal session?")) {
      await logout();
    }
  };

  const sidebarContent = (
    <div className="relative flex flex-col h-full bg-gradient-to-b from-[#141B2D] via-[#151C2F] to-[#10162A] text-white border-r border-white/5 select-none overflow-hidden">
      {/* Soft burgundy glow + gold hairline */}
      <div className="pointer-events-none absolute -top-24 -left-20 w-72 h-72 rounded-full bg-[#800F35]/25 blur-3xl" />
      <div className="pointer-events-none absolute top-0 right-0 h-full w-px bg-gradient-to-b from-[#D7A84B]/40 via-transparent to-transparent" />

      {/* Brand & Calligraphy Logo Header */}
      <div className="relative px-5 pt-6 pb-5 flex flex-col items-center text-center shrink-0">
        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="md:hidden absolute top-3 right-3 p-2 text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition active:scale-95"
            aria-label="Close Sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-white/10 p-1 ring-1 ring-[#D7A84B]/50 shadow-lg shadow-black/30 flex items-center justify-center">
            <Image
              src="/images/logo-mark.png"
              alt="Ta'meer-e-Rekhta Logo"
              width={32}
              height={32}
              className="object-contain"
            />
          </div>
          <div className="font-urdu text-[26px] font-bold text-white leading-[1.9] drop-shadow-[0_2px_8px_rgba(215,168,75,0.25)]">
            تعمیرِ ریختہ
          </div>
        </div>
        <div className="font-serif text-[15px] tracking-wide text-[#E9D3A1] -mt-1">
          Tameer-e-Rekhta
        </div>
        <div className="mt-1 text-[9.5px] text-slate-400 uppercase tracking-[0.22em] font-medium">
          Literature • Culture • Community
        </div>

        {/* Role Pill */}
        <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#800F35]/90 text-white ring-1 ring-[#D7A84B]/40 shadow-md shadow-[#800F35]/30">
          <span className="w-1.5 h-1.5 rounded-full bg-[#D7A84B]"></span>
          <span>{roleDisplayName}</span>
        </div>
      </div>

      <div className="relative mx-5 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent shrink-0" />

      {/* Navigation Links */}
      <nav className="portal-sidebar-scroll relative flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          Navigation
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = isItemActive(item.href);

          if (item.isExternal) {
            return (
              <Link
                key={item.label}
                href={item.href}
                target="_blank"
                onClick={onCloseMobile}
                className="group flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium text-slate-300 hover:bg-white/[0.06] hover:text-white transition-all duration-150"
              >
                <span className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/[0.04] group-hover:bg-white/10 transition">
                  <Icon className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-[#D7A84B]" />
                </span>
                <span className="flex-1 truncate">{item.label}</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-50" />
              </Link>
            );
          }

          return (
            <Link
              key={item.label}
              href={item.href}
              scroll={false}
              onClick={onCloseMobile}
              className={cn(
                "group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-150",
                isActive
                  ? "bg-gradient-to-r from-[#8E1240] to-[#6A0C2C] text-white shadow-lg shadow-[#800F35]/35 font-semibold"
                  : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
              )}
            >
              {isActive && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 -ml-3 h-6 w-1 rounded-r-full bg-[#D7A84B]" />
              )}
              <span
                className={cn(
                  "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition",
                  isActive ? "bg-white/15" : "bg-white/[0.04] group-hover:bg-white/10"
                )}
              >
                <Icon
                  className={cn(
                    "w-4 h-4 transition-transform duration-150 group-hover:scale-110",
                    isActive ? "text-[#F3D48E]" : "text-slate-400 group-hover:text-[#D7A84B]"
                  )}
                />
              </span>
              <span className="flex-1 truncate">{item.label}</span>
              {item.confidential && (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-[#D7A84B]/15 text-[#E9C77E] ring-1 ring-[#D7A84B]/30">
                  LOCKED
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* User Profile Card at bottom */}
      <div className="relative p-3 shrink-0">
        <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-white/[0.05] ring-1 ring-white/10 backdrop-blur">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#A3164A] to-[#600B27] text-white ring-2 ring-[#D7A84B]/70 flex items-center justify-center font-bold text-sm uppercase shadow-md shrink-0">
            {user.name.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold text-white truncate">{user.name}</p>
            <p className="text-[10.5px] text-slate-400 truncate">{designationDisplay}</p>
          </div>
          <Link
            href="/"
            target="_blank"
            title="Public Website"
            className="p-1.5 text-slate-400 hover:text-[#D7A84B] hover:bg-white/10 rounded-lg transition"
          >
            <ExternalLink className="w-4 h-4" />
          </Link>
          <button
            onClick={handleLogout}
            title="Sign Out Session"
            className="p-1.5 text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 rounded-lg transition"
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
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity"
            onClick={onCloseMobile}
          />
          {/* Drawer */}
          <div className="fixed inset-y-0 left-0 w-72 max-w-[85vw] h-full z-50 shadow-2xl animate-in slide-in-from-left duration-200">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
