"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import React, { useRef } from "react";
import { useCircularTransition } from "@/components/providers/CircularTransitionProvider";

interface KineticArrowButtonProps {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "dark";
  size?: "sm" | "md" | "lg";
  className?: string;
  onClick?: () => void;
}

const sizeClasses = {
  sm: "px-4 py-2 text-sm gap-2.5",
  md: "px-6 py-3 text-sm sm:text-base gap-3",
  lg: "px-7 py-3.5 text-base sm:text-lg gap-3.5",
};

const bubbleSizes = {
  sm: "h-6 w-6",
  md: "h-7 w-7",
  lg: "h-8 w-8",
};

const arrowSizes = {
  sm: "h-3 w-3",
  md: "h-3.5 w-3.5",
  lg: "h-4 w-4",
};

const variantClasses = {
  primary:
    "bg-blue-600 text-white hover:bg-blue-700 focus-visible:ring-blue-600",
  secondary:
    "bg-slate-200/70 text-slate-800 hover:bg-slate-200 focus-visible:ring-slate-400",
  dark: "bg-white text-slate-900 hover:bg-slate-100 focus-visible:ring-white",
};

const bubbleVariantClasses = {
  primary:
    "bg-white/20 text-white group-hover:bg-white group-hover:text-blue-600",
  secondary:
    "bg-slate-900/10 text-slate-800 group-hover:bg-slate-900 group-hover:text-white",
  dark: "bg-slate-900/10 text-slate-900 group-hover:bg-blue-600 group-hover:text-white",
};

export function KineticArrowButton({
  href,
  children,
  variant = "primary",
  size = "md",
  className = "",
  onClick,
}: KineticArrowButtonProps) {
  const bubbleRef = useRef<HTMLSpanElement>(null);
  const { navigateWithCircle } = useCircularTransition();

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (onClick) onClick();

    if (href.startsWith("/login") || href.startsWith("/register")) {
      e.preventDefault();
      const rect = bubbleRef.current?.getBoundingClientRect();
      const x = rect ? rect.left + rect.width / 2 : e.clientX || window.innerWidth / 2;
      const y = rect ? rect.top + rect.height / 2 : e.clientY || window.innerHeight / 2;
      navigateWithCircle(href, { x, y }, { direction: "forward" });
    }
  };

  return (
    <Link
      href={href}
      onClick={handleClick}
      className={`group relative inline-flex items-center justify-center rounded-full font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
    >
      <span>{children}</span>
      <span
        ref={bubbleRef}
        aria-hidden="true"
        className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full transition-colors duration-200 ${bubbleSizes[size]} ${bubbleVariantClasses[variant]}`}
      >
        <ArrowUpRight
          className={`transition-transform duration-300 ease-out group-hover:translate-x-5 group-hover:-translate-y-5 ${arrowSizes[size]}`}
        />
        <ArrowUpRight
          className={`absolute -translate-x-5 translate-y-5 transition-transform duration-300 ease-out group-hover:translate-x-0 group-hover:translate-y-0 ${arrowSizes[size]}`}
        />
      </span>
    </Link>
  );
}
