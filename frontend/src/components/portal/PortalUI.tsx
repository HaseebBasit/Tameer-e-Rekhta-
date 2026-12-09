"use client";

/**
 * Portal-wide UI primitives: toasts, confirmation dialogs, side panels and section headers.
 * Replaces browser alert()/confirm() so every action stays inside the portal.
 */

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastTone = "success" | "error" | "info";
interface ToastItem {
  id: number;
  tone: ToastTone;
  message: string;
}

export interface ConfirmOptions {
  title: string;
  message?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  /** User must type this exact text to enable the confirm button (e.g. an email for deletes). */
  requireText?: string;
  /** Show a text area; its value is returned as `note`. */
  withNote?: { label: string; placeholder?: string; required?: boolean };
}

export interface ConfirmResult {
  confirmed: boolean;
  note: string;
}

interface PortalUIContextValue {
  notify: (message: string, tone?: ToastTone) => void;
  confirm: (options: ConfirmOptions) => Promise<ConfirmResult>;
}

const PortalUIContext = createContext<PortalUIContextValue | null>(null);

export function PortalUIProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [dialog, setDialog] = useState<ConfirmOptions | null>(null);
  const resolverRef = useRef<((r: ConfirmResult) => void) | null>(null);
  const idRef = useRef(0);

  const notify = useCallback((message: string, tone: ToastTone = "success") => {
    const id = ++idRef.current;
    setToasts((prev) => [...prev.slice(-3), { id, tone, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), tone === "error" ? 7000 : 4500);
  }, []);

  const confirm = useCallback((options: ConfirmOptions) => {
    resolverRef.current?.({ confirmed: false, note: "" });
    setDialog(options);
    return new Promise<ConfirmResult>((resolve) => {
      resolverRef.current = resolve;
    });
  }, []);

  const close = (result: ConfirmResult) => {
    resolverRef.current?.(result);
    resolverRef.current = null;
    setDialog(null);
  };

  return (
    <PortalUIContext.Provider value={{ notify, confirm }}>
      {children}
      {dialog && <ConfirmDialog options={dialog} onClose={close} />}
      <div className="fixed bottom-4 right-4 z-[70] flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={cn(
              "pointer-events-auto flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-lg bg-white animate-in fade-in slide-in-from-bottom-2",
              t.tone === "success" && "border-emerald-200",
              t.tone === "error" && "border-rose-200",
              t.tone === "info" && "border-zinc-200"
            )}
          >
            {t.tone === "success" && <CheckCircle2 className="w-4 h-4 mt-0.5 text-emerald-600 shrink-0" />}
            {t.tone === "error" && <XCircle className="w-4 h-4 mt-0.5 text-rose-600 shrink-0" />}
            {t.tone === "info" && <Info className="w-4 h-4 mt-0.5 text-zinc-500 shrink-0" />}
            <p className="flex-1 text-zinc-800 leading-snug">{t.message}</p>
            <button
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              className="text-zinc-400 hover:text-zinc-700"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </PortalUIContext.Provider>
  );
}

