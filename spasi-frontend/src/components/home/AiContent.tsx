"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowUp,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Target,
  TrendingUp,
} from "lucide-react";
import type { RecentAnalysis } from "@/types/home";
import type { SpatialScanResult } from "@/types/scan";
import type { BusinessType } from "@/types/spatial";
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

const SECTOR_LABEL: Record<BusinessType, string> = {
  fnb: "Kuliner (F&B)",
  retail: "Ritel",
  services: "Jasa",
};

const SUGGESTED_PROMPTS = [
  {
    label: "Analisis Kompetitor",
    summary: "Identifikasi 3 pesaing terdekat dan celah diferensiasi produk.",
    icon: Target,
    prompt: "Siapa 3 kompetitor terdekat dan terberat saya di sini, dan apa strategi diferensiasinya?",
  },
  {
    label: "Peluang & Trafik",
    summary: "Evaluasi potensi arus pengunjung dan jam operasional optimal.",
    icon: TrendingUp,
    prompt: "Bagaimana potensi pasar, arus lalu lintas, dan jam operasional paling potensial?",
  },
  {
    label: "Mitigasi Risiko",
    summary: "Petakan faktor risiko lokasi dan langkah antisipasi praktis.",
    icon: ShieldAlert,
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
    <div className="space-y-2.5 text-slate-800 text-type-body">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }
        if (trimmed.startsWith("### ")) {
          return (
            <h4 key={idx} className="font-display font-semibold text-type-body text-slate-900 pt-1.5">
              {trimmed.replace(/^###\s*/, "")}
            </h4>
          );
        }
        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-1">
              <span className="h-1.5 w-1.5 rounded-full bg-accent mt-[10px] shrink-0" />
              <div className="flex-1">{renderInlineFormatting(trimmed.replace(/^[-*]\s*/, ""))}</div>
            </div>
          );
        }
        const numberedMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
        if (numberedMatch) {
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-0.5 pt-0.5">
              <span className="font-semibold text-accent shrink-0 tabular-nums">
                {numberedMatch[1]}.
              </span>
              <div className="flex-1">{renderInlineFormatting(numberedMatch[2])}</div>
            </div>
          );
        }
        return (
          <p key={idx}>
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
  const hasUserMessages = Boolean(chatHistory[activeId]?.some((m) => m.sender === "user"));

  const currentMessages = React.useMemo(() => {
    if (chatHistory[activeId] && chatHistory[activeId].length > 0) {
      return chatHistory[activeId];
    }
    const initialGreeting: ChatMessage = {
      id: `init-${activeId}`,
      sender: "ai",
      text: selectedAnalysis
        ? "Halo! Tanyakan apa saja mengenai kompetitor, potensi trafik, atau risiko lokasi ini."
        : "Halo! Pilih salah satu lokasi analisis pada peta atau daftar untuk memulai konsultasi spasial.",
      timestamp: new Date().toISOString(),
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

  const handleResetChat = () => {
    setChatHistory((prev) => {
      const next = { ...prev };
      delete next[activeId];
      return next;
    });
    setErrorMessage(null);
    setLastFailedPrompt(null);
  };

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

  const radiusLabel = selectedAnalysis
    ? selectedAnalysis.radius_meters >= 1000
      ? `${(selectedAnalysis.radius_meters / 1000).toFixed(1).replace(".", ",")} km`
      : `${selectedAnalysis.radius_meters.toLocaleString("id-ID")} m`
    : null;

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 bg-slate-50/80 px-[32px] py-[16px] sm:px-[48px] sm:py-[20px]">
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-type-body font-semibold text-slate-900">
            {selectedAnalysis ? selectedAnalysis.title : "Pilih lokasi pada peta"}
          </span>
          {selectedAnalysis && (
            <span className="text-type-secondary text-slate-500 font-sans tabular-nums mt-0.5">
              {SECTOR_LABEL[selectedAnalysis.business_type]} · {radiusLabel}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {selectedAnalysis && palette && (
            <span className="inline-flex items-center gap-2 text-type-label font-semibold text-slate-800 tabular-nums">
              <span className={cn("h-2 w-2 rounded-full", palette.dotClass)} aria-hidden="true" />
              {formatScore(selectedAnalysis.score)} · {selectedAnalysis.classification}
            </span>
          )}
          {hasUserMessages && (
            <button
              type="button"
              onClick={handleResetChat}
              aria-label="Ulang percakapan"
              title="Ulang percakapan"
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 active:scale-[0.97] transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div
        role="log"
        aria-live="polite"
        aria-label="Riwayat percakapan konsultan AI"
        tabIndex={0}
        data-lenis-prevent
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-[32px] py-[16px] sm:px-[48px] sm:py-[24px] space-y-6 scroll-thin focus-visible:outline-none"
      >
        {currentMessages.map((msg) => (
          <div
            key={msg.id}
            className={cn("flex flex-col", msg.sender === "user" ? "items-end" : "items-start")}
          >
            {msg.sender === "user" ? (
              <div className="max-w-[85%] rounded-2xl rounded-br-md bg-accent px-4 py-3 text-white text-type-body shadow-xs">
                {msg.text}
              </div>
            ) : (
              <div className="w-full space-y-2.5">
                <FormattedInsight text={msg.text} />

                {msg.references && msg.references.length > 0 && (
                  <p className="text-type-label text-slate-400 pt-1">
                    Sumber: {msg.references.join(" · ")}
                  </p>
                )}
              </div>
            )}
          </div>
        ))}

        {selectedAnalysis && !hasUserMessages && !isLoading && (
          <div className="pt-2 space-y-3">
            <h3 className="text-type-secondary font-semibold text-slate-500">
              Topik cepat
            </h3>
            <div className="grid grid-cols-1 gap-2.5">
              {SUGGESTED_PROMPTS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => void handleSend(item.prompt)}
                    className="group flex items-start gap-3.5 rounded-2xl bg-slate-50/90 px-4 py-3.5 text-left hover:bg-accent-soft/70 active:scale-[0.98] transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <Icon
                      className="h-4 w-4 shrink-0 text-accent mt-1"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="block font-display text-type-body font-semibold text-slate-900">
                        {item.label}
                      </span>
                      <span className="block text-type-secondary text-slate-600 mt-0.5">
                        {item.summary}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {isLoading && (
          <div role="status" className="flex items-start">
            <div className="max-w-[90%] rounded-2xl bg-accent-soft/80 px-4 py-3 text-slate-800 flex items-center gap-2.5">
              <Loader2 className="h-4 w-4 animate-spin text-accent shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="text-type-secondary font-medium text-slate-800">
                Menganalisis matriks kuadran &amp; kompetitor nyata…
              </span>
            </div>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="rounded-2xl bg-rose-50 p-4 text-type-secondary text-rose-900 space-y-2"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <AlertCircle className="h-4 w-4 text-rose-700 shrink-0 mt-1" strokeWidth={1.75} aria-hidden="true" />
              <span className="flex-1 break-words">{errorMessage}</span>
            </div>
            {lastFailedPrompt && (
              <button
                type="button"
                onClick={() => void handleSend(lastFailedPrompt)}
                className="inline-flex items-center gap-1.5 font-semibold text-type-body text-rose-800 hover:text-rose-950 underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 rounded"
              >
                <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" /> Coba kirim ulang
              </button>
            )}
          </div>
        )}

        <div ref={scrollBottomRef} />
      </div>

      {selectedAnalysis && hasUserMessages && !isLoading && (
        <div className="px-[32px] py-[12px] sm:px-[48px]">
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_PROMPTS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => void handleSend(item.prompt)}
                className="rounded-full bg-slate-100 px-3.5 py-1.5 text-type-label font-medium text-slate-700 hover:text-accent hover:bg-accent-soft active:scale-[0.97] transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="px-[32px] py-[16px] sm:px-[48px] sm:py-[24px] bg-white">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="relative flex items-center rounded-2xl border border-slate-200/90 bg-white focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20 transition-[border-color,box-shadow] duration-150"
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
            className="w-full rounded-2xl bg-transparent pl-4 pr-12 py-3 text-type-body text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="submit"
            aria-label="Kirim pertanyaan"
            disabled={!inputVal.trim() || isLoading || !selectedAnalysis}
            className={cn(
              "absolute right-2 h-9 w-9 rounded-xl flex items-center justify-center active:scale-95 transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1",
              !inputVal.trim() || isLoading || !selectedAnalysis
                ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                : "bg-accent text-white hover:bg-accent-hover"
            )}
          >
            <ArrowUp className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
