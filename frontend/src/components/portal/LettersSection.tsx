"use client";

/**
 * Private letters. Department leaders write to one member of their team;
 * only that member (and the sender) can ever read it.
 * Leaders see Write / Sent / Inbox; everyone else sees their Inbox.
 */

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Mail, MailOpen, PenLine, Send, Lock, Inbox } from "lucide-react";
import { fetchWithAuth } from "@/lib/api";
import { usePortalUI, SidePanel, EmptyState, readApi } from "@/components/portal/PortalUI";

interface Letter {
  _id: string;
  fromName: string;
  fromDesignation?: string | null;
  department: string;
  toName: string;
  subject: string;
  body: string;
  readAt?: string | null;
  createdAt: string;
}

interface Recipient {
  id: string;
  name: string;
  email: string;
  department?: string;
  designation?: string;
}

const when = (d: string) =>
  new Date(d).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
const desig = (d?: string | null) => (d ? d.replace(/_/g, " ") : "");

export function LettersSection() {
  const { notify, confirm } = usePortalUI();
  const [view, setView] = useState<"inbox" | "sent" | "write">("inbox");
  const [inbox, setInbox] = useState<Letter[]>([]);
  const [sent, setSent] = useState<Letter[]>([]);
  const [recipients, setRecipients] = useState<Recipient[] | null>(null);
  const [canWrite, setCanWrite] = useState(false);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<{ letter: Letter; mode: "inbox" | "sent" } | null>(null);

  const [toId, setToId] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [inRes, recRes] = await Promise.all([fetchWithAuth("/letters/inbox"), fetchWithAuth("/letters/recipients")]);
      const inData = await readApi(inRes);
      if (inData.ok) setInbox(inData.data.letters || []);
      const recData = await readApi(recRes);
      if (recData.ok) {
        setCanWrite(true);
        setRecipients(recData.data.recipients || []);
        const sentData = await readApi(await fetchWithAuth("/letters/sent"));
        if (sentData.ok) setSent(sentData.data.letters || []);
      } else {
        setCanWrite(false);
      }
    } catch {
      notify("Could not load letters.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!loading && canWrite && inbox.length === 0 && view === "inbox") setView("write");
    // only on first load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  const unread = inbox.filter((l) => !l.readAt).length;
  const chosen = useMemo(() => recipients?.find((r) => r.id === toId), [recipients, toId]);

  const openLetter = async (letter: Letter, mode: "inbox" | "sent") => {
    setOpen({ letter, mode });
    if (mode === "inbox" && !letter.readAt) {
      const { ok, data } = await readApi(await fetchWithAuth(`/letters/${letter._id}/read`, { method: "PATCH" }));
      if (ok) setInbox((list) => list.map((l) => (l._id === letter._id ? { ...l, readAt: data.letter?.readAt || new Date().toISOString() } : l)));
    }
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chosen) return notify("Choose who the letter is for.", "error");
    const { confirmed } = await confirm({
      title: `Send this letter to ${chosen.name}?`,
      message: `Only ${chosen.name} will be able to read it. Other members and heads cannot see it; the Super Admin can, for oversight.`,
      confirmLabel: "Send letter",
    });
    if (!confirmed) return;
    setSending(true);
    try {
      const { ok, data, error } = await readApi(
        await fetchWithAuth("/letters", { method: "POST", body: JSON.stringify({ toId, subject, body }) })
      );
      if (!ok) return notify(error, "error");
      notify(data.message || "Letter sent.");
      setToId("");
      setSubject("");
      setBody("");
      setSent((list) => [data.letter, ...list]);
      setView("sent");
    } catch {
      notify("Network error.", "error");
    } finally {
      setSending(false);
    }
  };

  const tabs = [
    ...(canWrite ? [{ id: "write" as const, label: "Write a letter", icon: PenLine }] : []),
    { id: "inbox" as const, label: `Inbox${unread ? ` (${unread} new)` : ""}`, icon: Inbox },
    ...(canWrite ? [{ id: "sent" as const, label: `Sent (${sent.length})`, icon: Send }] : []),
  ];

  const list = (items: Letter[], mode: "inbox" | "sent") =>
    items.length === 0 ? (
      <EmptyState
        icon={mode === "inbox" ? Mail : Send}
        title={mode === "inbox" ? "No letters yet." : "You have not sent any letters."}
        description={mode === "inbox" ? "Private letters from your department leadership will appear here." : undefined}
      />
    ) : (
      <ul className="divide-y divide-zinc-100">
        {items.map((l) => {
          const isNew = mode === "inbox" && !l.readAt;
          return (
            <li key={l._id}>
              <button
                onClick={() => openLetter(l, mode)}
                className={`w-full text-left px-5 py-4 hover:bg-zinc-50 flex items-start gap-3 ${isNew ? "bg-rose-50/40" : ""}`}
              >
                {isNew ? <Mail className="w-4 h-4 mt-0.5 text-[#800F35] shrink-0" /> : <MailOpen className="w-4 h-4 mt-0.5 text-zinc-400 shrink-0" />}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <span className={`text-sm truncate ${isNew ? "font-semibold text-zinc-900" : "font-medium text-zinc-800"}`}>
                      {mode === "inbox" ? l.fromName : `To ${l.toName}`}
                    </span>
                    <span className="text-xs text-zinc-400 shrink-0">{when(l.createdAt)}</span>
                  </div>
                  <div className="text-sm text-zinc-700 truncate">{l.subject}</div>
                  <div className="text-xs text-zinc-500 truncate">{l.body}</div>
                </div>
                {mode === "sent" && (
                  <span className={`text-[11px] px-2 py-0.5 rounded-full shrink-0 ${l.readAt ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-600"}`}>
                    {l.readAt ? "Read" : "Not read yet"}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setView(t.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border flex items-center gap-1.5 ${
                view === t.id ? "bg-[#800F35] text-white border-[#800F35]" : "bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50"
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-zinc-500">Loading letters…</div>
      ) : view === "write" && canWrite ? (
        <form onSubmit={send} className="bg-white rounded-2xl border border-zinc-200 p-5 sm:p-6 space-y-4 max-w-3xl">
          <div className="flex items-center gap-2 text-xs text-zinc-600 bg-zinc-50 border border-zinc-100 rounded-lg px-3 py-2">
            <Lock className="w-3.5 h-3.5 shrink-0" /> A letter is private: only the member you choose can read it (the Super Admin can see all letters for oversight).
          </div>
          <label className="block text-sm">
            <span className="font-medium text-zinc-800">To</span>
            <select
              value={toId}
              onChange={(e) => setToId(e.target.value)}
              required
              className="mt-1 w-full px-3 py-2 rounded-lg border border-zinc-200 bg-white text-sm"
            >
              <option value="">Choose a team member…</option>
              {(recipients || []).map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                  {r.designation ? ` — ${desig(r.designation)}` : ""}
                  {r.department ? ` (${r.department})` : ""}
                </option>
              ))}
            </select>
            {recipients && recipients.length === 0 && <span className="text-xs text-amber-700">There are no active members in your team yet.</span>}
          </label>
          <label className="block text-sm">
            <span className="font-medium text-zinc-800">Subject</span>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              maxLength={200}
              placeholder="e.g. Appreciation for the Ramzan series"
              className="mt-1 w-full px-3 py-2 rounded-lg border border-zinc-200 text-sm"
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-zinc-800">Letter</span>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              required
              rows={10}
              maxLength={10000}
              placeholder="Write your letter…"
              className="mt-1 w-full px-3 py-2 rounded-lg border border-zinc-200 text-sm leading-relaxed"
            />
          </label>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={sending || !toId || !subject.trim() || !body.trim()}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#800F35] text-white hover:bg-[#6A0C2B] disabled:opacity-40 flex items-center gap-2"
            >
              <Send className="w-4 h-4" /> {sending ? "Sending…" : "Send letter"}
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">{list(view === "sent" ? sent : inbox, view === "sent" ? "sent" : "inbox")}</div>
      )}

      <SidePanel
        open={Boolean(open)}
        onClose={() => setOpen(null)}
        title={open?.letter.subject || ""}
        subtitle={
          open
            ? open.mode === "inbox"
              ? `From ${open.letter.fromName}${open.letter.fromDesignation ? ` · ${desig(open.letter.fromDesignation)}` : ""} · ${open.letter.department}`
              : `To ${open.letter.toName} · ${open.letter.department}`
            : ""
        }
      >
        {open && (
          <div className="space-y-4">
            <p className="text-xs text-zinc-500 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" /> Private letter · {when(open.letter.createdAt)}
              {open.mode === "sent" && (open.letter.readAt ? ` · read ${when(open.letter.readAt)}` : " · not read yet")}
            </p>
            <div className="rounded-xl border border-zinc-200 bg-[#FFFDF8] p-5 sm:p-6 text-[15px] leading-7 text-zinc-800 whitespace-pre-wrap">
              {open.letter.body}
              <p className="mt-6 text-sm text-zinc-600">
                — {open.letter.fromName}
                {open.letter.fromDesignation ? `, ${desig(open.letter.fromDesignation)}` : ""}
              </p>
            </div>
          </div>
        )}
      </SidePanel>
    </div>
  );
}
