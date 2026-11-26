import { Compass } from "lucide-react";

interface BrowserWindowBarProps {
  url: string;
}

export function BrowserWindowBar({ url }: BrowserWindowBarProps) {
  return (
    <div className="grid h-10 sm:h-11 shrink-0 grid-cols-[44px_1fr_44px] items-center gap-3 border-b border-slate-200/80 bg-slate-50/90 px-4 sm:px-5">
      <div className="flex items-center gap-1.5" aria-hidden="true">
        <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
      </div>

      <div className="flex justify-center min-w-0">
        <div className="inline-flex max-w-full items-center gap-2 rounded-lg border border-slate-200/80 bg-white px-3.5 py-1">
          <Compass className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span className="truncate font-mono text-[11px] text-slate-600">{url}</span>
        </div>
      </div>

      <div aria-hidden="true" />
    </div>
  );
}
