"use client";

import { ArrowRight } from "lucide-react";
import type { HubOverview, RecentAnalysis } from "@/types/home";

export interface AiConsultProps {
  selectedAnalysis: RecentAnalysis | null;
  overview: HubOverview | null;
  onOpenAi?: () => void;
}

export function AiConsult({ selectedAnalysis, overview, onOpenAi }: AiConsultProps) {
  const matchedAiSession =
    overview?.recent_ai_sessions.find(
      (s) => s.analysis_id === selectedAnalysis?.analysis_id
    ) ??
    overview?.recent_ai_sessions[0] ??
    null;

  if (!selectedAnalysis || !overview) return null;

  return (
    <section aria-label="Konsultasi AI Terkini" className="w-full flex flex-col bg-transparent">
      <h3 className="font-display text-[18px] font-bold text-slate-900 leading-tight">
        Konsultasi AI Terkini
      </h3>

      {matchedAiSession ? (
        <div className="mt-4 flex flex-col gap-3">
          <div className="flex flex-col items-end">
            <span className="text-[11px] font-medium text-slate-400 mb-1 mr-1">Pertanyaan</span>
            <div className="max-w-[92%] rounded-2xl rounded-br-xs bg-slate-100 px-3.5 py-2.5 text-[14px] text-slate-800 leading-relaxed break-words">
              &ldquo;{matchedAiSession.last_prompt}&rdquo;
            </div>
          </div>

          <div className="flex flex-col items-start mt-1">
            <span className="text-[11px] font-medium text-slate-400 mb-1 ml-1">Konsultan AI</span>
            <div className="w-full rounded-2xl rounded-tl-xs bg-blue-50/60 border border-blue-100/70 px-4 py-3 text-[14px] text-slate-700 leading-relaxed break-words">
              {matchedAiSession.last_reply_snippet}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <span className="text-[12px] text-slate-400 tabular-nums">
              {matchedAiSession.data_references_count
                ? `${matchedAiSession.data_references_count} rujukan data`
                : "3 rujukan data"}
            </span>

            <button
              type="button"
              onClick={onOpenAi}
              className="group inline-flex items-center gap-1.5 text-[14px] font-semibold text-blue-600 hover:text-blue-700 active:scale-[0.97] transition-[color,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <span>Lanjutkan percakapan</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 ease-out group-hover:translate-x-0.5"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      ) : (
        <p className="mt-3 text-[14px] text-slate-500 leading-relaxed">Belum ada sesi AI untuk lokasi ini.</p>
      )}
    </section>
  );
}
