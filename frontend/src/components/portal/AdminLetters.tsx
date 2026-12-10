"use client";

/** Super Admin oversight: every department's private letters, filterable by department. Read-only. */

import React, { useCallback, useEffect, useState } from "react";
import { Mail, RefreshCw, Lock } from "lucide-react";
import { fetchWithAuth } from "@/lib/api";
import { usePortalUI, SidePanel, EmptyState, readApi } from "@/components/portal/PortalUI";

interface Letter {
  _id: string;
  fromName: string;
  fromDesignation?: string | null;
  department: string;
  toName: string;
  subject: string;
  body?: string;
  readAt?: string | null;
  createdAt: string;
}

const when = (d: string) =>
  new Date(d).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
const desig = (d?: string | null) => (d ? d.replace(/_/g, " ") : "");

export function AdminLetters({ initialDepartment = "" }: { initialDepartment?: string }) {
  const { notify } = usePortalUI();
  const [department, setDepartment] = useState(initialDepartment);
  const [letters, setLetters] = useState<Letter[]>([]);
  const [departments, setDepartments] = useState<{ department: string; count: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<Letter | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = department ? `?department=${encodeURIComponent(department)}` : "";
      const { ok, data, error } = await readApi(await fetchWithAuth(`/letters/all${q}`));
      if (!ok) return notify(error, "error");
      setLetters(data.letters || []);
      setDepartments(data.departments || []);
    } catch {
      notify("Could not load letters.", "error");
    } finally {
      setLoading(false);
    }
  }, [department, notify]);

  useEffect(() => {
    load();
  }, [load]);

  const openLetter = async (id: string) => {
    const { ok, data, error } = await readApi(await fetchWithAuth(`/letters/${id}`));
    if (!ok) return notify(error, "error");
    setOpen(data.letter);
  };

  const total = departments.reduce((n, d) => n + d.count, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[{ department: "", count: total }, ...departments].map((d) => (
            <button
              key={d.department || "all"}
              onClick={() => setDepartment(d.department)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                department === d.department ? "bg-[#800F35] text-white border-[#800F35]" : "bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50"
              }`}
            >
              {d.department || "All departments"} {d.count}
            </button>
          ))}
        </div>
        <button onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 bg-white text-zinc-700 flex items-center gap-1.5">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
        {loading && letters.length === 0 ? (
          <div className="py-16 text-center text-sm text-zinc-500">Loading letters…</div>
        ) : letters.length === 0 ? (
          <EmptyState icon={Mail} title="No letters yet." description="Letters written by department heads to their members appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="text-left font-semibold px-4 py-3">Department</th>
                  <th className="text-left font-semibold px-4 py-3">From</th>
                  <th className="text-left font-semibold px-4 py-3">To</th>
                  <th className="text-left font-semibold px-4 py-3">Subject</th>
                  <th className="text-left font-semibold px-4 py-3">Sent</th>
                  <th className="text-left font-semibold px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {letters.map((l) => (
                  <tr key={l._id} onClick={() => openLetter(l._id)} className="hover:bg-zinc-50 cursor-pointer">
                    <td className="px-4 py-3 text-zinc-700">{l.department}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-zinc-900">{l.fromName}</div>
                      {l.fromDesignation && <div className="text-xs text-zinc-500 capitalize">{desig(l.fromDesignation)}</div>}
                    </td>
                    <td className="px-4 py-3 text-zinc-800">{l.toName}</td>
                    <td className="px-4 py-3 text-zinc-800 max-w-xs truncate">{l.subject}</td>
                    <td className="px-4 py-3 text-xs text-zinc-500 whitespace-nowrap">{when(l.createdAt)}</td>
                    <td className="px-4 py-3">
                      <span className={`text-[11px] px-2 py-0.5 rounded-full ${l.readAt ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-600"}`}>
                        {l.readAt ? "Read" : "Not read yet"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <SidePanel
        open={Boolean(open)}
        onClose={() => setOpen(null)}
        title={open?.subject || ""}
        subtitle={open ? `${open.fromName} → ${open.toName} · ${open.department}` : ""}
      >
        {open && (
          <div className="space-y-4">
            <p className="text-xs text-zinc-500 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" /> Private letter · sent {when(open.createdAt)}
              {open.readAt ? ` · read ${when(open.readAt)}` : " · not read yet"}
            </p>
            <div className="rounded-xl border border-zinc-200 bg-[#FFFDF8] p-5 sm:p-6 text-[15px] leading-7 text-zinc-800 whitespace-pre-wrap">
              {open.body}
              <p className="mt-6 text-sm text-zinc-600">
                — {open.fromName}
                {open.fromDesignation ? `, ${desig(open.fromDesignation)}` : ""}
              </p>
            </div>
            <p className="text-xs text-zinc-400">Opening a letter here is recorded in the audit log.</p>
          </div>
        )}
      </SidePanel>
    </div>
  );
}