function ConfirmDialog({ options, onClose }: { options: ConfirmOptions; onClose: (r: ConfirmResult) => void }) {
  const [typed, setTyped] = useState("");
  const [note, setNote] = useState("");
  const danger = options.tone === "danger";
  const textOk = !options.requireText || typed.trim().toLowerCase() === options.requireText.trim().toLowerCase();
  const noteOk = !options.withNote?.required || note.trim().length > 0;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose({ confirmed: false, note: "" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-zinc-950/40 backdrop-blur-[2px]" onClick={() => onClose({ confirmed: false, note: "" })} />
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-zinc-200 p-5 sm:p-6 animate-in fade-in zoom-in-95"
      >
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
              danger ? "bg-rose-50 text-rose-600" : "bg-zinc-100 text-zinc-700"
            )}
          >
            {danger ? <AlertTriangle className="w-5 h-5" /> : <Info className="w-5 h-5" />}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-semibold text-zinc-900">{options.title}</h3>
            {options.message && <div className="mt-1.5 text-sm text-zinc-600 leading-relaxed">{options.message}</div>}
          </div>
        </div>

        {options.withNote && (
          <div className="mt-4">
            <label className="block text-xs font-medium text-zinc-700 mb-1.5">{options.withNote.label}</label>
            <textarea
              autoFocus
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={options.withNote.placeholder}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#800F35]/20 focus:border-[#800F35]"
            />
          </div>
        )}

        {options.requireText && (
          <div className="mt-4">
            <label className="block text-xs font-medium text-zinc-700 mb-1.5">
              Type <span className="font-mono font-semibold text-zinc-900">{options.requireText}</span> to confirm
            </label>
            <input
              autoFocus={!options.withNote}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
            />
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button
            onClick={() => onClose({ confirmed: false, note: "" })}
            className="px-4 py-2 rounded-lg text-sm font-medium text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-50"
          >
            {options.cancelLabel || "Cancel"}
          </button>
          <button
            disabled={!textOk || !noteOk}
            onClick={() => onClose({ confirmed: true, note: note.trim() })}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed",
              danger ? "bg-rose-600 hover:bg-rose-700" : "bg-[#800F35] hover:bg-[#6A0C2B]"
            )}
          >
            {options.confirmLabel || "Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function usePortalUI(): PortalUIContextValue {
  const ctx = useContext(PortalUIContext);
  if (!ctx) {
    // Safe fallback outside the provider (should not happen inside /portal)
    return {
      notify: (m) => console.info(m),
      confirm: async () => ({ confirmed: false, note: "" }),
    };
  }
  return ctx;
}

/** Compact header used at the top of every portal section (only the overview gets the large hero). */
export function SectionHeader({
  title,
  description,
  actions,
  onBack,
  backLabel,
  eyebrow,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  onBack?: () => void;
  backLabel?: string;
  eyebrow?: React.ReactNode;
}) {
  return (
    <div className="mb-5 sm:mb-6">
      {onBack && (
        <button
          onClick={onBack}
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {backLabel || "Back"}
        </button>
      )}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="min-w-0">
          {eyebrow && <div className="text-[11px] font-semibold uppercase tracking-wider text-[#800F35] mb-1">{eyebrow}</div>}
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-900">{title}</h1>
          {description && <p className="mt-1 text-sm text-zinc-500 max-w-2xl">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
      </div>
    </div>
  );
}

/** Right-hand slide-over panel for record details and actions. */
export function SidePanel({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  width = "max-w-xl",
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-zinc-950/30 backdrop-blur-[1px]" onClick={onClose} />
      <aside
        className={cn(
          "relative h-full w-full bg-white shadow-2xl border-l border-zinc-200 flex flex-col animate-in slide-in-from-right duration-200",
          width
        )}
      >
        <div className="px-5 sm:px-6 py-4 border-b border-zinc-100 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-zinc-900 truncate">{title}</h2>
            {subtitle && <div className="text-sm text-zinc-500 mt-0.5">{subtitle}</div>}
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5">{children}</div>
        {footer && <div className="px-5 sm:px-6 py-4 border-t border-zinc-100 shrink-0">{footer}</div>}
      </aside>
    </div>
  );
}

export function StatusPill({ status, className }: { status: string; className?: string }) {
  const s = (status || "").toLowerCase();
  const tone =
    ["active", "approved", "completed", "selected", "published", "hr_approved"].includes(s)
      ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
      : ["suspended", "rejected", "dept_rejected", "hr_rejected", "not_selected", "expired"].includes(s)
      ? "bg-rose-50 text-rose-700 ring-rose-600/20"
      : ["pending", "inactive", "submitted", "revision_requested", "returned_to_member", "escalated_to_head", "pending_review"].includes(s)
      ? "bg-amber-50 text-amber-800 ring-amber-600/20"
      : ["in_progress", "in_production", "interview_scheduled", "under_review", "shortlisted", "awaiting_final_approval"].includes(s)
      ? "bg-sky-50 text-sky-700 ring-sky-600/20"
      : "bg-zinc-100 text-zinc-700 ring-zinc-500/20";
  return (
    <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ring-1 ring-inset capitalize whitespace-nowrap", tone, className)}>
      {(status || "unknown").replace(/_/g, " ")}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, description }: { icon?: React.ComponentType<{ className?: string }>; title: string; description?: string }) {
  return (
    <div className="py-12 text-center">
      {Icon && <Icon className="w-9 h-9 text-zinc-300 mx-auto mb-3" />}
      <p className="text-sm font-medium text-zinc-700">{title}</p>
      {description && <p className="text-xs text-zinc-500 mt-1">{description}</p>}
    </div>
  );
}

/** Parse a JSON API response and return { ok, data, error } without throwing. */
export async function readApi(res: Response): Promise<{ ok: boolean; data: any; error: string }> {
  let data: any = null;
  try {
    data = await res.json();
  } catch {}
  const ok = res.ok && data?.success !== false;
  return { ok, data, error: data?.error || (ok ? "" : `Request failed (${res.status})`) };
}
