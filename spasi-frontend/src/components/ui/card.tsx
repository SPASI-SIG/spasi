import * as React from "react";
import { cn } from "@/lib/utils";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "softAccent";
  as?: React.ElementType;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className = "", variant = "default", as: Component = "div", children, ...props }, ref) => {
    const variantStyles =
      variant === "softAccent"
        ? "bg-accent-soft border-blue-200 text-text-primary"
        : "bg-surface border-border text-text-primary";

    return (
      <Component
        ref={ref}
        className={cn("rounded-card border shadow-sm p-5", variantStyles, className)}
        {...props}
      >
        {children}
      </Component>
    );
  }
);

Card.displayName = "Card";
