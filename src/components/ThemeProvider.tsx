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
}

const DEFAULT_SETTINGS: LeagueSettingsState = {
  leagueName: "Liga Badminton Kantor",
  subtitle: "Rabu Rutin • 2 Set × 21 Poin",
  venue: "GOR Badminton Kantor",
  playDay: "Rabu",
  logoUrl: null,
  themeColor: DEFAULT_THEME_COLOR,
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

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [mounted, setMounted] = useState(false);
  const [leagueSettings, setLeagueSettings] =
    useState<LeagueSettingsState>(DEFAULT_SETTINGS);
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
    let cachedColor = DEFAULT_THEME_COLOR;
    try {
      const savedMode = localStorage.getItem("liga-theme") as ThemeMode | null;
      if (savedMode === "dark" || savedMode === "light") {
        initialMode = savedMode;
      }
      const savedColor = localStorage.getItem("liga-theme-color");
      if (savedColor) {
        cachedColor = normalizeHexColor(savedColor);
        setLeagueSettings((prev) => ({ ...prev, themeColor: cachedColor }));
      }
    } catch {}

    setTheme(initialMode);
    document.documentElement.classList.toggle("dark", initialMode === "dark");
    applyCssTokens(cachedColor, initialMode);
    setMounted(true);
    refreshLeagueSettings();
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

  // Dynamically sync browser favicon if custom logo is configured
  useEffect(() => {
    if (!mounted || typeof document === "undefined") return;
    if (!leagueSettings.logoUrl) return;
    let link = document.querySelector(
      "link[rel~='icon']"
    ) as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = leagueSettings.logoUrl;
  }, [leagueSettings.logoUrl, mounted]);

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
    const normalized = {
      ...next,
      themeColor: normalizeHexColor(next.themeColor),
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
