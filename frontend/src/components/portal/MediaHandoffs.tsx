"use client";

/**
 * Media Requests queue (Media portal) and Media Handoffs board (other departments).
 *
 * Flow: a member submits a deliverable on a task flagged "needs media" (or a department lead
 * forwards it) → it lands here for the Media team → Media claims it and either
 *   • returns it to the member for a fix / re-record (the department head is informed),
 *   • escalates it straight to the department head for a decision, or
 *   • marks production complete (the head then gives final approval).
 */

import React, { useCallback, useEffect, useState } from "react";
import { Clapperboard, ExternalLink, RefreshCw, RotateCcw, ArrowUpRight, CheckCircle2, Hand, Send } from "lucide-react";
import { fetchWithAuth } from "@/lib/api";
import { usePortalUI, StatusPill, EmptyState, readApi } from "@/components/portal/PortalUI";

export interface HandoffTask {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  department: string;
  originalDepartment?: string;
  status: string;
  priority?: string;
  dueDate?: string;
  assignedTo?: string;
  assignedMemberName?: string;
  requiresMedia?: boolean;
  submissions?: Array<{
    version: number;
    submittedAt: string;
    notes?: string;
    submittedBy?: { name?: string };
    attachments?: Array<{ fileName: string; fileUrl: string }>;
  }>;
  submissionDetails?: { notes?: string; links?: string[] };
  mediaHandoff?: {
    status?: string | null;
    round?: number;
    forwardedBy?: { name?: string };
    forwardedAt?: string;
    forwardNote?: string;
    mediaAssignee?: { id?: string; name?: string };
    lastNote?: string;
    deliverableUrl?: string;
    updatedAt?: string;
    history?: Array<{ action: string; byName?: string; note?: string; at: string }>;
  };
}

const HANDOFF_LABEL: Record<string, string> = {
  pending: "Waiting for Media",
  in_production: "In production",
  returned_to_member: "Returned to member",
  escalated_to_head: "Sent to head",
  completed: "Media done",
};

function latestSubmission(t: HandoffTask) {
  const subs = t.submissions || [];
  return subs.length ? subs[subs.length - 1] : null;
}

function SubmissionLinks({ task }: { task: HandoffTask }) {
  const sub = latestSubmission(task);
  const links = [
    ...(sub?.attachments || []).filter((a) => a.fileUrl).map((a) => ({ label: a.fileName, url: a.fileUrl })),
    ...(task.submissionDetails?.links || []).filter(Boolean).map((l) => ({ label: l, url: l })),
  ];
  if (!sub && links.length === 0) return null;
  return (
    <div className="mt-3 rounded-lg bg-zinc-50 border border-zinc-100 p-3 text-xs space-y-1.5">
      {sub && (
        <div className="text-zinc-600">
          <span className="font-medium text-zinc-800">v{sub.version}</span> by {sub.submittedBy?.name || task.assignedMemberName || "member"} ·{" "}
          {new Date(sub.submittedAt).toLocaleDateString()}
          {sub.notes ? <p className="mt-1 text-zinc-700 whitespace-pre-wrap">“{sub.notes}”</p> : null}
        </div>
      )}
      {links.map((l, i) => (
        <a key={i} href={l.url} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-sky-700 hover:underline break-all">
          <ExternalLink className="w-3 h-3 shrink-0" /> {l.label}
        </a>
      ))}
    </div>
  );
}

