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
        "flex h-[44px] items-center justify-between py-1 border-0",
        className
      )}
      {...props}
    >
      <span className="text-body text-text-secondary font-normal">{label}</span>
      <span className="text-param-value font-medium text-text-primary tabular-nums">{value}</span>
    </div>
  );
}
