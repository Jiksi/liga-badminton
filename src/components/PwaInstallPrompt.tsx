"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Download, PlusSquare, Share, X } from "lucide-react";
import { toast } from "sonner";
import { useTheme } from "./ThemeProvider";
import { DefaultLeagueLogo } from "./Navbar";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

const DISMISS_STORAGE_KEY = "liga-pwa-install-dismissed-at";
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 hari

function isRunningStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true ||
    document.referrer.startsWith("android-app://")
  );
}

function getMobilePlatform(): {
  isMobile: boolean;
  isIos: boolean;
  isIosSafari: boolean;
} {
  if (typeof window === "undefined") {
    return { isMobile: false, isIos: false, isIosSafari: false };
  }
  const ua = window.navigator.userAgent || "";
  const isIos =
    /iPhone|iPad|iPod/i.test(ua) ||
    (window.navigator.platform === "MacIntel" &&
      window.navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isOtherMobile = /webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const isMobile = isIos || isAndroid || isOtherMobile;
  const isIosSafari =
    isIos && /Safari/i.test(ua) && !/CriOS|FxiOS|OPiOS|EdgiOS/i.test(ua);

  return { isMobile, isIos, isIosSafari };
}

function isDismissedRecently(): boolean {
  try {
    const raw = localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const timestamp = Number(raw);
    if (!Number.isFinite(timestamp)) return false;
    return Date.now() - timestamp < DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

function saveDismissTimestamp(): void {
  try {
    localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
  } catch {
    // Ignore storage errors (e.g. private browsing)
  }
}

export function PwaInstallPrompt() {
  const { leagueSettings } = useTheme();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [promptMode, setPromptMode] = useState<"android" | "ios" | null>(null);
  const [isIosSafari, setIsIosSafari] = useState(true);
  const [installing, setInstalling] = useState(false);
  const leagueNameRef = useRef(leagueSettings.leagueName);

  useEffect(() => {
    leagueNameRef.current = leagueSettings.leagueName;
  }, [leagueSettings.leagueName]);

  // Register Service Worker on client (desktop & mobile)
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    const registerSw = () => {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch(() => {
          // Ignore registration errors in unsupported/restricted environments
        });
    };

    if (document.readyState === "complete") {
      registerSw();
    } else {
      window.addEventListener("load", registerSw, { once: true });
      return () => window.removeEventListener("load", registerSw);
    }
  }, []);

  // Detect installability & mobile prompt eligibility
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isRunningStandalone() || isDismissedRecently()) return;

    const { isMobile, isIos, isIosSafari: iosSafari } = getMobilePlatform();
    if (!isMobile) return;

    setIsIosSafari(iosSafari);

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      if (isRunningStandalone() || isDismissedRecently()) return;
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      setPromptMode("android");
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setPromptMode(null);
      toast.success(`${leagueNameRef.current} berhasil diinstall!`);
    };

    const standaloneQuery = window.matchMedia("(display-mode: standalone)");
    const handleDisplayModeChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setDeferredPrompt(null);
        setPromptMode(null);
      }
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    standaloneQuery.addEventListener?.("change", handleDisplayModeChange);

    let iosTimer: number | undefined;
    if (isIos) {
      iosTimer = window.setTimeout(() => {
        if (!isRunningStandalone() && !isDismissedRecently()) {
          setPromptMode("ios");
        }
      }, 1200);
    }

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
      standaloneQuery.removeEventListener?.("change", handleDisplayModeChange);
      if (iosTimer !== undefined) window.clearTimeout(iosTimer);
    };
  }, []);

  const handleDismiss = useCallback(() => {
    saveDismissTimestamp();
    setPromptMode(null);
    setDeferredPrompt(null);
  }, []);

  const handleInstallClick = useCallback(async () => {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "dismissed") {
        saveDismissTimestamp();
      }
      setPromptMode(null);
      setDeferredPrompt(null);
    } catch {
      handleDismiss();
    } finally {
      setInstalling(false);
    }
  }, [deferredPrompt, handleDismiss]);

  if (!promptMode) return null;

  return (
    <aside
      role="dialog"
      aria-label="Ajakan Install Aplikasi"
      className="fixed bottom-[68px] left-3 right-3 z-50 mx-auto max-w-md animate-in slide-in-from-bottom-4 fade-in duration-300 lg:hidden"
    >
      <div className="relative overflow-hidden rounded-xl border border-border bg-card/95 p-3.5 shadow-xl backdrop-blur-md">
        {/* Accent top strip */}
        <div
          className="absolute inset-x-0 top-0 h-1"
          style={{ backgroundColor: "var(--league-brand)" }}
        />

        <div className="flex items-start gap-3 pt-0.5">
          {leagueSettings.logoUrl ? (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-background p-0.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={leagueSettings.logoUrl}
                alt={leagueSettings.leagueName}
                className="h-full w-full object-contain"
              />
            </div>
          ) : (
            <DefaultLeagueLogo className="h-10 w-10" />
          )}

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-extrabold text-foreground">
                  Install {leagueSettings.leagueName}
                </p>
                <p className="text-xs leading-snug text-muted-foreground">
                  Buka langsung dari Home Screen lebih cepat &amp; tanpa address
                  bar.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Tutup ajakan install"
                className="-mr-1 -mt-0.5 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {promptMode === "android" ? (
              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleDismiss}
                  className="h-8 px-2.5 text-xs font-semibold text-muted-foreground"
                >
                  Nanti saja
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleInstallClick}
                  disabled={installing}
                  className="h-8 px-3 text-xs font-bold"
                >
                  <Download className="mr-1.5 h-3.5 w-3.5" />
                  {installing ? "Memproses..." : "Install"}
                </Button>
              </div>
            ) : (
              <div className="space-y-2 pt-1.5">
                <div className="rounded-lg border border-border/80 bg-muted/50 px-2.5 py-2 text-[11px] leading-relaxed text-foreground">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/15 font-mono text-[10px] font-bold text-primary">
                      1
                    </span>
                    <span className="inline-flex flex-wrap items-center gap-1">
                      Tap ikon{" "}
                      <span className="inline-flex items-center gap-0.5 rounded bg-background px-1.5 py-0.5 font-semibold shadow-2xs">
                        <Share className="h-3 w-3 text-primary" />
                        Share
                      </span>
                      {isIosSafari ? "di toolbar Safari" : "di browser"}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/15 font-mono text-[10px] font-bold text-primary">
                      2
                    </span>
                    <span className="inline-flex flex-wrap items-center gap-1">
                      Pilih{" "}
                      <span className="inline-flex items-center gap-0.5 rounded bg-background px-1.5 py-0.5 font-semibold shadow-2xs">
                        <PlusSquare className="h-3 w-3 text-primary" />
                        Add to Home Screen
                      </span>
                    </span>
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleDismiss}
                    className="h-7 px-2.5 text-xs font-semibold text-muted-foreground"
                  >
                    Nanti saja
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