function History({ task }: { task: HandoffTask }) {
  const items = task.mediaHandoff?.history || [];
  if (items.length === 0) return null;
  return (
    <details className="mt-3 text-xs">
      <summary className="cursor-pointer text-zinc-500 hover:text-zinc-800">History ({items.length})</summary>
      <ol className="mt-2 space-y-1.5 border-l-2 border-zinc-200 pl-3">
        {[...items].reverse().map((h, i) => (
          <li key={i}>
            <span className="font-medium text-zinc-800">{h.action.replace(/_/g, " ")}</span>
            <span className="text-zinc-400">
              {" "}
              · {h.byName} · {new Date(h.at).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
            </span>
            {h.note && <p className="text-zinc-600">{h.note}</p>}
          </li>
        ))}
      </ol>
    </details>
  );
}

/** Media team queue — used on /portal/media?tab=handoffs */
export function MediaRequestsQueue({ currentUserId }: { currentUserId?: string }) {
  const { notify, confirm } = usePortalUI();
  const [tasks, setTasks] = useState<HandoffTask[]>([]);
  const [isLead, setIsLead] = useState(false);
  const [scope, setScope] = useState<"active" | "all">("active");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { ok, data, error } = await readApi(await fetchWithAuth(`/tasks/media-queue${scope === "all" ? "?scope=all" : ""}`));
      if (!ok) {
        notify(error, "error");
        return;
      }
      setTasks(data.tasks || []);
      setIsLead(Boolean(data.isMediaLead));
    } catch {
      notify("Could not load media requests.", "error");
    } finally {
      setLoading(false);
    }
  }, [scope, notify]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (task: HandoffTask, action: "claim" | "return_to_member" | "escalate_to_head" | "complete") => {
    const id = (task._id || task.id) as string;
    const dept = task.originalDepartment || task.department;
    let note = "";
    let deliverableUrl = "";
    if (action === "return_to_member") {
      const r = await confirm({
        title: `Send "${task.title}" back to ${task.assignedMemberName || "the member"}?`,
        message: `They will be asked to fix or re-record it, and ${dept} leadership will be informed.`,
        confirmLabel: "Return to member",
        withNote: { label: "What needs to change?", placeholder: "e.g. Audio is unclear from 0:40 — please re-record that part.", required: true },
      });
      if (!r.confirmed) return;
      note = r.note;
    } else if (action === "escalate_to_head") {
      const r = await confirm({
        title: `Send "${task.title}" to the ${dept} head?`,
        message: "Use this when the head needs to decide (e.g. the content itself needs a change).",
        confirmLabel: "Send to head",
        withNote: { label: "Message for the head", required: true },
      });
      if (!r.confirmed) return;
      note = r.note;
    } else if (action === "complete") {
      const r = await confirm({
        title: `Mark "${task.title}" as produced?`,
        message: `${dept} leadership will be asked for final approval. Paste the final file / Drive link below.`,
        confirmLabel: "Mark complete",
        withNote: { label: "Final deliverable link (optional)", placeholder: "https://drive.google.com/…" },
      });
      if (!r.confirmed) return;
      const trimmed = r.note.trim();
      if (/^https?:\/\//i.test(trimmed)) deliverableUrl = trimmed;
      else note = trimmed;
    }
    setBusy(id + action);
    try {
      const { ok, data, error } = await readApi(
        await fetchWithAuth(`/tasks/${id}/media-action`, { method: "POST", body: JSON.stringify({ action, note, deliverableUrl }) })
      );
      if (!ok) return notify(error, "error");
      notify(data.message || "Updated.");
      load();
    } catch {
      notify("Network error.", "error");
    } finally {
      setBusy(null);
    }
  };

  const counts = {
    pending: tasks.filter((t) => t.mediaHandoff?.status === "pending").length,
    in_production: tasks.filter((t) => t.mediaHandoff?.status === "in_production").length,
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5">
          {(["active", "all"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setScope(s)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                scope === s ? "bg-[#800F35] text-white border-[#800F35]" : "bg-white text-zinc-600 border-zinc-200"
              }`}
            >
              {s === "active" ? `Open (${counts.pending + counts.in_production})` : "Everything"}
            </button>
          ))}
        </div>
        <button onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 bg-white text-zinc-700 flex items-center gap-1.5">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      {loading && tasks.length === 0 ? (
        <div className="py-16 text-center text-sm text-zinc-500">Loading media requests…</div>
      ) : tasks.length === 0 ? (
        <div className="bg-white rounded-2xl border border-zinc-200">
          <EmptyState
            icon={Clapperboard}
            title="No media requests right now."
            description="When another department's member submits work that needs media production, it appears here."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {tasks.map((t) => {
            const id = (t._id || t.id) as string;
            const h = t.mediaHandoff || {};
            const open = ["pending", "in_production"].includes(h.status || "");
            const mine = h.mediaAssignee?.id && h.mediaAssignee.id === currentUserId;
            const canAct = isLead || mine;
            return (
              <div key={id} className="bg-white rounded-2xl border border-zinc-200 p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      {t.originalDepartment || t.department}
                      {h.round && h.round > 1 ? ` · round ${h.round}` : ""}
                    </div>
                    <h3 className="text-sm font-semibold text-zinc-900 mt-0.5">{t.title}</h3>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      By {t.assignedMemberName || "member"}
                      {h.forwardedBy?.name ? ` · sent by ${h.forwardedBy.name}` : ""}
                      {t.dueDate ? ` · due ${new Date(t.dueDate).toLocaleDateString()}` : ""}
                    </p>
                  </div>
                  <StatusPill status={HANDOFF_LABEL[h.status || ""] ? (h.status as string) : "pending"} />
                </div>

                {t.description && <p className="text-xs text-zinc-600 mt-2 line-clamp-3">{t.description}</p>}
                {h.forwardNote && <p className="text-xs text-zinc-700 mt-2 bg-amber-50 border border-amber-100 rounded-lg p-2">{h.forwardNote}</p>}
                <SubmissionLinks task={t} />
                {h.mediaAssignee?.name && <p className="text-xs text-zinc-500 mt-2">Media: {h.mediaAssignee.name}</p>}
                {h.deliverableUrl && (
                  <a href={h.deliverableUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs text-emerald-700 hover:underline break-all">
                    <CheckCircle2 className="w-3 h-3" /> Final: {h.deliverableUrl}
                  </a>
                )}

                {open && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {h.status === "pending" && (
                      <button
                        onClick={() => act(t, "claim")}
                        disabled={busy === id + "claim"}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-zinc-900 text-white hover:bg-zinc-800 disabled:opacity-40 flex items-center gap-1.5"
                      >
                        <Hand className="w-3.5 h-3.5" /> I&apos;ll take it
                      </button>
                    )}
                    {canAct && (
                      <>
                        <button
                          onClick={() => act(t, "return_to_member")}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 flex items-center gap-1.5"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Fix / re-record
                        </button>
                        <button
                          onClick={() => act(t, "escalate_to_head")}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-zinc-800 border border-zinc-200 hover:bg-zinc-50 flex items-center gap-1.5"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" /> Send to head
                        </button>
                        <button
                          onClick={() => act(t, "complete")}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Done
                        </button>
                      </>
                    )}
                    {!canAct && h.status === "in_production" && (
                      <p className="text-xs text-zinc-500">Being handled by {h.mediaAssignee?.name}.</p>
                    )}
                  </div>
                )}
                {!open && h.lastNote && <p className="text-xs text-zinc-600 mt-2">Last note: {h.lastNote}</p>}
                <History task={t} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Department board — tasks of this department that involve the Media team, with forwarding. */
export function DepartmentMediaBoard({
  tasks,
  canForward,
  onChanged,
}: {
  tasks: HandoffTask[];
  canForward: boolean;
  onChanged: () => void;
}) {
  const { notify, confirm } = usePortalUI();
  const [busy, setBusy] = useState<string | null>(null);

  const withMedia = tasks.filter((t) => t.mediaHandoff?.status);
  const forwardable = tasks.filter(
    (t) =>
      (t.originalDepartment || t.department) !== "Media" &&
      (t.submissions?.length || 0) > 0 &&
      !["pending", "in_production"].includes(t.mediaHandoff?.status || "") &&
      !["completed", "approved"].includes(t.status)
  );

  const forward = async (t: HandoffTask) => {
    const r = await confirm({
      title: `Send "${t.title}" to the Media team?`,
      message: "Media will produce it, or send it back to the member if something needs fixing. You will be notified either way.",
      confirmLabel: "Send to Media",
      withNote: { label: "Instructions for Media (optional)", placeholder: "e.g. Make a 60s reel with Urdu subtitles." },
    });
    if (!r.confirmed) return;
    const id = (t._id || t.id) as string;
    setBusy(id);
    try {
      const { ok, data, error } = await readApi(
        await fetchWithAuth(`/tasks/${id}/media-handoff`, { method: "POST", body: JSON.stringify({ note: r.note }) })
      );
      if (!ok) return notify(error, "error");
      notify(data.message || "Sent to Media.");
      onChanged();
    } catch {
      notify("Network error.", "error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      {canForward && (
        <section className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-100">
            <h3 className="text-sm font-semibold text-zinc-900">Ready to send to Media</h3>
            <p className="text-xs text-zinc-500 mt-0.5">Submitted work that can go to the Media team for production.</p>
          </div>
          {forwardable.length === 0 ? (
            <EmptyState icon={Send} title="Nothing waiting." description="Submitted tasks appear here. Tasks created with “Needs media” are sent automatically." />
          ) : (
            <ul className="divide-y divide-zinc-100">
              {forwardable.map((t) => {
                const id = (t._id || t.id) as string;
                return (
                  <li key={id} className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-zinc-900 truncate">{t.title}</div>
                      <div className="text-xs text-zinc-500">
                        {t.assignedMemberName || "Member"} · v{latestSubmission(t)?.version || 1} submitted
                      </div>
                    </div>
                    <button
                      onClick={() => forward(t)}
                      disabled={busy === id}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#800F35] text-white hover:bg-[#6A0C2B] disabled:opacity-40 flex items-center gap-1.5 self-start sm:self-auto"
                    >
                      <Send className="w-3.5 h-3.5" /> Send to Media
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      <section className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-100">
          <h3 className="text-sm font-semibold text-zinc-900">With the Media team</h3>
          <p className="text-xs text-zinc-500 mt-0.5">Track production, returns to members and items waiting on you.</p>
        </div>
        {withMedia.length === 0 ? (
          <EmptyState icon={Clapperboard} title="No tasks have gone to Media yet." />
        ) : (
          <ul className="divide-y divide-zinc-100">
            {withMedia.map((t) => {
              const h = t.mediaHandoff || {};
              const id = (t._id || t.id) as string;
              const needsHead = h.status === "escalated_to_head" || h.status === "completed";
              return (
                <li key={id} className={`px-5 py-4 ${needsHead ? "bg-amber-50/40" : ""}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-zinc-900">{t.title}</div>
                      <div className="text-xs text-zinc-500">
                        {t.assignedMemberName || "Member"}
                        {h.mediaAssignee?.name ? ` · Media: ${h.mediaAssignee.name}` : ""}
                      </div>
                    </div>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-700 font-medium whitespace-nowrap">
                      {HANDOFF_LABEL[h.status || ""] || h.status}
                    </span>
                  </div>
                  {h.lastNote && <p className="text-xs text-zinc-700 mt-2">“{h.lastNote}”</p>}
                  {h.deliverableUrl && (
                    <a href={h.deliverableUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs text-emerald-700 hover:underline break-all">
                      <ExternalLink className="w-3 h-3" /> {h.deliverableUrl}
                    </a>
                  )}
                  {h.status === "escalated_to_head" && (
                    <p className="text-xs text-amber-800 mt-2">
                      Media needs your decision. Review the work, then send it back to Media or ask the member for changes from Task Management.
                    </p>
                  )}
                  {h.status === "completed" && t.status === "awaiting_final_approval" && (
                    <p className="text-xs text-emerald-800 mt-2">Production finished — give final approval from Review Submissions.</p>
                  )}
                  {canForward && h.status === "escalated_to_head" && (
                    <button
                      onClick={() => forward(t)}
                      disabled={busy === id}
                      className="mt-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-zinc-200 text-zinc-800 hover:bg-zinc-50 disabled:opacity-40 flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" /> Send back to Media
                    </button>
                  )}
                  <History task={t} />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
