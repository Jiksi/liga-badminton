"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  LogOut,
  MonitorPlay,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  Swords,
  Trophy,
  Users,
} from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { useAuth } from "./AuthProvider";

interface LeagueHeaderInfo {
  leagueName: string;
  subtitle: string;
}

const NAV_ITEMS = [
  { href: "/", label: "Klasemen", icon: Trophy },
  { href: "/matchdays", label: "Matchday", icon: CalendarDays },
  { href: "/scoreboard", label: "Scoreboard", icon: MonitorPlay },
  { href: "/players", label: "Pemain", icon: Users },
  { href: "/h2h", label: "H2H & Duet", icon: Swords },
  { href: "/admin", label: "Admin", icon: Settings },
];

export function Navbar() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { admin, isAdmin, openLoginModal, logout } = useAuth();
  const [leagueInfo, setLeagueInfo] = useState<LeagueHeaderInfo>({
    leagueName: "Liga Badminton Kantor",
    subtitle: "Rabu Rutin • 2 Set × 21 Poin",
  });

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.leagueName) {
          setLeagueInfo({
            leagueName: data.leagueName,
            subtitle: data.subtitle || "Rabu Rutin • Ganda Fleksibel",
          });
        }
      })
      .catch(() => {});
  }, [pathname]);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl dark:border-slate-800/80 dark:bg-[#070c15]/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-slate-950 shadow-lg shadow-emerald-500/20">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-6 w-6"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 19c2.2 0 4-1.8 4-4v-1H8v1c0 2.2 1.8 4 4 4Z" />
                <path d="M8 14 5 5l4.5 2L12 3l2.5 4L19 5l-3 9" />
                <path d="M10 14 9 7" />
                <path d="M14 14l1-7" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="truncate font-display text-base font-extrabold tracking-tight sm:text-lg">
                {leagueInfo.leagueName}
              </div>
              <div className="hidden truncate text-[11px] font-medium text-emerald-600 dark:text-emerald-400 sm:block">
                {leagueInfo.subtitle}
              </div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 lg:flex">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                    active
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-100/80 text-slate-700 transition hover:bg-slate-200 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-amber-300 dark:hover:bg-slate-800"
              title={
                theme === "dark"
                  ? "Ubah ke Light Mode"
                  : "Ubah ke Sporty Dark Mode"
              }
              aria-label="Toggle Theme"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {isAdmin ? (
              <div className="flex items-center gap-1.5">
                <Link
                  href="/admin"
                  className="hidden items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 sm:flex"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>{admin?.name}</span>
                </Link>
                <button
                  onClick={logout}
                  className="flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-600 transition hover:border-rose-500/40 hover:text-rose-500 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:text-rose-400"
                  title="Keluar dari Mode Admin"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Keluar</span>
                </button>
              </div>
            ) : (
              <button
                onClick={openLoginModal}
                className="flex h-9 items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 text-xs font-bold text-slate-950 shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-400"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Admin</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-lg dark:border-slate-800 dark:bg-[#070c15]/95 lg:hidden">
        <div className="grid grid-cols-6 px-1 py-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] font-semibold transition ${
                  active
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
