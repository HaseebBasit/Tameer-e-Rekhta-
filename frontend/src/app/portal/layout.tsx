"use client";

import React, { useState, useEffect } from "react";
import { ImpersonationBanner } from "@/components/portal/ImpersonationBanner";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { PortalSidebar } from "@/components/portal/PortalSidebar";
import { PortalHeader } from "@/components/portal/PortalHeader";
import { EmergencyAccessBanner } from "@/components/portal/EmergencyAccessBanner";
import { PortalUIProvider } from "@/components/portal/PortalUI";

const PUBLIC_PORTAL_ROUTES = [
  "/portal/login",
  "/portal/forgot-password",
  "/portal/reset-password",
  "/portal/activate",
  "/portal/unauthorized",
];

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, impersonation } = useAuth();

  // A developer outside an impersonation session (e.g. after refresh or expiry) belongs on the console,
  // not on another role's page where every request would be refused.
  useEffect(() => {
    if (!loading && user?.role === "developer" && !impersonation && pathname && !pathname.startsWith("/portal/developer") && !pathname.startsWith("/portal/login")) {
      router.replace("/portal/developer?tab=impersonate");
    }
  }, [loading, user, impersonation, pathname, router]);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const isPublicAuthPage = PUBLIC_PORTAL_ROUTES.includes(pathname);

  // Authentication check for protected portal pages
  useEffect(() => {
    if (!loading && !user && !isPublicAuthPage) {
      router.push("/portal/login");
    }
  }, [user, loading, isPublicAuthPage, router]);

  // If visiting a public auth page (login, forgot-password, etc.), render directly
  if (isPublicAuthPage) {
    return <PortalUIProvider>{children}</PortalUIProvider>;
  }

  // Loading state while checking auth
  if (loading) {
    return (
      <div className="min-h-screen portal-shell flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-zinc-200 border-t-zinc-900 rounded-full animate-spin"></div>
          <p className="text-sm text-zinc-500">Loading portal…</p>
        </div>
      </div>
    );
  }

  // Fallback if not authenticated
  if (!user) {
    return null;
  }

  return (
    <PortalUIProvider>
    <div className="h-screen h-[100dvh] flex overflow-hidden portal-shell">
      {/* Pinned Desktop Sidebar & Mobile Slide-in Drawer */}
      <PortalSidebar
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Main Content Area with Header and Scrollable Content */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
        <EmergencyAccessBanner />
        <ImpersonationBanner />
        <PortalHeader onOpenMobileSidebar={() => setMobileSidebarOpen(true)} />
        <main className="portal-main portal-scroll flex-1 p-3 sm:p-5 md:p-6 lg:p-8 overflow-y-auto overflow-x-hidden min-h-0">
          <div className="w-full max-w-[1400px] mx-auto">{children}</div>
        </main>
      </div>
    </div>
    </PortalUIProvider>
  );
}
