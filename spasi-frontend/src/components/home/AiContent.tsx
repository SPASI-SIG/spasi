"use client";

import * as React from "react";
import { ArrowUp, Loader2, Sparkles, AlertCircle, RefreshCw, Lightbulb } from "lucide-react";
import type { RecentAnalysis } from "@/types/home";
import type { SpatialScanResult } from "@/types/scan";
import { FEASIBILITY_PALETTE, formatScore } from "@/lib/feasibility";
import { cn } from "@/lib/utils";
import { aiService } from "@/services/ai.service";
import { scanService } from "@/services/scan.service";
import { ApiError } from "@/lib/api-client";

export interface AiContentProps {
  selectedAnalysis: RecentAnalysis | null;
  scanResult?: SpatialScanResult | null;
}

interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: string;
  references?: string[];
  isError?: boolean;
}

const SUGGESTED_PROMPTS = [
  {
    label: "Analisis Kompetitor",
    prompt: "Siapa 3 kompetitor terdekat dan terberat saya di sini, dan apa strategi diferensiasinya?",
  },
  {
    label: "Peluang & Trafik",
    prompt: "Bagaimana potensi pasar, arus lalu lintas, dan jam operasional paling potensial?",
  },
  {
    label: "Mitigasi Risiko",
    prompt: "Apa saja faktor risiko utama lokasi ini dan bagaimana rekomendasi mitigasinya?",
  },
];

function renderInlineFormatting(str: string): React.ReactNode {
  const parts = str.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}

function FormattedInsight({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-2 text-slate-700 leading-relaxed text-[13.5px]">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-0.5" />;
        }
        if (trimmed.startsWith("### ")) {
          return (
            <h4 key={idx} className="font-display font-bold text-[14px] text-slate-900 pt-1">
              {trimmed.replace(/^###\s*/, "")}
            </h4>
          );
        }
        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600 mt-2 shrink-0" />
              <div className="flex-1">{renderInlineFormatting(trimmed.replace(/^[-*]\s*/, ""))}</div>
            </div>
          );
        }
        const numberedMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
        if (numberedMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-0.5 pt-0.5">
              <span className="font-bold text-blue-600 shrink-0 tabular-nums">
                {numberedMatch[1]}.
              </span>
              <div className="flex-1">{renderInlineFormatting(numberedMatch[2])}</div>
            </div>
          );
        }
        return (
          <p key={idx} className="leading-relaxed">
            {renderInlineFormatting(line)}
          </p>
        );
      })}
    </div>
  );
}

