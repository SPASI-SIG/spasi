"use client";

import { useCallback, useEffect, useState } from "react";
import { RotateCw, Server, Wifi, WifiOff } from "lucide-react";
import { healthService } from "@/services/health.service";
import type { ServerConnectivityStatus } from "@/types/home";
import { cn } from "@/lib/utils";

export function ServerStatusIndicator() {
  const [status, setStatus] = useState<ServerConnectivityStatus | null>(null);
  const [checking, setChecking] = useState(false);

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

  const label = isConnected
    ? "API Online"
    : isStc
    ? "Mode STC"
    : "Offline";

  return (
    <div className="rounded-xl border border-border bg-accent-soft/40 p-3 text-caption text-text-secondary font-sans">
      <div className="flex items-center justify-between pb-2 border-b border-border">
        <div className="flex items-center gap-1.5">
          {isConnected ? (
            <Wifi className="h-4 w-4 text-status-success-dot" strokeWidth={1.25} />
          ) : isStc ? (
            <Server className="h-4 w-4 text-status-warning-dot" strokeWidth={1.25} />
          ) : (
            <WifiOff className="h-4 w-4 text-status-danger-dot" strokeWidth={1.25} />
          )}
          <span className="font-semibold text-text-primary">Konektivitas</span>
          <span className="flex items-center gap-1 text-caption text-text-secondary">
            <span className={cn("inline-block h-2 w-2 rounded-full", dotColor)} />
            {label}
          </span>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void check();
          }}
          disabled={checking}
          aria-label="Ping koneksi server"
          title="Uji ulang latensi koneksi server"
          className="inline-flex min-h-[40px] px-3 items-center justify-center gap-1 rounded-lg border border-border bg-surface text-caption font-semibold text-text-primary hover:bg-accent-soft hover:text-accent active:scale-[0.97] disabled:opacity-50 transition-[background-color,color,border-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <RotateCw className={cn("h-3.5 w-3.5", checking && "animate-spin")} strokeWidth={1.25} />
          <span>Ping</span>
        </button>
      </div>

      <div className="space-y-1.5 pt-2 text-caption">
        <div className="flex items-center justify-between">
          <span className="text-text-tertiary">Endpoint</span>
          <span
            className="break-all text-caption font-medium text-text-primary"
            title={status?.endpoint ?? "—"}
          >
            {status?.endpoint ?? "—"}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-text-tertiary">Latensi</span>
          <span className="text-caption font-semibold text-text-primary tabular-nums">
            {status ? `${status.latency_ms} ms` : "—"}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-text-tertiary">Pembaruan</span>
          <span className="text-caption text-text-secondary tabular-nums">
            {status ? new Date(status.last_checked).toLocaleTimeString("id-ID") : "Memeriksa..."}
          </span>
        </div>
      </div>

      {status?.message && (
        <p className="mt-2 border-t border-border pt-2 text-caption leading-snug text-text-tertiary">
          {status.message}
        </p>
      )}
    </div>
  );
}
