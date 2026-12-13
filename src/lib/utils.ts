import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/**
 * Validates external HTTPS URLs strictly (prevents javascript:, data:, http:, etc.).
 * Also optionally allows relative internal routes starting with `/games/` when specified.
 */
export function isValidHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

export function isValidThumbnailUrl(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.startsWith("/games/") || trimmed.startsWith("/assets/")) {
    return !trimmed.includes("..") && trimmed.length > 8;
  }
  return isValidHttpsUrl(trimmed);
}

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Recently";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
