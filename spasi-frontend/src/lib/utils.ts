import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatBalancedText(text: string): string {
  if (!text) return "";
  return text
    .replace(/\bJl\.\s+/g, "Jl.\u00A0")
    .replace(/\bKm\.\s+/g, "Km.\u00A0");
}
