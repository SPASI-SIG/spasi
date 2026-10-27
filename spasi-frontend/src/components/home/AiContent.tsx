"use client";

import * as React from "react";
import { ArrowUp, Loader2, Sparkles, AlertCircle, RefreshCw, Lightbulb } from "lucide-react";
import type { RecentAnalysis } from "@/types/home";
import { FEASIBILITY_PALETTE, formatScore } from "@/lib/feasibility";
import { cn } from "@/lib/utils";
import { aiService } from "@/services/ai.service";
import { ApiError } from "@/lib/api-client";

export interface AiContentProps {
  selectedAnalysis: RecentAnalysis | null;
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
    prompt: "Bagaimana kepadatan kompetitor dan tingkat kejenuhan pasar dalam radius ini?",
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
              <span className="font-semibold text-slate-900 text-[11px] tabular-nums mt-0.5 shrink-0 bg-slate-100 rounded px-1.5 py-0.5">
                {numberedMatch[1]}
              </span>
              <div className="flex-1">{renderInlineFormatting(numberedMatch[2])}</div>
            </div>
          );
        }
        return (
          <p key={idx} className="leading-relaxed">
            {renderInlineFormatting(trimmed)}
          </p>
        );
      })}
    </div>
  );
}

export function AiContent({ selectedAnalysis }: AiContentProps) {
  const [inputVal, setInputVal] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = React.useState<string | null>(null);

  // Chat message history keyed by analysis_id
  const [chatHistory, setChatHistory] = React.useState<Record<string, ChatMessage[]>>({});

  const scrollBottomRef = React.useRef<HTMLDivElement | null>(null);

  const activeId = selectedAnalysis?.analysis_id ?? "global";
  const currentMessages = React.useMemo(() => {
    if (chatHistory[activeId]) {
      return chatHistory[activeId];
    }
    // Default initial greeting if no messages recorded yet
    const initialGreeting: ChatMessage = {
      id: "initial-greeting",
      sender: "ai",
      text: selectedAnalysis
        ? `Halo! Saya Konsultan Bisnis Virtual SPASI. Saya telah memuat konteks spasial untuk **${selectedAnalysis.title}** (Skor: ${formatScore(selectedAnalysis.score)}/100, ${selectedAnalysis.classification}). Silakan tanyakan analisis kelayakan, evaluasi kompetitor, atau proyeksi pasar untuk lokasi ini.`
        : "Halo! Saya Konsultan Bisnis Virtual SPASI. Silakan pilih salah satu lokasi analisis pada peta atau daftar untuk memulai konsultasi spasial.",
      timestamp: new Date().toISOString(),
      references: selectedAnalysis ? ["Overpass POI", "Jaringan Jalan", "Radius Catchment"] : undefined,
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
        const analysisData: Record<string, unknown> = {
          analysis_id: selectedAnalysis.analysis_id,
          title: selectedAnalysis.title,
          address: selectedAnalysis.address,
          business_type: selectedAnalysis.business_type,
          coordinates: selectedAnalysis.coordinates,
          radius_meters: selectedAnalysis.radius_meters,
          score: selectedAnalysis.score,
          classification: selectedAnalysis.classification,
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
          references: ["Overpass POI", "Jaringan Jalan", "Radius Catchment"],
        };

        setChatHistory((prev) => ({
          ...prev,
          [activeId]: [...(prev[activeId] ?? []), aiMsg],
        }));
      } catch (err) {
        const errMsg =
          err instanceof ApiError
            ? err.message
            : err instanceof Error
            ? err.message
            : "Gagal memproses konsultasi AI. Pastikan server terhubung.";

        setErrorMessage(errMsg);
        setLastFailedPrompt(text);
      } finally {
        setIsLoading(false);
      }
    },
    [inputVal, isLoading, selectedAnalysis, activeId, currentMessages]
  );

  return (
    <div className="flex flex-col h-full min-h-[500px]">
      {/* Header Context Indicator */}
      <div className="px-6 pt-5 pb-4 flex items-center justify-between gap-3 shrink-0 border-b border-slate-100 bg-white">
        <div className="flex min-w-0 flex-col">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Konteks Terikat
            </span>
          </div>
          <span className="mt-0.5 text-[14px] font-semibold text-slate-900 truncate">
            {selectedAnalysis?.title ?? "Pilih lokasi untuk konsultasi"}
          </span>
        </div>

        {selectedAnalysis && palette && (
          <div className="flex items-center gap-1.5 shrink-0 bg-slate-50 border border-slate-200/80 px-2.5 py-1 rounded-full">
            <span className={cn("h-2 w-2 rounded-full", palette.dotClass)} aria-hidden="true" />
            <span className="text-[12px] font-semibold tabular-nums text-slate-700">
              {formatScore(selectedAnalysis.score)}/100
            </span>
          </div>
        )}
      </div>

      {/* Suggested Quick Prompts */}
      {selectedAnalysis && !isLoading && (
        <div className="px-6 py-2.5 bg-slate-50/70 border-b border-slate-100 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          <div className="flex items-center gap-1 text-[11px] font-medium text-slate-400 shrink-0">
            <Lightbulb className="h-3 w-3 text-amber-500" />
            <span>Saran:</span>
          </div>
          {SUGGESTED_PROMPTS.map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => void handleSend(item.prompt)}
              className="text-[12px] whitespace-nowrap rounded-full bg-white border border-slate-200 px-3 py-1 text-slate-700 hover:border-blue-500 hover:text-blue-600 active:scale-[0.98] transition-all duration-150"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {/* Message Stream */}
      <div
        role="log"
        aria-live="polite"
        className="flex-1 overflow-y-auto px-6 pt-4 pb-6 space-y-5 text-[14px]"
      >
        {currentMessages.map((msg) => (
          <div
            key={msg.id}
            className={cn("flex flex-col", msg.sender === "user" ? "items-end" : "items-start")}
          >
            {msg.sender === "user" ? (
              <div className="max-w-[85%] rounded-2xl rounded-br-md bg-blue-600 px-4 py-2.5 text-white leading-relaxed text-[13.5px] shadow-sm">
                <p>{msg.text}</p>
              </div>
            ) : (
              <div className="max-w-[95%] rounded-2xl rounded-tl-md bg-slate-50 border border-slate-200/80 px-4 py-3.5 space-y-3 shadow-xs">
                <FormattedInsight text={msg.text} />

                {msg.references && msg.references.length > 0 && (
                  <div className="pt-2 border-t border-slate-200/60 flex items-center gap-1.5 text-[11px] text-slate-400">
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-blue-600" />
                    <span>
                      {msg.references.length} rujukan data: {msg.references.join(", ")}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {/* Loading Indicator */}
        {isLoading && (
          <div className="flex flex-col items-start animate-fade-in">
            <div className="max-w-[90%] rounded-2xl rounded-tl-md bg-blue-50/60 border border-blue-100 px-4 py-3 text-slate-700 flex items-center gap-3">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600 shrink-0" />
              <div className="text-[13px]">
                <span className="font-medium text-slate-900">Menganalisis data spasial...</span>
                <p className="text-[11px] text-slate-500">Mengkalkulasi matriks Overpass POI & catchment buffer</p>
              </div>
            </div>
          </div>
        )}

        {/* Error Alert Display */}
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/90 p-3.5 text-xs text-rose-800"
          >
            <div className="flex items-start gap-2 min-w-0">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <span className="font-semibold">Terjadi Kendala: </span>
                <span>{errorMessage}</span>
              </div>
            </div>

            {lastFailedPrompt && (
              <button
                type="button"
                onClick={() => void handleSend(lastFailedPrompt)}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-700 active:scale-[0.97] transition-all shrink-0"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Coba Lagi</span>
              </button>
            )}
          </div>
        )}

        <div ref={scrollBottomRef} />
      </div>

      {/* Input Action Bar */}
      <div className="px-4 pb-4 pt-2 bg-white border-t border-slate-100 shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="flex items-center gap-2 rounded-full border border-slate-200 bg-white pl-4 pr-1.5 py-1.5 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600/20 transition-all duration-150"
        >
          <input
            type="text"
            value={inputVal}
            disabled={isLoading || !selectedAnalysis}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder={
              selectedAnalysis
                ? `Tanyakan analisis untuk ${selectedAnalysis.title}...`
                : "Pilih lokasi analisis pada peta terlebih dahulu..."
            }
            aria-label="Pertanyaan untuk konsultan AI"
            className="flex-1 bg-transparent py-1.5 text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:cursor-not-allowed disabled:placeholder:text-slate-300"
          />
          <button
            type="submit"
            aria-label="Kirim pertanyaan"
            disabled={!inputVal.trim() || isLoading || !selectedAnalysis}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 active:scale-[0.97] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowUp className="h-4 w-4" strokeWidth={2} />
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
