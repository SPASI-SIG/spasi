"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { HubOverview, RecentAnalysis } from "@/types/home";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/ui/section";
import { cn } from "@/lib/utils";

export interface AiConsultProps {
  selectedAnalysis: RecentAnalysis | null;
  overview: HubOverview | null;
}

export function AiConsult({ selectedAnalysis, overview }: AiConsultProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [hasOverflow, setHasOverflow] = useState(false);
  const textRef = useRef<HTMLParagraphElement>(null);

  const matchedAiSession =
    overview?.recent_ai_sessions.find(
      (s) => s.analysis_id === selectedAnalysis?.analysis_id
    ) ??
    overview?.recent_ai_sessions[0] ??
    null;

  useEffect(() => {
    if (textRef.current) {
      setHasOverflow(textRef.current.scrollHeight > textRef.current.clientHeight);
    }
  }, [matchedAiSession?.last_reply_snippet]);

  if (!selectedAnalysis || !overview) return null;

  return (
    <Section aria-label="Konsultasi AI Terkini" className="p-6">
      <div className="bg-accent-soft border border-blue-200/60 p-5 rounded-inner flex flex-col gap-3.5">
        <h2 className="text-section-heading text-text-primary">Konsultasi AI Terkini</h2>

        {matchedAiSession ? (
          <div className="flex flex-col gap-2.5">
            {/* Question wraps without truncation */}
            <p className="text-[15px] font-semibold text-text-primary leading-snug break-words">
              &ldquo;{matchedAiSession.last_prompt}&rdquo;
            </p>

            {/* Answer body at 15px / 1.6 */}
            <p
              ref={textRef}
              className={cn(
                "text-[15px] leading-[1.6] text-text-secondary break-words",
                !isExpanded && "line-clamp-4"
              )}
            >
              {matchedAiSession.last_reply_snippet}
            </p>

            {(hasOverflow || isExpanded) && (
              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className="self-start min-h-[40px] py-1 text-body font-medium text-accent hover:text-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-inner"
              >
                {isExpanded ? "Sembunyikan" : "Baca selengkapnya"}
              </button>
            )}

            {/* Pinned Footer */}
            <div className="flex items-center justify-between border-t border-blue-200/60 pt-3">
              <span className="text-caption text-text-secondary tabular-nums font-medium">
                {matchedAiSession.data_references_count
                  ? `${matchedAiSession.data_references_count} rujukan data`
                  : "Basis spasial"}
              </span>

              <Button
                as={Link}
                href={`/workspace/analysis?analysis_id=${encodeURIComponent(
                  matchedAiSession.analysis_id
                )}&session_id=${encodeURIComponent(matchedAiSession.session_id)}`}
                variant="outline"
                size="sm"
                className="min-h-[40px]"
              >
                <span>Lanjutkan</span>
                <ArrowRight className="h-4 w-4 ml-1" aria-hidden="true" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="py-4 text-center text-text-secondary">
            <p className="text-label font-medium">Belum ada sesi AI untuk lokasi ini.</p>
          </div>
        )}
      </div>
    </Section>
  );
}
