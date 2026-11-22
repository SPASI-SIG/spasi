"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronDown, RotateCw } from "lucide-react";
import { healthService } from "@/services/health.service";
import type { ServerConnectivityStatus } from "@/types/home";
import { cn } from "@/lib/utils";

export function ServerStatusIndicator() {
  const [status, setStatus] = useState<ServerConnectivityStatus | null>(null);
  const [checking, setChecking] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const check = useCallback(async () => {
    setChecking(true);
    try {
      const res = await healthService.checkConnectivity();
      setStatus(res);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void check();
    const timer = setInterval(() => {
      void check();
    }, 60000);
    return () => clearInterval(timer);
  }, [check]);

  const isConnected = status?.state === "connected";
  const isStc = status?.state === "simulated_stc";

  const dotColor = isConnected
    ? "bg-status-success-dot"
    : isStc
    ? "bg-status-warning-dot"
    : "bg-status-danger-dot";

  const label = !status
    ? "Memeriksa server…"
    : isConnected
    ? "API terhubung"
    : isStc
    ? "Mode simulasi"
    : "Server offline";

  return (
    <div className="rounded-xl bg-slate-50/90 px-3.5 py-2.5 text-type-label text-slate-600 font-sans">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="flex min-w-0 flex-1 items-center gap-2 text-left py-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span className={cn("inline-block h-2 w-2 shrink-0 rounded-full", dotColor)} aria-hidden="true" />
          <span className="font-medium text-slate-800 truncate">{label}</span>
          {status && (
            <span className="text-type-label text-slate-500 tabular-nums shrink-0">
              {status.latency_ms} ms
            </span>
          )}
          <ChevronDown
            className={cn(
              "h-4 w-4 text-slate-400 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
              expanded && "rotate-180"
            )}
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void check();
          }}
          disabled={checking}
          aria-label="Ping koneksi server"
          title="Uji ulang koneksi server"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-white hover:text-accent active:scale-[0.95] disabled:opacity-50 transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <RotateCw className={cn("h-4 w-4", checking && "animate-spin")} strokeWidth={1.75} />
        </button>
      </div>

      {status && (
        <div
          aria-hidden={!expanded}
          className={cn(
            "grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
            expanded
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0 pointer-events-none invisible"
          )}
        >
          <div className="overflow-hidden">
            <div className="mt-2.5 space-y-1.5 border-t border-slate-200/70 pt-2.5 text-type-secondary">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500 shrink-0">Endpoint</span>
                <span className="truncate font-medium text-slate-800" title={status.endpoint ?? "—"}>
                  {status.endpoint ?? "—"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Pembaruan</span>
                <span className="text-slate-700 tabular-nums">
                  {new Date(status.last_checked).toLocaleTimeString("id-ID")}
                </span>
              </div>
              {status.message && (
                <p className="pt-1 text-type-label text-slate-500">{status.message}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
