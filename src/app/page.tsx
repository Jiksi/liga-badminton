"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  CalendarDays,
  ChevronRight,
  Crown,
  Flame,
  HeartHandshake,
  MonitorPlay,
  Radio,
  Search,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from "lucide-react";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { MatchCard, type MatchItem } from "@/components/MatchCard";

interface Player {
  id: string;
  name: string;
  nickname: string;
  department: string;
  avatarColor: string;
  playStyle?: string | null;
  isActive: boolean;
}

interface Season {
  id: string;
  name: string;
  description?: string | null;
  isActive: boolean;
  scoringFormat: string;
  pointsPerSet: number;
  maxPointsPerSet: number;
  winPoints: number;
  drawPoints: number;
  lossPoints: number;
  attendancePoints: number;
  targetMatchesPerDay: number;
}

interface PlayerStanding {
  rank: number;
  player: Player;
  attendances: number;
  attendancePoints: number;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  matchPoints: number;
  totalPoints: number;
  setsWon: number;
  setsLost: number;
  setDiff: number;
  pointsFor: number;
  pointsAgainst: number;
  pointDiff: number;
  winRate: number;
  unbeatenRate: number;
  recentForm: Array<"W" | "D" | "L">;
  currentWinStreak: number;
  longestWinStreak: number;
  badges: string[];
}

interface SeasonAward {
  id: string;
  title: string;
  subtitle: string;
  metric: string;
  accent: "gold" | "emerald" | "sky" | "amber" | "violet" | "rose";
  players: Player[];
}

interface PairChemistry {
  pairKey: string;
  player1: Player;
  player2: Player;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  pointDiff: number;
  winRate: number;
  pointsEarned: number;
}

interface DashboardData {
  settings: {
    leagueName: string;
    subtitle: string;
    venue: string;
    playDay: string;
  };
  seasons: Season[];
  activeSeason: Season | null;
  standings: PlayerStanding[];
  awards: SeasonAward[];
  topPairs: PairChemistry[];
  matchdays: Array<{
    id: string;
    title: string;
    date: string;
    status: string;
    _count: { matches: number; attendances: number };
  }>;
  recentMatches: MatchItem[];
  liveMatches: MatchItem[];
  summary: {
    totalPlayers: number;
    totalMatchdays: number;
    completedMatches: number;
    liveMatchesCount: number;
  };
}

