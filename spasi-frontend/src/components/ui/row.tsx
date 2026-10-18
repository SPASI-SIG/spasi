import * as React from "react";
import { cn } from "@/lib/utils";

export interface RowProps extends React.HTMLAttributes<HTMLDivElement> {
  label: React.ReactNode;
  value: React.ReactNode;
}

export function Row({ label, value, className, ...props }: RowProps) {
  return (
    <div
      className={cn(
        "flex h-[56px] items-center justify-between py-3 border-b border-border last:border-b-0",
        className
      )}
      {...props}
    >
      <span className="text-[15px] text-text-secondary font-normal">{label}</span>
      <span className="text-[20px] font-medium text-text-primary tabular-nums">{value}</span>
    </div>
  );
}
