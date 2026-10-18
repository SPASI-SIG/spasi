"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useIsDesktop } from "@/hooks/use-is-desktop";
import { cn } from "@/lib/utils";

export interface PortfolioPanelProps {
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSheetHeightChange?: (height: number) => void;
  children?: React.ReactNode;
  className?: string;
}

export function PortfolioPanel({
  isOpen = true,
  onOpenChange,
  onSheetHeightChange,
  children,
  className,
}: PortfolioPanelProps) {
  const isDesktop = useIsDesktop();
  const sheetRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (isDesktop || !isOpen || !sheetRef.current) {
      onSheetHeightChange?.(0);
      return;
    }

    const updateHeight = () => {
      if (sheetRef.current) {
        onSheetHeightChange?.(sheetRef.current.offsetHeight);
      }
    };

    updateHeight();

    const observer = new ResizeObserver(updateHeight);
    observer.observe(sheetRef.current);
    return () => observer.disconnect();
  }, [isDesktop, isOpen, onSheetHeightChange]);

  if (isDesktop) {
    return (
      <aside
        aria-label="Panel informasi lokasi"
        tabIndex={0}
        className={cn(
          "w-panel wide:w-panel-wide shrink-0 bg-surface border border-border rounded-card shadow-sm scroll-thin overflow-y-auto overscroll-contain [scrollbar-gutter:stable] data-lenis-prevent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent flex flex-col h-full",
          className
        )}
      >
        {children}
      </aside>
    );
  }

  return (
    <Dialog.Root open={isOpen} onOpenChange={onOpenChange} modal={false}>
      <Dialog.Portal>
        <Dialog.Content
          ref={sheetRef}
          aria-label="Panel informasi lokasi"
          className="fixed inset-x-0 bottom-0 z-40 max-h-[70vh] sm:max-h-[60vh] rounded-t-card bg-surface border-t border-x border-border shadow-floating overflow-hidden flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Dialog.Title className="sr-only">Panel Informasi Lokasi</Dialog.Title>
          <Dialog.Description className="sr-only">
            Informasi detail dan telemetri lokasi terpilih
          </Dialog.Description>

          {/* Drag Pill & Close Button Header */}
          <div className="relative flex items-center justify-center p-3 border-b border-border bg-surface shrink-0">
            <div className="h-1.5 w-12 rounded-full bg-border" aria-hidden="true" />
            <Dialog.Close asChild>
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 flex min-h-[40px] min-w-[40px] items-center justify-center rounded-inner text-text-tertiary hover:text-text-primary hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                aria-label="Tutup panel informasi"
              >
                <X className="h-5 w-5" />
              </button>
            </Dialog.Close>
          </div>

          <div
            tabIndex={0}
            className="flex-1 overflow-y-auto overscroll-contain [scrollbar-gutter:stable] scroll-thin data-lenis-prevent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {children}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
