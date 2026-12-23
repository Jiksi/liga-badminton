import { prisma } from "@/lib/prisma";
import { DEFAULT_THEME_COLOR, normalizeHexColor } from "@/lib/themes";

export interface ServerLeagueSettings {
  leagueName: string;
  subtitle: string;
  venue: string;
  playDay: string;
  logoUrl: string | null;
  themeColor: string;
  updatedAt: number;
}

export const DEFAULT_SERVER_LEAGUE_SETTINGS: ServerLeagueSettings = {
  leagueName: "Liga Badminton Kantor",
  subtitle: "Rabu Rutin • 2 Set × 21 Poin • Ganda Fleksibel",
  venue: "GOR Badminton Kantor",
  playDay: "Rabu",
  logoUrl: null,
  themeColor: DEFAULT_THEME_COLOR,
  updatedAt: 0,
};

export async function getLeagueSettings(): Promise<ServerLeagueSettings> {
  try {
    const row = await prisma.leagueSetting.findUnique({
      where: { id: 1 },
    });
    if (!row) {
      return DEFAULT_SERVER_LEAGUE_SETTINGS;
    }
    return {
      leagueName: row.leagueName?.trim() || DEFAULT_SERVER_LEAGUE_SETTINGS.leagueName,
      subtitle: row.subtitle ?? DEFAULT_SERVER_LEAGUE_SETTINGS.subtitle,
      venue: row.venue ?? DEFAULT_SERVER_LEAGUE_SETTINGS.venue,
      playDay: row.playDay || DEFAULT_SERVER_LEAGUE_SETTINGS.playDay,
      logoUrl: row.logoUrl || null,
      themeColor: normalizeHexColor(row.themeColor),
      updatedAt: row.updatedAt ? row.updatedAt.getTime() : 0,
    };
  } catch {
    // Graceful fallback during static/Docker build before SQLite tables exist
    return DEFAULT_SERVER_LEAGUE_SETTINGS;
  }
}

export function getSettingsVersion(
  settings: Pick<ServerLeagueSettings, "updatedAt">
): string {
  return settings.updatedAt > 0 ? String(settings.updatedAt) : "default";
}

export function getShortLeagueName(leagueName: string): string {
  const clean = leagueName.trim() || "Liga Badminton";
  if (clean.length <= 24) return clean;
  const words = clean.split(/\s+/);
  let short = "";
  for (const word of words) {
    const candidate = short ? `${short} ${word}` : word;
    if (candidate.length > 24) break;
    short = candidate;
  }
  return short || clean.slice(0, 24);
}
