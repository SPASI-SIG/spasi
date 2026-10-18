import * as React from "react";
import type { FeasibilityClassification } from "@/types/spatial";
import { FEASIBILITY_PALETTE } from "@/lib/feasibility";
import { cn } from "@/lib/utils";

export interface ChipProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "status" | "category" | "neutral";
  classification?: FeasibilityClassification;
  dot?: boolean;
}

export function Chip({
  className = "",
  variant = "neutral",
  classification,
  dot = false,
  children,
  ...props
}: ChipProps) {
  let styleClasses = "bg-surface text-text-secondary border border-border";
  let dotClass: string | null = null;

  if (variant === "status" && classification) {
    const palette = FEASIBILITY_PALETTE[classification] ?? FEASIBILITY_PALETTE["Layak"];
    styleClasses = cn(palette.badge, "border");
    dotClass = palette.dotClass;
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption font-medium select-none",
        styleClasses,
        className
      )}
      {...props}
    >
      {dot && dotClass && (
        <span
          className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dotClass)}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
