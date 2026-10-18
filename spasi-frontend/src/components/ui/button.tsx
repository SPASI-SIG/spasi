import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "tertiary" | "accent" | "outline" | "shell";
  size?: "sm" | "md" | "lg";
  as?: React.ElementType;
  href?: string;
  target?: string;
  rel?: string;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className = "",
      variant = "primary",
      size = "md",
      as: Component = "button",
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      "inline-flex items-center justify-center font-semibold transition-[transform,background-color,border-color,color,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 select-none";

    const variantStyles = {
      primary: "bg-accent hover:bg-accent-hover text-white shadow-xs rounded-inner",
      accent: "bg-accent hover:bg-accent-hover text-white shadow-xs rounded-inner",
      shell: "bg-shell hover:bg-shell/90 text-white shadow-xs rounded-inner",
      secondary: "bg-surface border border-border text-text-primary hover:bg-accent-soft rounded-inner shadow-xs",
      outline: "bg-surface border border-border text-text-primary hover:bg-accent-soft rounded-inner shadow-xs",
      tertiary: "text-accent hover:text-accent-hover bg-transparent hover:bg-accent-soft/60 rounded-inner",
    }[variant];

    const sizeStyles = {
      sm: "min-h-[40px] px-3.5 py-1.5 text-caption gap-1.5",
      md: "min-h-[40px] px-4 py-2 text-sm gap-2",
      lg: "min-h-[44px] h-[44px] px-4 py-2 text-sm gap-2",
    }[size];

    return (
      <Component
        ref={ref}
        disabled={disabled}
        className={cn(baseStyles, variantStyles, sizeStyles, className)}
        {...props}
      >
        {children}
      </Component>
    );
  }
);

Button.displayName = "Button";
