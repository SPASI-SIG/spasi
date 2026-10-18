import type { Config } from "tailwindcss";

const config: Config = {
  future: {
    hoverOnlyWhenSupported: true,
  },
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      screens: {
        wide: "1600px",
      },
      width: {
        sidebar: "var(--sidebar-w)",
        panel: "var(--panel-w)",
        "panel-wide": "var(--panel-w-wide)",
      },
      minWidth: {
        sidebar: "var(--sidebar-w)",
        panel: "var(--panel-w)",
        "panel-wide": "var(--panel-w-wide)",
      },
      maxWidth: {
        sidebar: "var(--sidebar-w)",
        panel: "var(--panel-w)",
        "panel-wide": "var(--panel-w-wide)",
      },
      colors: {
        canvas: "rgb(var(--canvas) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        border: "rgb(var(--border) / <alpha-value>)",
        "text-primary": "rgb(var(--text-primary) / <alpha-value>)",
        "text-secondary": "rgb(var(--text-secondary) / <alpha-value>)",
        "text-tertiary": "rgb(var(--text-tertiary) / <alpha-value>)",
        accent: {
          DEFAULT: "rgb(var(--accent) / <alpha-value>)",
          hover: "rgb(var(--accent-hover) / <alpha-value>)",
          soft: "rgb(var(--accent-soft) / <alpha-value>)",
        },
        "on-accent": "rgb(var(--on-accent) / <alpha-value>)",
        sidebar: {
          DEFAULT: "rgb(var(--sidebar) / <alpha-value>)",
          label: "rgb(var(--sidebar-label) / <alpha-value>)",
          active: "rgb(var(--sidebar-active) / <alpha-value>)",
        },
        tier: {
          success: {
            text: "rgb(var(--tier-success-text) / <alpha-value>)",
            bg: "rgb(var(--tier-success-bg) / <alpha-value>)",
            dot: "rgb(var(--tier-success-dot) / <alpha-value>)",
            subtle: "rgb(var(--tier-success-subtle) / <alpha-value>)",
            border: "rgb(var(--tier-success-border) / <alpha-value>)",
          },
          warning: {
            text: "rgb(var(--tier-warning-text) / <alpha-value>)",
            bg: "rgb(var(--tier-warning-bg) / <alpha-value>)",
            dot: "rgb(var(--tier-warning-dot) / <alpha-value>)",
            subtle: "rgb(var(--tier-warning-subtle) / <alpha-value>)",
            border: "rgb(var(--tier-warning-border) / <alpha-value>)",
          },
          danger: {
            text: "rgb(var(--tier-danger-text) / <alpha-value>)",
            bg: "rgb(var(--tier-danger-bg) / <alpha-value>)",
            dot: "rgb(var(--tier-danger-dot) / <alpha-value>)",
            subtle: "rgb(var(--tier-danger-subtle) / <alpha-value>)",
            border: "rgb(var(--tier-danger-border) / <alpha-value>)",
          },
        },
        status: {
          success: {
            text: "rgb(var(--tier-success-text) / <alpha-value>)",
            bg: "rgb(var(--tier-success-bg) / <alpha-value>)",
            dot: "rgb(var(--tier-success-dot) / <alpha-value>)",
            subtle: "rgb(var(--tier-success-subtle) / <alpha-value>)",
            border: "rgb(var(--tier-success-border) / <alpha-value>)",
          },
          warning: {
            text: "rgb(var(--tier-warning-text) / <alpha-value>)",
            bg: "rgb(var(--tier-warning-bg) / <alpha-value>)",
            dot: "rgb(var(--tier-warning-dot) / <alpha-value>)",
            subtle: "rgb(var(--tier-warning-subtle) / <alpha-value>)",
            border: "rgb(var(--tier-warning-border) / <alpha-value>)",
          },
          danger: {
            text: "rgb(var(--tier-danger-text) / <alpha-value>)",
            bg: "rgb(var(--tier-danger-bg) / <alpha-value>)",
            dot: "rgb(var(--tier-danger-dot) / <alpha-value>)",
            subtle: "rgb(var(--tier-danger-subtle) / <alpha-value>)",
            border: "rgb(var(--tier-danger-border) / <alpha-value>)",
          },
        },
      },
      fontSize: {
        "card-title": ["18px", { lineHeight: "1.4", fontWeight: "600" }],
        label: ["15px", { lineHeight: "1.5", fontWeight: "400" }],
        value: ["20px", { lineHeight: "1.3", fontWeight: "500" }],
        kpi: ["72px", { lineHeight: "1.0", fontWeight: "600" }],
        "kpi-unit": ["24px", { lineHeight: "1.0", fontWeight: "400" }],
        caption: ["13px", { lineHeight: "1.4", fontWeight: "500" }],
      },
      borderRadius: {
        card: "var(--radius-card)",
        inner: "var(--radius-inner)",
      },
      fontFamily: {
        display: ["var(--font-display)", "'Venera'", "sans-serif"],
        sans: ["var(--font-body)", "'Host Grotesk'", "sans-serif"],
        mono: ["'Iosevka'", "monospace"],
      },
      boxShadow: {
        sm: "var(--shadow-sm)",
        subtle: "0 1px 3px 0 rgba(0, 0, 0, 0.04)",
        floating: "0 12px 32px -4px rgba(15, 23, 42, 0.06), 0 4px 12px -2px rgba(15, 23, 42, 0.03)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0", opacity: "0" },
          to: { height: "var(--radix-accordion-content-height)", opacity: "1" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)", opacity: "1" },
          to: { height: "0", opacity: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
        "accordion-up": "accordion-up 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