const ACCENT_STYLE: Record<SeasonAward["accent"], string> = {
  gold: "from-amber-500/20 to-yellow-500/5 border-amber-500/30 text-amber-500",
  emerald:
    "from-emerald-500/20 to-teal-500/5 border-emerald-500/30 text-emerald-500",
  sky: "from-sky-500/20 to-cyan-500/5 border-sky-500/30 text-sky-500",
  amber: "from-orange-500/20 to-amber-500/5 border-orange-500/30 text-orange-500",
  violet:
    "from-violet-500/20 to-purple-500/5 border-violet-500/30 text-violet-500",
  rose: "from-rose-500/20 to-pink-500/5 border-rose-500/30 text-rose-500",
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [seasonId, setSeasonId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("ALL");

  const loadDashboard = useCallback(async (selectedSeason?: string) => {
    setLoading(true);
    try {
      const qs = selectedSeason ? `?seasonId=${selectedSeason}` : "";
      const res = await fetch(`/api/dashboard${qs}`, { cache: "no-store" });
      const json = await res.json();
      setData(json);
      if (!selectedSeason && json.activeSeason?.id) {
        setSeasonId(json.activeSeason.id);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSeasonChange = (nextId: string) => {
    setSeasonId(nextId);
    loadDashboard(nextId);
  };

  const departments = useMemo(() => {
    if (!data) return [];
    return Array.from(
      new Set(data.standings.map((s) => s.player.department))
    ).sort();
  }, [data]);

  const filteredStandings = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.standings.filter((s) => {
      const matchDept =
        deptFilter === "ALL" || s.player.department === deptFilter;
      const matchSearch =
        !q ||
        s.player.name.toLowerCase().includes(q) ||
        s.player.nickname.toLowerCase().includes(q) ||
        s.player.department.toLowerCase().includes(q);
      return matchDept && matchSearch;
    });
  }, [data, search, deptFilter]);

  const top3 = data?.standings.slice(0, 3) ?? [];
  const liveMatchday = data?.matchdays.find((m) => m.status === "LIVE");

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="h-44 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-800/50" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-24 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/50"
            />
          ))}
        </div>
        <div className="h-96 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-800/50" />
      </div>
    );
  }

  const season = data?.activeSeason;

  return (
    <div className="space-y-8">
      {/* Arena Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-emerald-500/25 bg-gradient-to-br from-[#0a1929] via-[#0d2229] to-[#08131d] p-6 text-white shadow-xl sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-amber-400/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-3">
            <div className="inline-flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                {data?.settings.playDay || "Rabu"} Rutin •{" "}
                {data?.settings.venue || "GOR Kantor"}
              </span>
              {liveMatchday && (
                <Link
                  href={`/matchdays?id=${liveMatchday.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/40 bg-rose-500/20 px-3 py-1 text-xs font-bold text-rose-300 transition hover:bg-rose-500/30"
                >
                  <Radio className="h-3.5 w-3.5 animate-pulse" />
                  LIVE: {liveMatchday.title}
                </Link>
              )}
            </div>

            <h1 className="font-display text-3xl font-black tracking-tight sm:text-4xl">
              {data?.settings.leagueName || "Liga Badminton Kantor"}
            </h1>

            {season && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                <span className="rounded-lg bg-white/10 px-2.5 py-1 font-semibold">
                  {season.scoringFormat === "TWO_SET_21"
                    ? `2 Set × ${season.pointsPerSet} Poin`
                    : season.scoringFormat === "ONE_SET_30"
                    ? "1 Set × 30 Poin"
                    : `Bo3 × ${season.pointsPerSet} Poin`}
                </span>
                <span className="rounded-lg bg-emerald-500/20 px-2.5 py-1 font-bold text-emerald-300">
                  Menang +{season.winPoints}
                </span>
                <span className="rounded-lg bg-amber-500/20 px-2.5 py-1 font-bold text-amber-300">
                  Imbang +{season.drawPoints}
                </span>
                <span className="rounded-lg bg-slate-500/25 px-2.5 py-1 font-semibold text-slate-300">
                  Kalah {season.lossPoints}
                </span>
                <span className="rounded-lg bg-sky-500/20 px-2.5 py-1 font-bold text-sky-300">
                  Hadir +{season.attendancePoints}
                </span>
                <span className="rounded-lg bg-white/10 px-2.5 py-1 font-semibold">
                  Maks {season.targetMatchesPerDay} Match Poin/Sesi
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-end">
            {data && data.seasons.length > 0 && (
              <select
                value={seasonId}
                onChange={(e) => handleSeasonChange(e.target.value)}
                className="rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-bold text-white outline-none backdrop-blur transition hover:bg-white/15"
              >
                {data.seasons.map((s) => (
                  <option key={s.id} value={s.id} className="bg-slate-900 text-white">
                    {s.name} {s.isActive ? "(Aktif)" : ""}
                  </option>
                ))}
              </select>
            )}

            <div className="flex flex-wrap gap-2">
              <Link
                href="/scoreboard"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-400"
              >
                <MonitorPlay className="h-4 w-4" />
                Live Scoreboard
              </Link>
              <Link
                href="/matchdays"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/20"
              >
                <CalendarDays className="h-4 w-4" />
                Jadwal Rabu
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Summary KPI Cards */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="surface-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Pemain Aktif</span>
            <Users className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 font-mono text-2xl font-extrabold tabular-score sm:text-3xl">
            {data?.summary.totalPlayers ?? 0}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Lintas {departments.length} divisi kantor
          </div>
        </div>

        <div className="surface-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Matchday Rabu</span>
            <CalendarDays className="h-4 w-4 text-sky-500" />
          </div>
          <div className="mt-2 font-mono text-2xl font-extrabold tabular-score sm:text-3xl">
            {data?.summary.totalMatchdays ?? 0}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Sesi musim berjalan
          </div>
        </div>

        <div className="surface-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Laga Selesai</span>
            <Trophy className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 font-mono text-2xl font-extrabold tabular-score sm:text-3xl">
            {data?.summary.completedMatches ?? 0}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Pertandingan ganda tercatat
          </div>
        </div>

        <div className="surface-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Menunggu / Live</span>
            <Radio className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-2 font-mono text-2xl font-extrabold tabular-score sm:text-3xl">
            {data?.liveMatches.length ?? 0}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Siap dihitung di Scoreboard
          </div>
        </div>
      </section>

      {/* Top 3 Podium */}
      {top3.length > 0 && (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-xl font-extrabold">
              <Crown className="h-5 w-5 text-amber-400" />
              Podium Top 3 Sementara
            </h2>
            <Link
              href="/h2h"
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500 hover:underline"
            >
              Bandingkan H2H <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {top3.map((row, idx) => {
              const podiumColors = [
                "border-amber-400/50 bg-gradient-to-b from-amber-500/15 to-transparent",
                "border-slate-400/40 bg-gradient-to-b from-slate-400/10 to-transparent",
                "border-orange-500/40 bg-gradient-to-b from-orange-500/10 to-transparent",
              ];
              const medalBadge = [
                "bg-amber-400 text-slate-950",
                "bg-slate-300 text-slate-950",
                "bg-orange-400 text-slate-950",
              ];
              return (
                <Link
                  key={row.player.id}
                  href={`/players/${row.player.id}`}
                  className={`surface-card relative flex flex-col justify-between rounded-2xl p-5 transition hover:-translate-y-0.5 hover:shadow-lg ${podiumColors[idx]}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <PlayerAvatar
                          name={row.player.name}
                          color={row.player.avatarColor}
                          size="lg"
                        />
                        <span
                          className={`absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs font-black shadow ${medalBadge[idx]}`}
                        >
                          {row.rank}
                        </span>
                      </div>
                      <div>
                        <div className="font-display text-lg font-extrabold leading-tight">
                          {row.player.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {row.player.department}
                          {row.player.playStyle
                            ? ` • ${row.player.playStyle}`
                            : ""}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-mono text-3xl font-black leading-none text-emerald-500 tabular-score">
                        {row.totalPoints}
                      </div>
                      <div className="mt-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Total Poin
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-100/80 p-2.5 text-center text-xs dark:bg-slate-900/60">
                    <div>
                      <div className="font-mono font-bold tabular-score">
                        {row.wins}M-{row.draws}S-{row.losses}K
                      </div>
                      <div className="text-[10px] text-slate-500">Rekor</div>
                    </div>
                    <div>
                      <div className="font-mono font-bold text-sky-500 tabular-score">
                        +{row.attendancePoints} ({row.attendances}×)
                      </div>
                      <div className="text-[10px] text-slate-500">Hadir</div>
                    </div>
                    <div>
                      <div
                        className={`font-mono font-bold tabular-score ${
                          row.pointDiff >= 0
                            ? "text-emerald-500"
                            : "text-rose-500"
                        }`}
                      >
                        {row.pointDiff >= 0 ? `+${row.pointDiff}` : row.pointDiff}
                      </div>
                      <div className="text-[10px] text-slate-500">Skor +/-</div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Full Leaderboard Table */}
      <section className="surface-card overflow-hidden rounded-3xl">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 p-5 dark:border-slate-800 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 font-display text-xl font-extrabold">
              <Trophy className="h-5 w-5 text-emerald-500" />
              Klasemen Individu {season ? `— ${season.name}` : ""}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Tie-breaker: Total Poin → Selisih Set → Selisih Skor → Win Rate.
              Klik nama pemain untuk statistik lengkap &amp; grafik tren.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari pemain..."
                className="w-44 rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs font-medium outline-none transition focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900"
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

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
                <th className="px-4 py-3 text-center">#</th>
                <th className="px-4 py-3">Pemain</th>
                <th className="px-3 py-3 text-center">Hadir</th>
                <th className="px-3 py-3 text-center">Main</th>
                <th className="px-3 py-3 text-center">M / S / K</th>
                <th className="px-3 py-3 text-center">Set +/-</th>
                <th className="px-3 py-3 text-center">Skor +/-</th>
                <th className="px-3 py-3 text-center">Win %</th>
                <th className="px-3 py-3 text-center">Form 5</th>
                <th className="px-4 py-3 text-right">Total Poin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
              {filteredStandings.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    Belum ada data klasemen yang cocok.
                  </td>
                </tr>
              ) : (
                filteredStandings.map((row) => (
                  <tr
                    key={row.player.id}
                    className="transition hover:bg-emerald-500/5"
                  >
                    <td className="px-4 py-3 text-center font-mono font-extrabold tabular-score">
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs ${
                          row.rank === 1
                            ? "bg-amber-400 text-slate-950"
                            : row.rank === 2
                            ? "bg-slate-300 text-slate-950"
                            : row.rank === 3
                            ? "bg-orange-400 text-slate-950"
                            : "text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        {row.rank}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/players/${row.player.id}`}
                        className="group flex items-center gap-3"
                      >
                        <PlayerAvatar
                          name={row.player.name}
                          color={row.player.avatarColor}
                          size="sm"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 font-bold group-hover:text-emerald-500">
                            <span>{row.player.name}</span>
                            {row.badges.slice(0, 2).map((b) => (
                              <span
                                key={b}
                                className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-500"
                              >
                                {b}
                              </span>
                            ))}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {row.player.department}
                          </div>
                        </div>
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-center font-mono text-xs font-bold text-sky-500 tabular-score">
                      {row.attendances}×
                      <div className="text-[10px] font-normal text-slate-400">
                        +{row.attendancePoints}pt
                      </div>
                    </td>
                    <td className="px-3 py-3 text-center font-mono font-bold tabular-score">
                      {row.played}
                    </td>
                    <td className="px-3 py-3 text-center font-mono text-xs font-bold tabular-score">
                      <span className="text-emerald-500">{row.wins}</span>
                      <span className="mx-0.5 text-slate-400">/</span>
                      <span className="text-amber-500">{row.draws}</span>
                      <span className="mx-0.5 text-slate-400">/</span>
                      <span className="text-rose-500">{row.losses}</span>
                    </td>
                    <td className="px-3 py-3 text-center font-mono text-xs font-bold tabular-score">
                      <span
                        className={
                          row.setDiff > 0
                            ? "text-emerald-500"
                            : row.setDiff < 0
                            ? "text-rose-500"
                            : "text-slate-400"
                        }
                      >
                        {row.setDiff > 0 ? `+${row.setDiff}` : row.setDiff}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center font-mono text-xs font-bold tabular-score">
                      <span
                        className={
                          row.pointDiff > 0
                            ? "text-emerald-500"
                            : row.pointDiff < 0
                            ? "text-rose-500"
                            : "text-slate-400"
                        }
                      >
                        {row.pointDiff > 0 ? `+${row.pointDiff}` : row.pointDiff}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center font-mono text-xs font-semibold tabular-score">
                      {row.winRate}%
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-center gap-1">
                        {row.recentForm.length === 0 ? (
                          <span className="text-xs text-slate-400">—</span>
                        ) : (
                          row.recentForm.map((f, i) => (
                            <span
                              key={i}
                              className={`flex h-5 w-5 items-center justify-center rounded-md font-mono text-[10px] font-black ${
                                f === "W"
                                  ? "bg-emerald-500/20 text-emerald-500"
                                  : f === "D"
                                  ? "bg-amber-500/20 text-amber-500"
                                  : "bg-rose-500/20 text-rose-500"
                              }`}
                              title={
                                f === "W"
                                  ? "Menang (2-0)"
                                  : f === "D"
                                  ? "Imbang (1-1)"
                                  : "Kalah (0-2)"
                              }
                            >
                              {f === "W" ? "M" : f === "D" ? "S" : "K"}
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="font-mono text-lg font-black text-emerald-500 tabular-score">
                        {row.totalPoints}
                      </div>
                      <div className="font-mono text-[10px] text-slate-400 tabular-score">
                        {row.attendancePoints}H + {row.matchPoints}M
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Awards & Badges Musim */}
      {data && data.awards.length > 0 && (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-xl font-extrabold">
              <Award className="h-5 w-5 text-amber-400" />
              Awards &amp; Sorotan Musim
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.awards.map((award) => (
              <div
                key={award.id}
                className={`rounded-2xl border bg-gradient-to-br p-4 ${ACCENT_STYLE[award.accent]}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-display text-sm font-extrabold">
                      {award.title}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {award.subtitle}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-black/10 px-2.5 py-1 font-mono text-xs font-extrabold dark:bg-white/10">
                    {award.metric}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {award.players.map((p) => (
                    <Link
                      key={p.id}
                      href={`/players/${p.id}`}
                      className="inline-flex items-center gap-2 rounded-full bg-white/80 py-1 pl-1 pr-3 text-xs font-bold text-slate-900 shadow-sm transition hover:scale-[1.02] dark:bg-slate-900/80 dark:text-white"
                    >
                      <PlayerAvatar
                        name={p.name}
                        color={p.avatarColor}
                        size="xs"
                      />
                      <span>{p.nickname}</span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Partner Chemistry & Recent / Live Matches */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* Top Partner Chemistry */}
        <div className="surface-card rounded-3xl p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
              <HeartHandshake className="h-5 w-5 text-violet-500" />
              Top Partner Chemistry
            </h2>
            <Link
              href="/h2h"
              className="text-xs font-bold text-emerald-500 hover:underline"
            >
              Lihat semua
            </Link>
          </div>

          <div className="space-y-2.5">
            {data?.topPairs.slice(0, 6).map((pair, idx) => (
              <Link
                key={pair.pairKey}
                href={`/h2h?playerA=${pair.player1.id}&playerB=${pair.player2.id}`}
                className="flex items-center justify-between gap-3 rounded-xl bg-slate-100/70 p-3 transition hover:bg-emerald-500/10 dark:bg-slate-900/60"
              >
                <div className="flex items-center gap-3">
                  <span className="w-4 font-mono text-xs font-bold text-slate-400">
                    {idx + 1}
                  </span>
                  <div className="flex -space-x-2">
                    <PlayerAvatar
                      name={pair.player1.name}
                      color={pair.player1.avatarColor}
                      size="sm"
                    />
                    <PlayerAvatar
                      name={pair.player2.name}
                      color={pair.player2.avatarColor}
                      size="sm"
                    />
                  </div>
                  <div>
                    <div className="text-sm font-bold">
                      {pair.player1.nickname} &amp; {pair.player2.nickname}
                    </div>
                    <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {pair.played} main • {pair.wins}M-{pair.draws}S-
                      {pair.losses}K
                    </div>
                  </div>
                </div>

                <div className="text-right font-mono tabular-score">
                  <div className="text-sm font-extrabold text-emerald-500">
                    {pair.winRate}% WR
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {pair.pointDiff >= 0 ? `+${pair.pointDiff}` : pair.pointDiff}{" "}
                    skor
                  </div>
                </div>
              </Link>
            ))}

            {(!data || data.topPairs.length === 0) && (
              <p className="py-6 text-center text-xs text-slate-500">
                Belum ada data duet ganda.
              </p>
            )}
          </div>
        </div>

        {/* Live & Recent Matches */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
              <Flame className="h-5 w-5 text-emerald-500" />
              Pertandingan Berlangsung &amp; Terbaru
            </h2>
            <Link
              href="/matchdays"
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500 hover:underline"
            >
              Semua Matchday <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {data?.liveMatches.slice(0, 2).map((m) => (
              <MatchCard key={m.id} match={m} showMatchday />
            ))}
            {data?.recentMatches.slice(0, 4).map((m) => (
              <MatchCard key={m.id} match={m} showMatchday />
            ))}
          </div>

          {data &&
            data.liveMatches.length === 0 &&
            data.recentMatches.length === 0 && (
              <div className="surface-card rounded-2xl p-8 text-center text-sm text-slate-500">
                Belum ada pertandingan tercatat. Admin dapat membuat Matchday
                Rabu di menu Matchday.
              </div>
            )}

          <div className="flex justify-end">
            <Link
              href="/h2h"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold transition hover:border-emerald-500 hover:text-emerald-500 dark:border-slate-700"
            >
              <Swords className="h-4 w-4" />
              Eksplorasi Head-to-Head Antar Pemain
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
