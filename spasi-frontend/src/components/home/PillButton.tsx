"use client";

import * as React from "react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type PillButtonVariant = "primary" | "glass" | "ghost";
export type PillButtonSize = "sm" | "md";

export interface PillButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: PillButtonVariant;
  size?: PillButtonSize;
  withArrow?: boolean;
  icon?: React.ReactNode;
}

const VARIANT: Record<PillButtonVariant, string> = {
  primary: "bg-accent text-white hover:bg-accent-hover focus-visible:ring-accent",
  glass: "bg-white/15 text-white backdrop-blur-sm hover:bg-white/25 focus-visible:ring-white/80",
  ghost: "bg-slate-100 text-slate-800 hover:bg-slate-200/80 hover:text-slate-900 focus-visible:ring-accent",
};

const BUBBLE: Record<PillButtonVariant, string> = {
  primary: "bg-white/20 text-white group-hover:bg-white group-hover:text-accent",
  glass: "bg-white/15 text-white group-hover:bg-white group-hover:text-accent-hover",
  ghost: "bg-slate-900/10 text-slate-800 group-hover:bg-accent group-hover:text-white",
};

const SIZE: Record<PillButtonSize, { root: string; bubble: string; arrow: string }> = {
  sm: { root: "h-10 pl-4 pr-1.5 text-type-body gap-2", bubble: "h-7 w-7", arrow: "h-4 w-4" },
  md: { root: "h-11 pl-5 pr-1.5 text-type-body gap-2.5", bubble: "h-8 w-8", arrow: "h-4 w-4" },
};

export const PillButton = React.forwardRef<HTMLButtonElement, PillButtonProps>(function PillButton(
  { variant = "primary", size = "md", withArrow = false, icon, className, children, type = "button", ...rest },
  ref
) {
  const s = SIZE[size];
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        "group relative inline-flex shrink-0 items-center justify-center rounded-full font-semibold",
        "transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.97]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent",
        s.root,
        !withArrow && (size === "sm" ? "pr-3.5" : "pr-5"),
        VARIANT[variant],
        className
      )}
      {...rest}
    >
      {icon}
      <span>{children}</span>
      {withArrow && (
        <span
          aria-hidden="true"
          className={cn(
            "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full transition-colors duration-200",
            s.bubble,
            BUBBLE[variant]
          )}
        >
          <ArrowUpRight
            className={cn(
              "transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-5 group-hover:-translate-y-5",
              s.arrow
            )}
            strokeWidth={1.75}
          />
          <ArrowUpRight
            className={cn(
              "absolute -translate-x-5 translate-y-5 transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0 group-hover:translate-y-0",
              s.arrow
            )}
            strokeWidth={1.75}
          />
        </span>
      )}
    </button>
  );
});
