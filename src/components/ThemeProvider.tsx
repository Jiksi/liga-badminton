"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  computeThemeTokens,
  DEFAULT_THEME_COLOR,
  normalizeHexColor,
} from "@/lib/themes";

export type ThemeMode = "light" | "dark";

export interface LeagueSettingsState {
  leagueName: string;
  subtitle: string;
  venue: string;
  playDay: string;
  logoUrl: string | null;
  themeColor: string;
  updatedAt?: number;
}

const DEFAULT_SETTINGS: LeagueSettingsState = {
  leagueName: "Liga Badminton Kantor",
  subtitle: "Rabu Rutin • 2 Set × 21 Poin",
  venue: "GOR Badminton Kantor",
  playDay: "Rabu",
  logoUrl: null,
  themeColor: DEFAULT_THEME_COLOR,
  updatedAt: 0,
};

interface ThemeContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => void;
  leagueSettings: LeagueSettingsState;
  setLeagueSettingsState: (next: LeagueSettingsState) => void;
  refreshLeagueSettings: () => Promise<void>;
  previewColor: string | null;
  setPreviewColor: (hex: string | null) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  toggleTheme: () => {},
  setThemeMode: () => {},
  leagueSettings: DEFAULT_SETTINGS,
  setLeagueSettingsState: () => {},
  refreshLeagueSettings: async () => {},
  previewColor: null,
  setPreviewColor: () => {},
});

function applyCssTokens(colorHex: string, mode: ThemeMode) {
  if (typeof document === "undefined") return;
  const tokens = computeThemeTokens(colorHex, mode);
  const root = document.documentElement;
  root.style.setProperty("--primary", tokens.primaryHex);
  root.style.setProperty("--primary-foreground", tokens.primaryForeground);
  root.style.setProperty("--ring", tokens.primaryHex);
  root.style.setProperty("--league-brand", tokens.brandHex);
  root.style.setProperty("--league-brand-fg", tokens.brandForeground);
  root.style.setProperty("--league-soft-bg", tokens.softBg);
  root.style.setProperty("--league-soft-border", tokens.softBorder);
  root.style.setProperty("--league-accent", tokens.accentText);
  root.style.setProperty("--league-chart", tokens.chartStroke);
}

