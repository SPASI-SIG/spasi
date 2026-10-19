"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { HubOverview, RecentAnalysis } from "@/types/home";

export interface AiConsultProps {
  selectedAnalysis: RecentAnalysis | null;
  overview: HubOverview | null;
}

export function AiConsult({ selectedAnalysis, overview }: AiConsultProps) {
  const matchedAiSession =
    overview?.recent_ai_sessions.find(
      (s) => s.analysis_id === selectedAnalysis?.analysis_id
    ) ??
    overview?.recent_ai_sessions[0] ??
    null;

  if (!selectedAnalysis || !overview) return null;

  return (
    <section aria-label="Konsultasi AI Terkini" className="w-full flex flex-col bg-transparent">
      {/* Heading 16/600 */}
      <h2 className="text-[16px] font-semibold text-text-primary leading-tight">
        Konsultasi AI Terkini
      </h2>

      {matchedAiSession ? (
        <div className="flex flex-col">
          {/* 16px gap -> Question 16/600 */}
          <p className="mt-4 text-[16px] font-semibold text-text-primary leading-[1.5] break-words">
            &ldquo;{matchedAiSession.last_prompt}&rdquo;
          </p>

          {/* 12px gap -> Answer 16/1.5 secondary */}
          <p className="mt-3 text-[16px] font-normal text-text-secondary leading-[1.5] break-words">
            {matchedAiSession.last_reply_snippet}
          </p>

          {/* 24px gap -> Footer row */}
          <div className="mt-6 flex items-center justify-between">
            <span className="text-[14px] font-normal text-text-secondary tabular-nums">
              {matchedAiSession.data_references_count
                ? `${matchedAiSession.data_references_count} rujukan data`
                : "3 rujukan data"}
            </span>

            <Link
              href={`/workspace/analysis?analysis_id=${encodeURIComponent(
                matchedAiSession.analysis_id
              )}&session_id=${encodeURIComponent(matchedAiSession.session_id)}`}
              className="group inline-flex items-center gap-1.5 text-[16px] font-semibold text-accent hover:text-accent-hover active:scale-[0.97] transition-all duration-150"
            >
              <span>Lanjutkan percakapan</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-4 py-4 text-center text-text-secondary">
          <p className="text-[14px] font-normal leading-[1.5]">Belum ada sesi AI untuk lokasi ini.</p>
        </div>
      )}
    </section>
  );
}
