"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Building2, ChevronRight, Eye, Loader2, Users } from "lucide-react";
import { fetchWithAuth } from "@/lib/api";
import { getDesignationDisplayName } from "@/lib/authorization";
import { EmptyState, SidePanel, StatusPill } from "@/components/portal/PortalUI";

type DeptSummary = { name: string; code: string; memberCount: number; activeTasksCount: number; completedTasksCount: number };
type Member = { id: string; name: string; email: string; designation?: string; status: string; isPrimary: boolean };
type TaskRow = { _id: string; title: string; status: string; priority?: string; assignedMemberName?: string; dueDate?: string };
type LeaveRow = { _id: string; memberName: string; leaveType?: string; startDate?: string; endDate?: string; status: string };
type Detail = {
  department: { name: string; code: string; description: string; leadName: string };
  leadership: Member[];
  members: Member[];
  memberStats: { total: number; active: number; pending: number };
  tasks: TaskRow[];
  taskStats: { total: number; active: number; inReview: number; completed: number };
  leaves: LeaveRow[];
};

const fmt = (d?: string) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "—");

/** Read-only view of every department, for HR leadership. Nothing here can be changed. */
export function OrgDepartmentsView() {
  const [list, setList] = useState<DeptSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openCode, setOpenCode] = useState<string | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [member, setMember] = useState<Member | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetchWithAuth("/super-admin/departments");
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Could not load departments.");
        setList((data.departments || []).filter((d: DeptSummary) => d.code !== "HR"));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load departments.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const openDept = useCallback(async (code: string) => {
    setOpenCode(code);
    setDetail(null);
    setDetailLoading(true);
    try {
      const res = await fetchWithAuth(`/super-admin/departments/${encodeURIComponent(code)}`);
      const data = await res.json().catch(() => ({}));
      if (res.ok) setDetail(data);
      else setError(data.error || "Could not load that department.");
    } finally {
      setDetailLoading(false);
    }
  }, []);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-gray-500 py-10 justify-center">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading departments…
      </div>
    );
  }
  if (error && !openCode) return <EmptyState icon={Building2} title="Departments unavailable" description={error} />;

  if (openCode) {
    return (
      <div className="space-y-5">
        <button onClick={() => { setOpenCode(null); setDetail(null); }} className="text-sm text-[#7a1f2e] font-semibold hover:underline">
          ← All departments
        </button>
        {detailLoading || !detail ? (
          <div className="flex items-center gap-2 text-sm text-gray-500 py-10 justify-center">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading…
          </div>
        ) : (
          <>
            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">{detail.department.name}</h2>
                  <p className="text-sm text-gray-500">{detail.department.description || "No description"} · Lead: {detail.department.leadName}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-gray-100 text-gray-700">
                  <Eye className="w-3.5 h-3.5" /> Read-only
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
                {[
                  ["Members", detail.memberStats.total],
                  ["Active tasks", detail.taskStats.active],
                  ["In review", detail.taskStats.inReview],
                  ["Completed", detail.taskStats.completed],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-lg bg-gray-50 p-3">
                    <p className="text-xs text-gray-500">{k}</p>
                    <p className="text-xl font-bold text-gray-900">{v}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
              <h3 className="px-5 py-3 font-semibold text-gray-900 border-b border-gray-100">Members</h3>
              {detail.members.length === 0 ? (
                <p className="px-5 py-4 text-sm text-gray-500">No members.</p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {detail.members.map((m) => (
                    <li key={m.id}>
                      <button onClick={() => setMember(m)} className="w-full text-left px-5 py-3 flex items-center justify-between hover:bg-gray-50">
                        <span>
                          <span className="font-medium text-gray-900">{m.name}</span>
                          <span className="text-xs text-gray-500 ml-2">{getDesignationDisplayName(m.designation || "") || "Member"}</span>
                        </span>
                        <StatusPill status={m.status} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
              <h3 className="px-5 py-3 font-semibold text-gray-900 border-b border-gray-100">Recent tasks</h3>
              {detail.tasks.length === 0 ? (
                <p className="px-5 py-4 text-sm text-gray-500">No tasks.</p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {detail.tasks.map((t) => (
                    <li key={t._id} className="px-5 py-3 flex items-center justify-between gap-3 text-sm">
                      <span className="min-w-0">
                        <span className="font-medium text-gray-900 block truncate">{t.title}</span>
                        <span className="text-xs text-gray-500">{t.assignedMemberName || "Unassigned"} · due {fmt(t.dueDate)}</span>
                      </span>
                      <StatusPill status={t.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
              <h3 className="px-5 py-3 font-semibold text-gray-900 border-b border-gray-100">Recent leaves</h3>
              {detail.leaves.length === 0 ? (
                <p className="px-5 py-4 text-sm text-gray-500">No leave requests.</p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {detail.leaves.map((l) => (
                    <li key={l._id} className="px-5 py-3 flex items-center justify-between gap-3 text-sm">
                      <span>
                        <span className="font-medium text-gray-900">{l.memberName}</span>
                        <span className="text-xs text-gray-500 ml-2">{l.leaveType} · {fmt(l.startDate)} – {fmt(l.endDate)}</span>
                      </span>
                      <StatusPill status={l.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}

        <SidePanel open={!!member} onClose={() => setMember(null)} title={member?.name || ""} subtitle={member?.email}>
          {member && (
            <dl className="space-y-3 text-sm">
              <div><dt className="text-gray-500">Designation</dt><dd className="font-medium">{getDesignationDisplayName(member.designation || "") || "Member"}</dd></div>
              <div><dt className="text-gray-500">Status</dt><dd><StatusPill status={member.status} /></dd></div>
              <div><dt className="text-gray-500">Department</dt><dd className="font-medium">{detail?.department.name}{member.isPrimary ? "" : " (additional)"}</dd></div>
              <p className="text-xs text-gray-500 pt-2">Read-only. To write to this member, use Letters.</p>
            </dl>
          )}
        </SidePanel>
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {list.map((d) => (
        <button key={d.code} onClick={() => openDept(d.code)} className="text-left rounded-xl border border-gray-200 bg-white p-4 hover:border-[#7a1f2e]/40 hover:shadow-sm transition">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-gray-900">{d.name}</span>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </div>
          <p className="text-xs text-gray-500 mt-2 flex items-center gap-3">
            <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {d.memberCount} members</span>
            <span>{d.activeTasksCount} active tasks</span>
          </p>
        </button>
      ))}
    </div>
  );
}