function parseTimestamp(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function syncHeadBranding(settings: LeagueSettingsState) {
  if (typeof document === "undefined") return;
  const appName = settings.leagueName || "Liga Badminton";
  const version =
    settings.updatedAt && settings.updatedAt > 0
      ? encodeURIComponent(String(settings.updatedAt))
      : "default";

  document.title = `${appName} — Klasemen, Statistik & Matchday`;

  const updateMeta = (name: string, content: string) => {
    const meta = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
    if (meta) meta.content = content;
  };
  updateMeta("application-name", appName);
  updateMeta("apple-mobile-web-app-title", appName);

  const manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  if (manifestLink) {
    const nextManifestHref = `/manifest.webmanifest?v=${version}`;
    if (manifestLink.getAttribute("href") !== nextManifestHref) {
      manifestLink.href = nextManifestHref;
    }
  }

  const appleLinks = document.querySelectorAll<HTMLLinkElement>(
    'link[rel="apple-touch-icon"]'
  );
  const nextAppleHref = `/api/pwa-icon?size=180&purpose=apple&v=${version}`;
  appleLinks.forEach((link) => {
    if (link.getAttribute("href") !== nextAppleHref) {
      link.href = nextAppleHref;
    }
  });

  const iconLinks = document.querySelectorAll<HTMLLinkElement>(
    'link[rel="icon"], link[rel="shortcut icon"]'
  );
  iconLinks.forEach((link) => {
    const sizeAttr = link.getAttribute("sizes") || "";
    const size = sizeAttr.startsWith("512") ? "512" : "192";
    const nextHref = `/api/pwa-icon?size=${size}&purpose=any&v=${version}`;
    if (link.getAttribute("href") !== nextHref) {
      link.href = nextHref;
    }
  });
}

export function ThemeProvider({
  children,
  initialSettings,
}: {
  children: React.ReactNode;
  initialSettings?: LeagueSettingsState;
}) {
  const resolvedInitial: LeagueSettingsState = initialSettings
    ? {
        ...initialSettings,
        themeColor: normalizeHexColor(initialSettings.themeColor),
      }
    : DEFAULT_SETTINGS;

  const [theme, setTheme] = useState<ThemeMode>("light");
  const [mounted, setMounted] = useState(false);
  const [leagueSettings, setLeagueSettings] =
    useState<LeagueSettingsState>(resolvedInitial);
  const [previewColor, setPreviewColor] = useState<string | null>(null);

  const refreshLeagueSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      const next: LeagueSettingsState = {
        leagueName: data.leagueName || DEFAULT_SETTINGS.leagueName,
        subtitle: data.subtitle ?? DEFAULT_SETTINGS.subtitle,
        venue: data.venue ?? DEFAULT_SETTINGS.venue,
        playDay: data.playDay || DEFAULT_SETTINGS.playDay,
        logoUrl: data.logoUrl || null,
        themeColor: normalizeHexColor(data.themeColor),
        updatedAt: parseTimestamp(data.updatedAt),
      };
      setLeagueSettings(next);
      try {
        localStorage.setItem("liga-theme-color", next.themeColor);
      } catch {}
    } catch {
      // ignore transient network errors
    }
  }, []);

  useEffect(() => {
    let initialMode: ThemeMode = "light";
    let effectiveColor = resolvedInitial.themeColor;
    try {
      const savedMode = localStorage.getItem("liga-theme") as ThemeMode | null;
      if (savedMode === "dark" || savedMode === "light") {
        initialMode = savedMode;
      }
      if (initialSettings) {
        localStorage.setItem("liga-theme-color", effectiveColor);
      } else {
        const savedColor = localStorage.getItem("liga-theme-color");
        if (savedColor) {
          effectiveColor = normalizeHexColor(savedColor);
          setLeagueSettings((prev) => ({ ...prev, themeColor: effectiveColor }));
        }
      }
    } catch {}

    setTheme(initialMode);
    document.documentElement.classList.toggle("dark", initialMode === "dark");
    applyCssTokens(effectiveColor, initialMode);
    setMounted(true);
    refreshLeagueSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshLeagueSettings]);

  const activeColor = previewColor
    ? normalizeHexColor(previewColor)
    : leagueSettings.themeColor;

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.classList.toggle("dark", theme === "dark");
    applyCssTokens(activeColor, theme);

    // Sync PWA status-bar / browser theme-color with active league theme
    const metaColor = theme === "dark" ? "#090d16" : activeColor;
    const metas = document.querySelectorAll<HTMLMetaElement>(
      'meta[name="theme-color"]'
    );
    if (metas.length > 0) {
      metas.forEach((meta) => {
        meta.content = metaColor;
      });
    } else {
      const meta = document.createElement("meta");
      meta.name = "theme-color";
      meta.content = metaColor;
      document.head.appendChild(meta);
    }
  }, [theme, activeColor, mounted]);

  // Dynamically sync PWA manifest, icons, and title whenever league branding updates
  useEffect(() => {
    if (!mounted) return;
    syncHeadBranding(leagueSettings);
  }, [
    mounted,
    leagueSettings.leagueName,
    leagueSettings.logoUrl,
    leagueSettings.themeColor,
    leagueSettings.updatedAt,
  ]);

  const setThemeMode = useCallback((next: ThemeMode) => {
    setTheme(next);
    try {
      localStorage.setItem("liga-theme", next);
    } catch {}
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === "dark" ? "light" : "dark";
      try {
        localStorage.setItem("liga-theme", next);
      } catch {}
      return next;
    });
  }, []);

  const setLeagueSettingsState = useCallback((next: LeagueSettingsState) => {
    const normalized: LeagueSettingsState = {
      ...next,
      themeColor: normalizeHexColor(next.themeColor),
      updatedAt: next.updatedAt || Date.now(),
    };
    setLeagueSettings(normalized);
    try {
      localStorage.setItem("liga-theme-color", normalized.themeColor);
    } catch {}
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme: mounted ? theme : "light",
        toggleTheme,
        setThemeMode,
        leagueSettings,
        setLeagueSettingsState,
        refreshLeagueSettings,
        previewColor,
        setPreviewColor,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
