"use client";

import Link from "next/link";
import { analysisHref } from "@/lib/sectors";
import type { RecentAiSession } from "@/types/home";

interface RecentAiSessionsListProps {
  sessions: RecentAiSession[] | null;
}

/**
 * Card 3: AI Conversation Preview
 * Menampilkan preview pertukaran 2-bubble percakapan AI empiris terkini
 * tanpa chip referensi palsu (menghilangkan D2).
 */
export function RecentAiSessionsList({ sessions }: RecentAiSessionsListProps) {
  if (sessions === null) {
    return (
      <article
        aria-busy="true"
        aria-label="Memuat sesi konsultasi AI"
        className="mesh-card-midnight flex flex-col justify-between rounded-[22px] border border-white/15 p-5 shadow-sm animate-pulse"
      >
        <div className="flex items-center justify-between">
          <div className="h-4 w-36 rounded-md bg-white/15" />
          <div className="h-3 w-12 rounded-md bg-white/15" />
        </div>
        <div className="my-4 space-y-2">
          <div className="ml-8 h-8 rounded-2xl bg-white/10" />
          <div className="mr-8 h-12 rounded-2xl bg-white/10" />
        </div>
        <div className="flex items-center justify-between">
          <div className="h-3 w-24 rounded-md bg-white/15" />
          <div className="h-7 w-20 rounded-full bg-white/15" />
        </div>
      </article>
    );
  }

  if (sessions.length === 0) {
    return (
      <article className="mesh-card-midnight flex flex-col justify-between rounded-[22px] border border-white/15 p-5 shadow-sm text-white">
        <h2 className="text-sm font-medium text-white/70">Konsultasi AI terakhir</h2>
        <div className="my-auto py-4 text-center">
          <p className="text-[13px] font-semibold text-white">
            Belum ada riwayat konsultasi AI
          </p>
          <p className="mt-1 text-xs text-white/60">
            Mulai tanya-jawab spasial berbasis POI empiris.
          </p>
        </div>
        <div className="flex items-center justify-end">
          <Link
            href={analysisHref()}
            className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white border border-white/20 transition-[transform,background-color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-white/25 active:scale-[0.97]"
          >
            Mulai →
          </Link>
        </div>
      </article>
    );
  }

  const latestSession = sessions[0];
  const otherCount = sessions.length - 1;
  const resumeHref = `/workspace/analysis?analysis_id=${encodeURIComponent(
    latestSession.analysis_id
  )}&session_id=${encodeURIComponent(latestSession.session_id)}`;

  return (
    <article className="mesh-card-midnight flex flex-col justify-between rounded-[22px] border border-white/15 p-5 shadow-sm text-white">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-white/70">Konsultasi AI terakhir</h2>
        {otherCount > 0 && (
          <span className="font-mono text-xs text-white/50 tabular-nums">
            +{otherCount} sesi
          </span>
        )}
      </div>

      {/* Location Context */}
      <p
        className="mt-3 truncate text-[13px] font-semibold text-white"
        title={latestSession.location_title}
      >
        {latestSession.location_title}
      </p>

      {/* 2-Bubble Chat Exchange */}
      <div className="my-2.5 flex flex-1 flex-col gap-2">
        {/* User Prompt (Right Aligned) */}
        <p className="ml-6 self-end rounded-2xl rounded-br-md bg-blue-500/80 border border-blue-400/30 px-3 py-2 text-[13px] leading-snug text-white shadow-xs">
          {latestSession.last_prompt}
        </p>

        {/* AI Reply Snippet (Left Aligned) */}
        <p className="mr-6 line-clamp-3 rounded-2xl rounded-bl-md bg-black/25 border border-white/10 px-3 py-2 text-[13px] leading-snug text-white/90">
          {latestSession.last_reply_snippet}
        </p>
      </div>

      {/* Footer: Honest Data References Count & Resume CTA */}
      <div className="mt-2 flex items-center justify-between">
        <span className="font-mono text-xs text-white/60 tabular-nums">
          {latestSession.data_references_count > 0
            ? `${latestSession.data_references_count} rujukan data`
            : "Tanpa rujukan data"}
        </span>

        <Link
          href={resumeHref}
          className="rounded-full bg-white/15 border border-white/20 px-3.5 py-1.5 text-xs font-semibold text-white transition-[transform,background-color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-white/25 active:scale-[0.97]"
          title={`Lanjutkan sesi konsultasi untuk ${latestSession.location_title}`}
        >
          Lanjutkan →
        </Link>
      </div>
    </article>
  );
}
