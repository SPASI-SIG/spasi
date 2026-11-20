"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowUp,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sparkles,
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
    <div className="space-y-2 text-slate-800 leading-relaxed text-[13.5px]">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-0.5" />;
        }
        if (trimmed.startsWith("### ")) {
          return (
            <h4 key={idx} className="font-display font-bold tracking-tight text-[14px] text-slate-900 pt-1">
              {trimmed.replace(/^###\s*/, "")}
            </h4>
          );
        }
        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="h-1.5 w-1.5 rounded-full bg-accent mt-2 shrink-0" />
              <div className="flex-1">{renderInlineFormatting(trimmed.replace(/^[-*]\s*/, ""))}</div>
            </div>
          );
        }
        const numberedMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
        if (numberedMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-0.5 pt-0.5">
              <span className="font-bold text-accent shrink-0 tabular-nums">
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
  const hasUserMessages = Boolean(chatHistory[activeId]?.some((m) => m.sender === "user"));

  const currentMessages = React.useMemo(() => {
    if (chatHistory[activeId] && chatHistory[activeId].length > 0) {
      return chatHistory[activeId];
    }
    const initialGreeting: ChatMessage = {
      id: `init-${activeId}`,
      sender: "ai",
      text: selectedAnalysis
        ? `Halo! Saya Konsultan Bisnis AI SPASI. Anda sedang mengevaluasi **${selectedAnalysis.title}** (${SECTOR_LABEL[selectedAnalysis.business_type]}) dengan radius **${selectedAnalysis.radius_meters.toLocaleString("id-ID")}m**. Pilih topik di bawah atau ajukan pertanyaan langsung.`
        : "Halo! Saya Konsultan Bisnis Virtual SPASI. Pilih salah satu lokasi analisis pada peta atau daftar untuk memulai konsultasi spasial.",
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

  return (
    <div className="flex flex-col h-full min-h-[480px]">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3">
        <div className="flex min-w-0 flex-col">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
            Konteks Analisis
          </span>
          <span className="truncate text-[13.5px] font-semibold text-slate-900 mt-0.5">
            {selectedAnalysis ? selectedAnalysis.title : "Pilih lokasi pada peta"}
          </span>
          {selectedAnalysis && (
            <span className="text-[11.5px] text-slate-600 font-mono tabular-nums mt-0.5">
              {SECTOR_LABEL[selectedAnalysis.business_type]} · {selectedAnalysis.radius_meters.toLocaleString("id-ID")}m
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {selectedAnalysis && palette && (
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums",
                palette.badge
              )}
            >
              <span className={cn("h-1.5 w-1.5 rounded-full", palette.dotClass)} aria-hidden="true" />
              {formatScore(selectedAnalysis.score)} · {selectedAnalysis.classification}
            </span>
          )}
          {hasUserMessages && (
            <button
              type="button"
              onClick={handleResetChat}
              aria-label="Ulang percakapan"
              title="Ulang percakapan"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900 active:scale-[0.97] transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div
        role="log"
        aria-live="polite"
        aria-label="Riwayat percakapan konsultan AI"
        className="flex-1 overflow-y-auto px-5 py-4 space-y-4 scroll-thin"
      >
        {currentMessages.map((msg) => (
          <div
            key={msg.id}
            className={cn("flex flex-col", msg.sender === "user" ? "items-end" : "items-start")}
          >
            {msg.sender === "user" ? (
              <div className="max-w-[85%] rounded-2xl rounded-br-md bg-accent px-4 py-2.5 text-white leading-relaxed text-[13.5px] shadow-xs">
                {msg.text}
              </div>
            ) : (
              <div className="max-w-[96%] rounded-2xl rounded-tl-md bg-slate-50 border border-slate-200 px-4 py-3.5 space-y-3">
                <div className="flex items-center gap-1.5 text-accent">
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  <span className="text-[11px] font-bold uppercase tracking-wider">
                    Konsultan Spasial SPASI
                  </span>
                </div>

                <FormattedInsight text={msg.text} />

                {msg.references && msg.references.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-slate-200/80">
                    <span className="text-[11px] text-slate-600 font-semibold">Sumber:</span>
                    {msg.references.map((ref, idx) => (
                      <span
                        key={idx}
                        className="rounded-md bg-white border border-slate-300/80 px-2 py-0.5 text-[11px] text-slate-700 font-mono"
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

        {selectedAnalysis && !hasUserMessages && !isLoading && (
          <div className="pt-1 space-y-2">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Mulai Konsultasi Cepat
            </span>
            <div className="grid grid-cols-1 gap-2">
              {SUGGESTED_PROMPTS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => void handleSend(item.prompt)}
                    className="group flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left hover:border-accent-border hover:bg-accent-soft/40 active:scale-[0.98] transition-[background-color,border-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent-soft border border-accent-border text-accent group-hover:bg-accent group-hover:text-white transition-colors">
                      <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="block font-display text-[13.5px] font-bold tracking-tight text-slate-900">
                        {item.label}
                      </span>
                      <span className="block text-[12px] text-slate-600 leading-snug mt-0.5">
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
            <div className="max-w-[90%] rounded-2xl rounded-tl-md bg-accent-soft border border-accent-border px-4 py-3 text-slate-800 flex items-center gap-2.5">
              <Loader2 className="h-4 w-4 animate-spin text-accent shrink-0" aria-hidden="true" />
              <span className="text-[13px] font-medium text-slate-800">
                Menganalisis matriks kuadran &amp; kompetitor nyata…
              </span>
            </div>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-[12.5px] text-rose-900 space-y-2"
          >
            <div className="flex items-start gap-2 min-w-0">
              <AlertCircle className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="flex-1 break-words leading-relaxed">{errorMessage}</span>
            </div>
            {lastFailedPrompt && (
              <button
                type="button"
                onClick={() => void handleSend(lastFailedPrompt)}
                className="inline-flex items-center gap-1.5 font-semibold text-rose-800 hover:text-rose-950 underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 rounded"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" /> Coba kirim ulang
              </button>
            )}
          </div>
        )}

        <div ref={scrollBottomRef} />
      </div>

      {selectedAnalysis && hasUserMessages && !isLoading && (
        <div className="px-5 py-2.5 border-t border-slate-200/80 bg-slate-50/70">
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_PROMPTS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => void handleSend(item.prompt)}
                className="rounded-full bg-white border border-slate-300 px-3 py-1 text-[11.5px] font-semibold text-slate-700 hover:border-accent-border hover:text-accent hover:bg-accent-soft/60 active:scale-[0.97] transition-[background-color,border-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="p-4 border-t border-slate-200 bg-white">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="relative flex items-center rounded-2xl border border-slate-300 bg-white focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20 transition-[border-color,box-shadow] duration-150"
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
            className="w-full rounded-2xl bg-transparent pl-4 pr-12 py-3 text-[13.5px] text-slate-900 placeholder:text-slate-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="submit"
            aria-label="Kirim pertanyaan"
            disabled={!inputVal.trim() || isLoading || !selectedAnalysis}
            className={cn(
              "absolute right-1.5 h-9 w-9 rounded-xl flex items-center justify-center active:scale-95 transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1",
              !inputVal.trim() || isLoading || !selectedAnalysis
                ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                : "bg-accent text-white hover:bg-accent-hover"
            )}
          >
            <ArrowUp className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
