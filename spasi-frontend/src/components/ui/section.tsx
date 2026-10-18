import * as React from "react";
import { cn } from "@/lib/utils";

export interface SectionProps extends React.HTMLAttributes<HTMLElement> {
  as?: React.ElementType;
}

export function Section({
  as: Component = "section",
  className,
  children,
  ...props
}: SectionProps) {
  return (
    <Component
      className={cn("flex flex-col gap-3 p-6 border-b border-border last:border-b-0", className)}
      {...props}
    >
      {children}
    </Component>
  );
}
