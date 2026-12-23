"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Award, Flame, Search, Swords, Users } from "lucide-react";
import { PlayerAvatar } from "@/components/PlayerAvatar";

interface PlayerStanding {
  rank: number;
  player: {
    id: string;
    name: string;
    nickname: string;
    department: string;
    avatarColor: string;
    playStyle?: string | null;
    isActive: boolean;
  };
  attendances: number;
  attendancePoints: number;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  matchPoints: number;
  totalPoints: number;
  pointDiff: number;
  winRate: number;
  longestWinStreak: number;
  recentForm: Array<"W" | "D" | "L">;
  badges: string[];
}

export default function PlayersPage() {
  const [standings, setStandings] = useState<PlayerStanding[]>([]);
  const [seasonName, setSeasonName] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dept, setDept] = useState("ALL");

  useEffect(() => {
    fetch("/api/dashboard", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        setStandings(data.standings || []);
        setSeasonName(data.activeSeason?.name || "");
      })
      .finally(() => setLoading(false));
  }, []);

  const departments = useMemo(
    () =>
      Array.from(new Set(standings.map((s) => s.player.department))).sort(),
    [standings]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return standings.filter((s) => {
      const okDept = dept === "ALL" || s.player.department === dept;
      const okSearch =
        !q ||
        s.player.name.toLowerCase().includes(q) ||
        s.player.nickname.toLowerCase().includes(q) ||
        s.player.department.toLowerCase().includes(q) ||
        (s.player.playStyle || "").toLowerCase().includes(q);
      return okDept && okSearch;
    });
  }, [standings, search, dept]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-black sm:text-3xl">
            <Users className="h-7 w-7 text-emerald-500" />
            Daftar Pemain Kantor
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Klik kartu pemain untuk melihat profil lengkap, grafik tren poin per
            Rabu, partner chemistry, dan riwayat laga ({seasonName}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama / gaya main..."
              className="w-52 rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs font-medium outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <select
            value={dept}
            onChange={(e) => setDept(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold outline-none dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="ALL">Semua Divisi</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-48 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/50"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="surface-card rounded-3xl p-12 text-center text-sm text-slate-500">
          Tidak ada pemain ditemukan.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s) => (
            <Link
              key={s.player.id}
              href={`/players/${s.player.id}`}
              className="surface-card group flex flex-col justify-between rounded-2xl p-5 transition hover:-translate-y-0.5 hover:border-emerald-500/50 hover:shadow-lg"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <PlayerAvatar
                      name={s.player.name}
                      color={s.player.avatarColor}
                      size="lg"
                    />
                    <div>
                      <div className="font-display text-base font-extrabold group-hover:text-emerald-500">
                        {s.player.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {s.player.department}
                      </div>
                      {s.player.playStyle && (
                        <span className="mt-1 inline-block rounded-md bg-slate-200/70 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {s.player.playStyle}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right">
                    <span
                      className={`inline-flex rounded-lg px-2 py-0.5 font-mono text-xs font-black ${
                        s.rank === 1
                          ? "bg-amber-400 text-slate-950"
                          : s.rank <= 3
                          ? "bg-emerald-500/20 text-emerald-500"
                          : "bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      #{s.rank}
                    </span>
                    <div className="mt-1 font-mono text-2xl font-black text-emerald-500 tabular-score">
                      {s.totalPoints}
                    </div>
                    <div className="text-[10px] uppercase text-slate-400">
                      Poin
                    </div>
                  </div>
                </div>

                {s.badges.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {s.badges.map((b) => (
                      <span
                        key={b}
                        className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-500"
                      >
                        <Award className="h-3 w-3" />
                        {b}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 grid grid-cols-4 gap-2 rounded-xl bg-slate-100/80 p-2.5 text-center font-mono text-xs dark:bg-slate-900/60">
                <div>
                  <div className="font-bold text-sky-500">{s.attendances}×</div>
                  <div className="font-sans text-[10px] text-slate-500">Hadir</div>
                </div>
                <div>
                  <div className="font-bold">
                    {s.wins}-{s.draws}-{s.losses}
                  </div>
                  <div className="font-sans text-[10px] text-slate-500">M-S-K</div>
                </div>
                <div>
                  <div className="font-bold text-emerald-500">{s.winRate}%</div>
                  <div className="font-sans text-[10px] text-slate-500">Win%</div>
                </div>
                <div>
                  <div className="flex items-center justify-center gap-0.5 font-bold text-amber-500">
                    <Flame className="h-3 w-3" />
                    {s.longestWinStreak}
                  </div>
                  <div className="font-sans text-[10px] text-slate-500">Streak</div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="flex justify-center pt-2">
        <Link
          href="/h2h"
          className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500/15 px-5 py-3 text-sm font-bold text-emerald-500 transition hover:bg-emerald-500 hover:text-slate-950"
        >
          <Swords className="h-4 w-4" />
          Bandingkan 2 Pemain di Head-to-Head Explorer
        </Link>
      </div>
    </div>
  );
}