export function AiContent({ selectedAnalysis, scanResult }: AiContentProps) {
  const [chatHistory, setChatHistory] = React.useState<Record<string, ChatMessage[]>>({});
  const [inputVal, setInputVal] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = React.useState<string | null>(null);
  const scrollBottomRef = React.useRef<HTMLDivElement>(null);

  const activeId = selectedAnalysis ? selectedAnalysis.analysis_id : "empty";

  const currentMessages = React.useMemo(() => {
    if (chatHistory[activeId] && chatHistory[activeId].length > 0) {
      return chatHistory[activeId];
    }
    const initialGreeting: ChatMessage = {
      id: `init-${activeId}`,
      sender: "ai",
      text: selectedAnalysis
        ? `Halo! Saya Konsultan Bisnis AI SPASI. Anda sedang mengevaluasi **${selectedAnalysis.title}** (${selectedAnalysis.business_type.toUpperCase()}) dengan radius **${selectedAnalysis.radius_meters}m**. Ada strategi atau analisis kompetitor yang ingin Anda tanyakan?`
        : "Halo! Saya Konsultan Bisnis Virtual SPASI. Silakan pilih salah satu lokasi analisis pada peta atau daftar untuk memulai konsultasi spasial.",
      timestamp: new Date().toISOString(),
      references: selectedAnalysis ? ["Google Places POI", "Jaringan Jalan", "Radius Catchment"] : undefined,
    };
    return [initialGreeting];
  }, [chatHistory, activeId, selectedAnalysis]);

  const scrollToBottom = React.useCallback(() => {
    if (scrollBottomRef.current) {
      scrollBottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

  React.useEffect(() => {
    scrollToBottom();
  }, [currentMessages, isLoading, scrollToBottom]);

  const palette = selectedAnalysis
    ? FEASIBILITY_PALETTE[selectedAnalysis.classification] ?? FEASIBILITY_PALETTE["Layak"]
    : null;

  const handleSend = React.useCallback(
    async (promptToSend?: string) => {
      const text = (promptToSend ?? inputVal).trim();
      if (!text || isLoading) return;

      if (!selectedAnalysis) {
        setErrorMessage("Silakan pilih lokasi terlebih dahulu sebelum berkonsultasi.");
        return;
      }

      setErrorMessage(null);
      setLastFailedPrompt(null);
      setInputVal("");

      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        sender: "user",
        text,
        timestamp: new Date().toISOString(),
      };

      setChatHistory((prev) => ({
        ...prev,
        [activeId]: [...(prev[activeId] ?? currentMessages), userMsg],
      }));

      setIsLoading(true);

      try {
        const matchingScanResult =
          scanResult && scanResult.analysis_id === selectedAnalysis.analysis_id
            ? scanResult
            : null;
        let pois = matchingScanResult?.pois ?? [];
        let quadrants = matchingScanResult?.quadrants;
        let averageCompetitorRating = matchingScanResult?.average_competitor_rating ?? null;
        let anchors = matchingScanResult?.anchors;

        if (pois.length === 0 && selectedAnalysis.analysis_id) {
          const detail = await scanService.getAnalysisDetail(selectedAnalysis.analysis_id);
          if (detail) {
            pois = detail.pois ?? [];
            quadrants = detail.quadrants ?? quadrants;
            averageCompetitorRating =
              detail.average_competitor_rating ?? averageCompetitorRating;
            anchors = detail.anchors ?? anchors;
          }
        }

        const analysisData: Record<string, unknown> = {
          analysis_id: selectedAnalysis.analysis_id,
          title: selectedAnalysis.title,
          address: selectedAnalysis.address,
          business_type: selectedAnalysis.business_type,
          coordinates: selectedAnalysis.coordinates,
          radius_meters: selectedAnalysis.radius_meters,
          score: selectedAnalysis.score,
          classification: selectedAnalysis.classification,
          total_unique_points: pois.length,
          average_competitor_rating: averageCompetitorRating ?? 0,
          pois,
          quadrants,
          anchors,
        };

        const res = await aiService.getSpatialInsights({
          analysis_data: analysisData,
          question: text,
        });

        const aiMsg: ChatMessage = {
          id: `ai-${Date.now()}`,
          sender: "ai",
          text: res.insight,
          timestamp: new Date().toISOString(),
          references: ["Google Places POI", "Jaringan Jalan", "Radius Catchment"],
        };

        setChatHistory((prev) => ({
          ...prev,
          [activeId]: [...(prev[activeId] ?? []), aiMsg],
        }));
      } catch (err) {
        const errMsg =
          err instanceof ApiError
            ? err.message
            : "Gagal terhubung dengan asisten AI. Silakan coba lagi.";
        setErrorMessage(errMsg);
        setLastFailedPrompt(text);
      } finally {
        setIsLoading(false);
      }
    },
    [inputVal, isLoading, selectedAnalysis, activeId, currentMessages, scanResult]
  );

  return (
    <div className="flex flex-col h-full min-h-[500px]">
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-6 py-3">
        <div className="flex min-w-0 flex-col">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Konteks Analisis
          </span>
          <span className="truncate text-[13px] font-semibold text-slate-900">
            {selectedAnalysis ? selectedAnalysis.title : "Pilih lokasi pada peta"}
          </span>
        </div>

        {selectedAnalysis && palette && (
          <div className="flex items-center gap-2 shrink-0">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                palette.badge
              )}
            >
              <span className={cn("h-1.5 w-1.5 rounded-full", palette.dotClass)} aria-hidden="true" />
              {formatScore(selectedAnalysis.score)} · {selectedAnalysis.classification}
            </span>
          </div>
        )}
      </div>

      <div
        role="log"
        aria-live="polite"
        className="flex-1 overflow-y-auto px-6 py-4 space-y-4 scroll-thin"
      >
        {currentMessages.map((msg) => (
          <div
            key={msg.id}
            className={cn("flex flex-col", msg.sender === "user" ? "items-end" : "items-start")}
          >
            {msg.sender === "user" ? (
              <div className="max-w-[85%] rounded-2xl rounded-br-md bg-blue-600 px-4 py-2.5 text-white leading-relaxed text-[13.5px] shadow-sm">
                {msg.text}
              </div>
            ) : (
              <div className="max-w-[95%] rounded-2xl rounded-tl-md bg-slate-50 border border-slate-200/80 px-4 py-3.5 space-y-3 shadow-xs">
                <div className="flex items-center gap-2 text-blue-600">
                  <Sparkles className="h-4 w-4" />
                  <span className="text-[11px] font-bold uppercase tracking-wider">
                    Konsultan Spasial SPASI
                  </span>
                </div>

                <FormattedInsight text={msg.text} />

                {msg.references && msg.references.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/60">
                    <span className="text-[10px] text-slate-400 font-medium">Referensi Data:</span>
                    {msg.references.map((ref, idx) => (
                      <span
                        key={idx}
                        className="rounded-md bg-white border border-slate-200 px-1.5 py-0.5 text-[10px] text-slate-500 font-mono"
                      >
                        {ref}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex items-start">
            <div className="max-w-[90%] rounded-2xl rounded-tl-md bg-blue-50/60 border border-blue-100 px-4 py-3 text-slate-700 flex items-center gap-3">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              <span className="text-[13px] font-medium text-slate-600">
                Menganalisis matriks kuadran & kompetitor nyata...
              </span>
            </div>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50/80 p-3 text-[12px] text-rose-800 space-y-2"
          >
            <div className="flex items-start gap-2 min-w-0">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <span className="flex-1 break-words leading-relaxed">{errorMessage}</span>
            </div>
            {lastFailedPrompt && (
              <button
                type="button"
                onClick={() => handleSend(lastFailedPrompt)}
                className="inline-flex items-center gap-1.5 font-semibold text-rose-700 hover:text-rose-900 underline"
              >
                <RefreshCw className="h-3 w-3" /> Coba kirim ulang
              </button>
            )}
          </div>
        )}

        <div ref={scrollBottomRef} />
      </div>

      {selectedAnalysis && !isLoading && (
        <div className="px-6 py-2 border-t border-slate-100 bg-slate-50/40">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
            <Lightbulb className="h-3 w-3 text-amber-500" />
            <span>Saran Pertanyaan</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_PROMPTS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleSend(item.prompt)}
                className="rounded-full bg-white border border-slate-200/90 px-3 py-1 text-[11.5px] font-medium text-slate-700 hover:border-blue-300 hover:text-blue-700 hover:bg-blue-50/40 transition-colors shadow-xs"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="p-4 border-t border-slate-200/80 bg-white">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="relative flex items-center"
        >
          <input
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            disabled={isLoading || !selectedAnalysis}
            aria-label="Pertanyaan untuk konsultan AI"
            placeholder={
              selectedAnalysis
                ? "Tanyakan strategi lokasi, kompetitor, atau peluang..."
                : "Pilih lokasi analisis terlebih dahulu..."
            }
            className="w-full rounded-2xl border border-slate-200/90 bg-slate-50/60 pl-4 pr-12 py-3 text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition-colors disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="submit"
            aria-label="Kirim pertanyaan"
            disabled={!inputVal.trim() || isLoading || !selectedAnalysis}
            className="absolute right-1.5 h-9 w-9 rounded-xl bg-blue-600 text-white flex items-center justify-center hover:bg-blue-700 active:scale-95 transition-[background-color,transform] duration-150 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
