"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { getDesignationDisplayName } from "@/lib/authorization";
import { API_BASE } from "@/lib/api";
import { DepartmentSwitcher } from "./DepartmentSwitcher";
import {
  Search,
  Bell,
  CheckCircle2,
  Menu,
  X,
  ArrowRight,
  LayoutDashboard,
  CheckSquare,
  Users,
  DollarSign,
  Award,
  ScrollText,
  Calendar,
  FileText,
  Briefcase,
  Check,
  Image as ImageIcon,
} from "lucide-react";

interface HeaderProps {
  onOpenMobileSidebar?: () => void;
}

interface SearchShortcut {
  title: string;
  category: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: string[];
}

const SEARCH_SHORTCUTS: SearchShortcut[] = [
  { title: "Executive Overview", category: "Administration", href: "/portal/super-admin", icon: LayoutDashboard, roles: ["super_admin"] },
  { title: "User Directory", category: "Administration", href: "/portal/super-admin?tab=users", icon: Users, roles: ["super_admin"] },
  { title: "Organization Tasks", category: "Administration", href: "/portal/super-admin?tab=tasks", icon: CheckSquare, roles: ["super_admin"] },
  { title: "Confidential Grading", category: "Administration", href: "/portal/super-admin?tab=assessments", icon: Award, roles: ["super_admin"] },
  { title: "System Audit Logs", category: "Administration", href: "/portal/super-admin?tab=audit", icon: ScrollText, roles: ["super_admin"] },
  { title: "HR Dashboard", category: "Human Resources", href: "/portal/hr", icon: LayoutDashboard, roles: ["hr", "super_admin"] },
  { title: "Candidate Pipeline", category: "Human Resources", href: "/portal/hr?tab=recruitment", icon: Users, roles: ["hr", "super_admin"] },
  { title: "Recruitment Campaigns", category: "Human Resources", href: "/portal/hr?tab=campaigns", icon: Briefcase, roles: ["hr", "super_admin"] },
  { title: "Staff Directory", category: "Human Resources", href: "/portal/hr?tab=employees", icon: Users, roles: ["hr", "super_admin"] },
  { title: "Leave Approvals", category: "Human Resources", href: "/portal/hr?tab=leaves", icon: Calendar, roles: ["hr", "super_admin"] },
  { title: "Finance & Accounts", category: "Finance", href: "/portal/finance", icon: DollarSign, roles: ["finance", "super_admin"] },
  { title: "Income & Donations", category: "Finance", href: "/portal/finance?tab=income", icon: DollarSign, roles: ["finance", "super_admin"] },
  { title: "Expense Claims", category: "Finance", href: "/portal/finance?tab=expenses", icon: CheckSquare, roles: ["finance", "super_admin"] },
  { title: "Department Budgets", category: "Finance", href: "/portal/finance?tab=budgets", icon: DollarSign, roles: ["finance", "super_admin"] },
  { title: "Developer Console", category: "Engineering", href: "/portal/developer", icon: LayoutDashboard, roles: ["developer"] },
  { title: "System Observability Telemetry", category: "Engineering", href: "/portal/developer?tab=diagnostics", icon: ScrollText, roles: ["developer"] },
  { title: "Audited User Impersonation", category: "Engineering", href: "/portal/developer?tab=impersonate", icon: Users, roles: ["developer"] },
  { title: "Department Workspace", category: "Department", href: "/portal/department", icon: LayoutDashboard },
  { title: "Media Department Portal", category: "Department", href: "/portal/media", icon: ImageIcon },
  { title: "Media Bank / Creative Assets", category: "Department", href: "/portal/media?tab=gallery", icon: ImageIcon },
  { title: "Department Tasks", category: "Department", href: "/portal/department?tab=tasks", icon: CheckSquare },
  { title: "Team Members", category: "Department", href: "/portal/department?tab=members", icon: Users },
  { title: "Review Submissions", category: "Department", href: "/portal/department?tab=submissions", icon: FileText },
  { title: "My Workspace", category: "Member Workspace", href: "/portal/member", icon: LayoutDashboard },
  { title: "Assigned Deliverables", category: "Member Workspace", href: "/portal/member?tab=tasks", icon: CheckSquare },
  { title: "Request Leave of Absence", category: "Member Workspace", href: "/portal/member?tab=leaves", icon: Calendar },
];

