export interface RecentlyPlayedEntry {
  id: string;
  slug: string;
  launchedAt: number;
}

const VISITOR_NAME_KEY = "gamehub_visitor_name";
const RECENTLY_PLAYED_KEY = "gamehub_recently_played";
const MAX_RECENT_GAMES = 10;

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function getSavedVisitorName(): string {
  if (!isBrowser()) return "";
  try {
    return window.localStorage.getItem(VISITOR_NAME_KEY)?.trim() ?? "";
  } catch {
    return "";
  }
}

export function saveVisitorName(name: string): string {
  const cleaned = name.trim().slice(0, 32);
  if (!isBrowser() || !cleaned) return cleaned;
  try {
    window.localStorage.setItem(VISITOR_NAME_KEY, cleaned);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
  return cleaned;
}

export function getRecentlyPlayed(): RecentlyPlayedEntry[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(RECENTLY_PLAYED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is RecentlyPlayedEntry =>
          Boolean(item) &&
          typeof item.id === "string" &&
          typeof item.slug === "string" &&
          typeof item.launchedAt === "number"
      )
      .sort((a, b) => b.launchedAt - a.launchedAt)
      .slice(0, MAX_RECENT_GAMES);
  } catch {
    return [];
  }
}

export function recordRecentlyPlayed(id: string, slug: string): RecentlyPlayedEntry[] {
  const current = getRecentlyPlayed();
  const filtered = current.filter((item) => item.id !== id && item.slug !== slug);
  const updated: RecentlyPlayedEntry[] = [
    { id, slug, launchedAt: Date.now() },
    ...filtered,
  ].slice(0, MAX_RECENT_GAMES);

  if (isBrowser()) {
    try {
      window.localStorage.setItem(RECENTLY_PLAYED_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
  }
  return updated;
}

export function clearRecentlyPlayed(): RecentlyPlayedEntry[] {
  if (isBrowser()) {
    try {
      window.localStorage.removeItem(RECENTLY_PLAYED_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return [];
}
