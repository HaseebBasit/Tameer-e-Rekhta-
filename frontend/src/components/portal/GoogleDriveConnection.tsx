"use client";

/**
 * Super Admin card: shows whether Media Bank storage (Google Drive) is connected,
 * and lets the Super Admin connect / reconnect it with their Google account.
 */

import React, { useCallback, useEffect, useState } from "react";
import { HardDrive, RefreshCw, CheckCircle2, AlertTriangle, ExternalLink } from "lucide-react";
import { fetchWithAuth } from "@/lib/api";
import { usePortalUI, readApi } from "@/components/portal/PortalUI";

interface DriveStatus {
  oauthConfigured: boolean;
  missingVariables?: string[];
  driveFolderConfigured: boolean;
  connected: boolean;
  status?: string;
  connectedAccountEmail?: string | null;
  connectedByName?: string | null;
  connectedAt?: string | null;
  lastVerifiedAt?: string | null;
  lastErrorMessage?: string | null;
}

export function GoogleDriveConnection() {
  const { notify, confirm } = usePortalUI();
  const [status, setStatus] = useState<DriveStatus | null>(null);
  const [provider, setProvider] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { ok, data, error } = await readApi(await fetchWithAuth("/media/google-drive/oauth/status"));
      if (!ok) return notify(error, "error");
      setStatus(data.oauth);
      setProvider(data.activeStorageProvider || "");
    } catch {
      notify("Could not check Google Drive status.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  // After the Google window, re-check when the admin comes back to this tab.
  useEffect(() => {
    if (!waiting) return;
    const onFocus = () => {
      setWaiting(false);
      load();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [waiting, load]);

  const connect = async () => {
    setBusy(true);
    try {
      const { ok, data, error } = await readApi(await fetchWithAuth("/media/google-drive/oauth/url"));
      if (!ok || !data.authUrl) return notify(error || "Could not start Google sign-in.", "error");
      window.open(data.authUrl, "_blank", "noopener");
      setWaiting(true);
      notify("Finish signing in with Google in the new tab, then come back here.", "info");
    } catch {
      notify("Network error.", "error");
    } finally {
      setBusy(false);
    }
  };

  const disconnect = async () => {
    const { confirmed } = await confirm({
      title: "Disconnect Google Drive?",
      message: "Uploads to the Media Bank will stop working until Google Drive is connected again.",
      confirmLabel: "Disconnect",
      tone: "danger",
    });
    if (!confirmed) return;
    setBusy(true);
    try {
      const { ok, error } = await readApi(await fetchWithAuth("/media/google-drive/oauth/disconnect", { method: "POST" }));
      if (!ok) return notify(error, "error");
      notify("Google Drive disconnected.");
      load();
    } finally {
      setBusy(false);
    }
  };

  const healthy = Boolean(status?.connected);
  const expired = !healthy && (status?.status === "revoked" || Boolean(status?.lastErrorMessage));

  return (
    <div className="bg-white rounded-2xl border border-zinc-200 p-5 sm:p-6 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center shrink-0">
            <HardDrive className="w-5 h-5 text-zinc-700" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-900">Google Drive — Media Bank storage</h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Every Media Bank upload (and every picture published to the website Gallery) is stored in this Google Drive.
            </p>
          </div>
        </div>
        <button onClick={load} className="p-2 rounded-lg text-zinc-500 hover:bg-zinc-100" aria-label="Refresh">
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {status && (
        <div
          className={`rounded-xl p-4 text-sm flex items-start gap-3 ${
            healthy ? "bg-emerald-50 text-emerald-900 border border-emerald-200" : "bg-amber-50 text-amber-900 border border-amber-200"
          }`}
        >
          {healthy ? <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" /> : <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />}
          <div className="space-y-1">
            <p className="font-semibold">
              {healthy ? "Connected" : expired ? "Connection expired — reconnect needed" : "Not connected"}
            </p>
            {status.connectedAccountEmail && <p className="text-xs">Google account: {status.connectedAccountEmail}</p>}
            {status.connectedAt && (
              <p className="text-xs">
                Connected {new Date(status.connectedAt).toLocaleString()}
                {status.connectedByName ? ` by ${status.connectedByName}` : ""}
              </p>
            )}
            {!healthy && status.lastErrorMessage && <p className="text-xs">{status.lastErrorMessage}</p>}
            {provider && provider !== "google_drive" && (
              <p className="text-xs">Note: this server is currently set to store uploads in “{provider}”, not Google Drive.</p>
            )}
          </div>
        </div>
      )}

      {status && !status.oauthConfigured ? (
        <p className="text-xs text-rose-700">
          Google sign-in is not configured on the server. Missing: {(status.missingVariables || []).join(", ") || "OAuth settings"}.
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={connect}
            disabled={busy || loading}
            className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#800F35] text-white hover:bg-[#6A0C2B] disabled:opacity-40 flex items-center gap-2"
          >
            <ExternalLink className="w-4 h-4" />
            {healthy ? "Reconnect Google Drive" : "Connect Google Drive"}
          </button>
          {healthy && (
            <button
              onClick={disconnect}
              disabled={busy}
              className="px-4 py-2 rounded-lg text-sm font-medium border border-zinc-200 text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
            >
              Disconnect
            </button>
          )}
          {waiting && <span className="text-xs text-zinc-500">Waiting for Google sign-in…</span>}
        </div>
      )}

      <p className="text-xs text-zinc-500">
        Sign in with the organisation’s Google account that owns the Media Bank folder and allow access. The app only gets access to
        files it creates itself.
      </p>
    </div>
  );
}