export function PortalHeader({ onOpenMobileSidebar }: HeaderProps) {
  const { user } = useAuth();
  const router = useRouter();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [showDropdown, setShowDropdown] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [activeSearchIndex, setActiveSearchIndex] = useState<number>(0);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const notificationContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch(`${API_BASE}/notifications`, {
        method: "GET",
        headers: { "X-Requested-With": "XMLHttpRequest" },
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.notifications) {
          setNotifications(data.notifications);
          setUnreadCount(data.unreadCount ?? data.notifications.filter((n: any) => !n.read).length);
        }
      }
    } catch {}
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [user, fetchNotifications]);

  // Click outside listener
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchOpen(false);
      }
      if (notificationContainerRef.current && !notificationContainerRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const markAllRead = async () => {
    try {
      await fetch(`${API_BASE}/notifications/read-all`, {
        method: "PATCH",
        headers: { "X-Requested-With": "XMLHttpRequest" },
        credentials: "include",
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {}
  };

  const markSingleRead = async (id: string, link?: string) => {
    try {
      await fetch(`${API_BASE}/notifications/${id}/read`, {
        method: "PATCH",
        headers: { "X-Requested-With": "XMLHttpRequest" },
        credentials: "include",
      });
      setNotifications((prev) =>
        prev.map((n) => (n._id === id || n.id === id ? { ...n, read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      if (link) {
        setShowDropdown(false);
        router.push(link);
      }
    } catch {}
  };

  // Filter searchable items
  const filteredShortcuts = SEARCH_SHORTCUTS.filter((s) => {
    if (s.roles && user?.role && !s.roles.includes(user.role)) return false;
    if (!searchTerm.trim()) return true;
    const query = searchTerm.toLowerCase();
    return s.title.toLowerCase().includes(query) || s.category.toLowerCase().includes(query);
  }).slice(0, 8);

  const handleSelectShortcut = (href: string) => {
    router.push(href);
    setIsSearchOpen(false);
    setSearchTerm("");
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveSearchIndex((prev) => (prev + 1) % (filteredShortcuts.length || 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveSearchIndex((prev) => (prev <= 0 ? filteredShortcuts.length - 1 : prev - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filteredShortcuts[activeSearchIndex]) {
        handleSelectShortcut(filteredShortcuts[activeSearchIndex].href);
      }
    } else if (e.key === "Escape") {
      setIsSearchOpen(false);
    }
  };

  const designationDisplay = getDesignationDisplayName(user?.designation, user?.role);

  // Cmd/Ctrl + K focuses search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="h-16 bg-white/80 backdrop-blur-xl border-b border-zinc-200/80 px-3 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30 shrink-0">
      {/* Left: menu + search */}
      <div className="flex items-center gap-2 sm:gap-3 flex-1 max-w-md min-w-0" ref={searchContainerRef}>
        {onOpenMobileSidebar && (
          <button
            onClick={onOpenMobileSidebar}
            className="md:hidden p-2 -ml-1 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition"
            aria-label="Open Navigation Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <div className="relative w-full">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Search…"
            value={searchTerm}
            onFocus={() => setIsSearchOpen(true)}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setIsSearchOpen(true);
              setActiveSearchIndex(0);
            }}
            onKeyDown={handleSearchKeyDown}
            className="portal-header-search w-full h-9 pl-9 pr-14 text-sm bg-zinc-100/70 border border-transparent rounded-lg text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:bg-white focus:border-zinc-300 focus:ring-4 focus:ring-zinc-900/5 transition"
          />
          {searchTerm ? (
            <button
              onClick={() => {
                setSearchTerm("");
                setIsSearchOpen(false);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd className="hidden sm:flex absolute right-2 top-1/2 -translate-y-1/2 items-center gap-0.5 px-1.5 h-5 rounded border border-zinc-200 bg-white text-[10px] font-medium text-zinc-400">
              Ctrl K
            </kbd>
          )}

          {isSearchOpen && (
            <div className="absolute left-0 mt-2 w-[calc(100vw-1.5rem)] sm:w-[26rem] max-w-[26rem] bg-white rounded-xl shadow-xl shadow-zinc-900/10 border border-zinc-200 p-1.5 z-50">
              <p className="px-2.5 pt-1.5 pb-1 text-[11px] font-medium text-zinc-400">Jump to</p>
              <div className="max-h-80 overflow-y-auto">
                {filteredShortcuts.length === 0 ? (
                  <div className="p-6 text-center text-sm text-zinc-400">
                    No results for &ldquo;{searchTerm}&rdquo;
                  </div>
                ) : (
                  filteredShortcuts.map((s, idx) => {
                    const Icon = s.icon;
                    const isSelected = idx === activeSearchIndex;
                    return (
                      <button
                        key={s.title}
                        type="button"
                        onClick={() => handleSelectShortcut(s.href)}
                        onMouseEnter={() => setActiveSearchIndex(idx)}
                        className={`w-full px-2.5 py-2 rounded-lg text-left flex items-center gap-3 transition-colors ${
                          isSelected ? "bg-zinc-100" : ""
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${isSelected ? "text-zinc-900" : "text-zinc-400"}`} />
                        <span className="flex-1 min-w-0 text-sm text-zinc-800 truncate">{s.title}</span>
                        <span className="text-[11px] text-zinc-400 shrink-0">{s.category}</span>
                        {isSelected && <ArrowRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        {user?.department && (
          <span className="hidden xl:inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md border border-zinc-200 text-xs font-medium text-zinc-600">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            {user.department}
          </span>
        )}

        <DepartmentSwitcher />

        {/* Notifications */}
        <div className="relative" ref={notificationContainerRef}>
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            className="relative p-2 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition"
            title="Notifications"
            aria-label="View notifications"
          >
            <Bell className="w-[18px] h-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 bg-[#800F35] text-white text-[10px] font-semibold rounded-full flex items-center justify-center ring-2 ring-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {showDropdown && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 max-w-[calc(100vw-1.5rem)] bg-white rounded-xl shadow-xl shadow-zinc-900/10 border border-zinc-200 z-50 overflow-hidden">
              <div className="px-4 h-12 border-b border-zinc-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-zinc-900">Notifications</span>
                  {unreadCount > 0 && (
                    <span className="px-1.5 h-5 inline-flex items-center rounded-md text-[11px] bg-zinc-100 text-zinc-600 font-medium">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="text-xs text-zinc-500 hover:text-zinc-900 font-medium flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="py-10 text-center">
                    <CheckCircle2 className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
                    <p className="text-sm text-zinc-500">You&apos;re all caught up</p>
                  </div>
                ) : (
                  notifications.map((n) => {
                    const notifId = n._id || n.id;
                    const isRead = Boolean(n.read || n.isRead);
                    return (
                      <div
                        key={notifId}
                        onClick={() => markSingleRead(notifId, n.link)}
                        className="px-4 py-3 flex gap-3 hover:bg-zinc-50 transition cursor-pointer border-b border-zinc-100 last:border-0"
                      >
                        <span
                          className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${isRead ? "bg-transparent" : "bg-[#800F35]"}`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className={`text-sm ${isRead ? "text-zinc-600" : "text-zinc-900 font-medium"}`}>{n.title}</p>
                          <p className="text-xs text-zinc-500 mt-0.5 line-clamp-2">{n.message}</p>
                          <span className="text-[11px] text-zinc-400 mt-1 block">
                            {n.createdAt ? new Date(n.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* User */}
        <div className="flex items-center gap-2.5 pl-2 sm:pl-3 ml-1 sm:border-l border-zinc-200">
          <div className="w-8 h-8 rounded-full bg-[#800F35] text-white flex items-center justify-center text-[13px] font-semibold uppercase shrink-0">
            {user?.name?.charAt(0) || "U"}
          </div>
          <div className="hidden sm:block text-left max-w-[140px] lg:max-w-[180px]">
            <p className="text-[13px] font-medium text-zinc-900 leading-tight truncate">{user?.name}</p>
            <p className="text-[11px] text-zinc-500 leading-tight truncate">{designationDisplay}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
