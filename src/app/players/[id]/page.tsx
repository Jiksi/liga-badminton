"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  CalendarCheck2,
  Flame,
  HeartHandshake,
  Shield,
  Swords,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { MatchCard, type MatchItem } from "@/components/MatchCard";
import { TrendChart, type TrendPoint } from "@/components/TrendChart";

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
  isActive: boolean;
}

interface PlayerProfileData {
  player: Player;
  seasons: Season[];
  activeSeason: Season | null;
  totalPlayersInSeason: number;
  standing: {
    rank: number;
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
    longestUnbeatenStreak: number;
    biggestWinMargin: number;
    badges: string[];
  } | null;
  trends: TrendPoint[];
  partners: Array<{
    pairKey: string;
    partner: Player;
    played: number;
    wins: number;
    draws: number;
    losses: number;
    pointDiff: number;
    winRate: number;
    pointsEarned: number;
  }>;
  opponents: Array<{
    opponent: Player;
    played: number;
    wins: number;
    draws: number;
    losses: number;
    pointDiff: number;
  }>;
  matches: MatchItem[];
}

export default function PlayerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [data, setData] = useState<PlayerProfileData | null>(null);
  const [seasonId, setSeasonId] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(
    async (selectedSeason?: string) => {
      setLoading(true);
      try {
        const qs = selectedSeason ? `?seasonId=${selectedSeason}` : "";
        const res = await fetch(`/api/players/${id}${qs}`, { cache: "no-store" });
        if (!res.ok) {
          setData(null);
          return;
        }
        const json = await res.json();
        setData(json);
        if (!selectedSeason && json.activeSeason?.id) {
          setSeasonId(json.activeSeason.id);
        }
      } finally {
        setLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="h-44 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-800/50" />
        <div className="h-72 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-800/50" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="surface-card rounded-3xl p-12 text-center">
        <p className="text-sm text-slate-500">Pemain tidak ditemukan.</p>
        <Link
          href="/players"
          className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-emerald-500 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali ke Daftar Pemain
        </Link>
      </div>
    );
  }

  const { player, standing } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/players"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 transition hover:text-emerald-500"
        >
          <ArrowLeft className="h-4 w-4" />
          Semua Pemain
        </Link>

        {data.seasons.length > 0 && (
          <select
            value={seasonId}
            onChange={(e) => {
              setSeasonId(e.target.value);
              loadProfile(e.target.value);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold outline-none dark:border-slate-700 dark:bg-slate-900"
          >
            {data.seasons.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Player Hero Card */}
      <section className="relative overflow-hidden rounded-3xl border border-emerald-500/25 bg-gradient-to-br from-[#0b1929] via-[#102430] to-[#09131e] p-6 text-white shadow-xl sm:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-center gap-5">
            <PlayerAvatar
              name={player.name}
              color={player.avatarColor}
              size="xl"
              className="ring-4 ring-emerald-500/30"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/15 px-3 py-0.5 text-xs font-bold">
                  {player.department}
                </span>
                {player.playStyle && (
                  <span className="rounded-full bg-emerald-500/20 px-3 py-0.5 text-xs font-bold text-emerald-300">
                    {player.playStyle}
                  </span>
                )}
              </div>
              <h1 className="mt-2 font-display text-3xl font-black">
                {player.name}
              </h1>
              {standing && standing.badges.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {standing.badges.map((b) => (
                    <span
                      key={b}
                      className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-xs font-bold text-amber-300"
                    >
                      <Award className="h-3.5 w-3.5" />
                      {b}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {standing && (
            <div className="flex flex-wrap items-center gap-4">
              <div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-3 text-center backdrop-blur">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                  Peringkat
                </div>
                <div className="font-mono text-3xl font-black text-amber-400">
                  #{standing.rank}
                </div>
                <div className="text-[10px] text-slate-400">
                  dari {data.totalPlayersInSeason}
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/15 px-5 py-3 text-center backdrop-blur">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                  Total Poin
                </div>
                <div className="font-mono text-3xl font-black text-emerald-400">
                  {standing.totalPoints}
                </div>
                <div className="font-mono text-[10px] text-emerald-200/80">
                  {standing.attendancePoints}H + {standing.matchPoints}M
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Stat Grid */}
      {standing && (
        <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <div className="surface-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Rekor M-S-K</span>
              <Trophy className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="mt-2 font-mono text-xl font-black tabular-score">
              <span className="text-emerald-500">{standing.wins}</span>-
              <span className="text-amber-500">{standing.draws}</span>-
              <span className="text-rose-500">{standing.losses}</span>
            </div>
            <div className="mt-0.5 text-[11px] text-slate-400">
              {standing.played} laga resmi
            </div>
          </div>

          <div className="surface-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Win Rate</span>
              <TrendingUp className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="mt-2 font-mono text-xl font-black text-emerald-500 tabular-score">
              {standing.winRate}%
            </div>
            <div className="mt-0.5 text-[11px] text-slate-400">
              Unbeaten: {standing.unbeatenRate}%
            </div>
          </div>

          <div className="surface-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Kehadiran</span>
              <CalendarCheck2 className="h-4 w-4 text-sky-500" />
            </div>
            <div className="mt-2 font-mono text-xl font-black text-sky-500 tabular-score">
              {standing.attendances}×
            </div>
            <div className="mt-0.5 text-[11px] text-slate-400">
              +{standing.attendancePoints} poin hadir
            </div>
          </div>

          <div className="surface-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Win Streak</span>
              <Flame className="h-4 w-4 text-amber-500" />
            </div>
            <div className="mt-2 font-mono text-xl font-black text-amber-500 tabular-score">
              {standing.longestWinStreak}×
            </div>
            <div className="mt-0.5 text-[11px] text-slate-400">
              Unbeaten max: {standing.longestUnbeatenStreak}×
            </div>
          </div>

          <div className="surface-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Selisih Skor</span>
              <Shield className="h-4 w-4 text-violet-500" />
            </div>
            <div
              className={`mt-2 font-mono text-xl font-black tabular-score ${
                standing.pointDiff >= 0 ? "text-emerald-500" : "text-rose-500"
              }`}
            >
              {standing.pointDiff >= 0
                ? `+${standing.pointDiff}`
                : standing.pointDiff}
            </div>
            <div className="mt-0.5 font-mono text-[11px] text-slate-400">
              {standing.pointsFor} – {standing.pointsAgainst}
            </div>
          </div>

          <div className="surface-card rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Selisih Set</span>
              <Award className="h-4 w-4 text-teal-500" />
            </div>
            <div
              className={`mt-2 font-mono text-xl font-black tabular-score ${
                standing.setDiff >= 0 ? "text-emerald-500" : "text-rose-500"
              }`}
            >
              {standing.setDiff >= 0 ? `+${standing.setDiff}` : standing.setDiff}
            </div>
            <div className="mt-0.5 font-mono text-[11px] text-slate-400">
              {standing.setsWon}M – {standing.setsLost}K
            </div>
          </div>
        </section>
      )}

      {/* Trend Chart */}
      <section className="surface-card rounded-3xl p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
              <TrendingUp className="h-5 w-5 text-emerald-500" />
              Grafik Tren Poin Kumulatif per Rabu
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Arahkan kursor / ketuk titik tiap Matchday untuk melihat rincian
              poin kehadiran dan pertandingan.
            </p>
          </div>
        </div>
        <TrendChart data={data.trends} />
      </section>

      {/* Partner Chemistry & Opponents Breakdown */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="surface-card rounded-3xl p-5">
          <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-extrabold">
            <HeartHandshake className="h-5 w-5 text-violet-500" />
            Partner Chemistry (Rekan Setim)
          </h2>
          {data.partners.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              Belum ada data pasangan di musim ini.
            </p>
          ) : (
            <div className="space-y-2.5">
              {data.partners.map((p) => (
                <Link
                  key={p.pairKey}
                  href={`/h2h?playerA=${player.id}&playerB=${p.partner.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl bg-slate-100/80 p-3 transition hover:bg-emerald-500/10 dark:bg-slate-900/60"
                >
                  <div className="flex items-center gap-3">
                    <PlayerAvatar
                      name={p.partner.name}
                      color={p.partner.avatarColor}
                      size="sm"
                    />
                    <div>
                      <div className="text-sm font-bold">{p.partner.name}</div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {p.played} main • {p.wins}M-{p.draws}S-{p.losses}K
                      </div>
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-score">
                    <div className="text-sm font-extrabold text-emerald-500">
                      {p.winRate}% WR
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {p.pointDiff >= 0 ? `+${p.pointDiff}` : p.pointDiff} skor
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="surface-card rounded-3xl p-5">
          <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-extrabold">
            <Swords className="h-5 w-5 text-rose-500" />
            Rekor Lawan (Head-to-Head)
          </h2>
          {data.opponents.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              Belum ada riwayat lawan di musim ini.
            </p>
          ) : (
            <div className="space-y-2.5">
              {data.opponents.slice(0, 8).map((o) => (
                <Link
                  key={o.opponent.id}
                  href={`/h2h?playerA=${player.id}&playerB=${o.opponent.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl bg-slate-100/80 p-3 transition hover:bg-rose-500/10 dark:bg-slate-900/60"
                >
                  <div className="flex items-center gap-3">
                    <PlayerAvatar
                      name={o.opponent.name}
                      color={o.opponent.avatarColor}
                      size="sm"
                    />
                    <div>
                      <div className="text-sm font-bold">{o.opponent.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {o.opponent.department} • {o.played}× ketemu
                      </div>
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-score">
                    <div className="text-sm font-extrabold">
                      <span className="text-emerald-500">{o.wins}M</span>-
                      <span className="text-amber-500">{o.draws}S</span>-
                      <span className="text-rose-500">{o.losses}K</span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {o.pointDiff >= 0 ? `+${o.pointDiff}` : o.pointDiff} skor
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Match History */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-extrabold">
          Riwayat Pertandingan ({data.matches.length})
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {data.matches.map((m) => (
            <MatchCard key={m.id} match={m} showMatchday />
          ))}
        </div>
      </section>
    </div>
  );
}
