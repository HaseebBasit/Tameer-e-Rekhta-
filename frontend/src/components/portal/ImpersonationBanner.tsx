"use client";

import React, { useEffect, useState } from "react";
import { Eye, LogOut } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

/** Shown across the portal while a developer is inside another user's account. */
export function ImpersonationBanner() {
  const { impersonation, stopImpersonation } = useAuth();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!impersonation) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [impersonation]);

  if (!impersonation) return null;
  const left = Math.max(0, impersonation.expiresAt - now);
  const mm = Math.floor(left / 60000);
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");

  return (
    <div className="bg-amber-400 text-amber-950 px-4 py-2 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <Eye className="w-4 h-4 shrink-0" />
        <span className="truncate">
          Viewing as <strong>{impersonation.targetName}</strong> ({impersonation.targetEmail}) — developer access by{" "}
          {impersonation.actorName}. Everything you do is recorded under both names.
        </span>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <span className="font-mono font-semibold">
          {mm}:{ss} left
        </span>
        <button
          onClick={stopImpersonation}
          className="px-3 py-1 rounded-md bg-amber-950 text-amber-50 font-semibold flex items-center gap-1.5 hover:bg-black"
        >
          <LogOut className="w-3.5 h-3.5" /> Exit
        </button>
      </div>
    </div>
  );
}
