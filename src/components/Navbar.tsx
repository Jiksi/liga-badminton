"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  LogOut,
  MonitorPlay,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  Trophy,
  Users,
} from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { useAuth } from "./AuthProvider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Klasemen", icon: Trophy },
  { href: "/stats", label: "Statistik", icon: BarChart3 },
  { href: "/matchdays", label: "Matchday", icon: CalendarDays },
  { href: "/scoreboard", label: "Scoreboard", icon: MonitorPlay },
  { href: "/players", label: "Pemain", icon: Users },
];

export function DefaultLeagueLogo({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white shadow-xs",
        className
      )}
      style={{
        backgroundColor: "var(--league-brand)",
        color: "var(--league-brand-fg)",
      }}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-5 w-5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 19c2.2 0 4-1.8 4-4v-1H8v1c0 2.2 1.8 4 4 4Z" />
        <path d="M8 14 5 5l4.5 2L12 3l2.5 4L19 5l-3 9" />
        <path d="M10 14 9 7" />
        <path d="M14 14l1-7" />
      </svg>
    </div>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const { theme, toggleTheme, leagueSettings } = useTheme();
  const { admin, isAdmin, openLoginModal, logout } = useAuth();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/stats") {
      return pathname.startsWith("/stats") || pathname.startsWith("/h2h");
    }
    return pathname.startsWith(href);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md">
        {/* Premier League inspired crisp top brand strip */}
        <div
          className="h-1.5 w-full"
          style={{ backgroundColor: "var(--league-brand)" }}
        />

        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          {/* Brand Identity */}
          <Link href="/" className="flex min-w-0 items-center gap-3">
            {leagueSettings.logoUrl ? (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-background p-0.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={leagueSettings.logoUrl}
                  alt={leagueSettings.leagueName}
                  className="h-full w-full object-contain"
                />
              </div>
            ) : (
              <DefaultLeagueLogo />
            )}

            <div className="min-w-0">
              <div className="truncate font-display text-base font-extrabold tracking-tight text-foreground sm:text-lg">
                {leagueSettings.leagueName}
              </div>
              {leagueSettings.subtitle && (
                <div className="hidden truncate text-[11px] font-medium text-muted-foreground sm:block">
                  {leagueSettings.subtitle}
                </div>
              )}
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden items-center gap-1 lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-semibold transition-colors",
                    active
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              className="h-9 w-9"
              title={
                theme === "dark" ? "Ganti ke Light Mode" : "Ganti ke Dark Mode"
              }
              aria-label="Ubah Mode Tampilan"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>

            {isAdmin ? (
              <div className="flex items-center gap-1.5">
                <Button
                  asChild
                  variant={pathname.startsWith("/admin") ? "default" : "secondary"}
                  size="sm"
                  className="font-bold"
                >
                  <Link href="/admin">
                    <Settings className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">
                      {admin?.name || "Admin"}
                    </span>
                    <span className="sm:hidden">Admin</span>
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={logout}
                  className="h-9 w-9 text-muted-foreground hover:text-destructive"
                  title="Keluar dari Mode Admin"
                  aria-label="Keluar dari Mode Admin"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                {pathname.startsWith("/admin") ? null : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={openLoginModal}
                    className="font-bold"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Admin</span>
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Nav — spacious 5-column layout */}
      <nav
        aria-label="Navigasi Bawah Mobile"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-card/95 backdrop-blur-lg lg:hidden"
      >
        <div className="grid grid-cols-5 px-1 py-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-md py-1 text-[11px] font-semibold transition-colors",
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className={cn("h-4 w-4", active && "stroke-[2.5]")} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
