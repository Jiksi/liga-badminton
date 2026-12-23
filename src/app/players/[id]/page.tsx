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
import { AwardGlyph } from "@/components/AwardIcon";
import { AWARD_META, type PlayerAwardBadge } from "@/lib/awards";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface Player {
  id: string;
  name: string;
  avatarSeed: string;
  avatarStyle: string;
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
    awardBadges: PlayerAwardBadge[];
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
        const res = await fetch(`/api/players/${id}${qs}`, {
          cache: "no-store",
        });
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
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }

  if (!data) {
    return (
      <Card className="py-12 text-center">
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Pemain tidak ditemukan.
          </p>
          <Button asChild variant="outline" size="sm">
            <Link href="/players">
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Kembali ke Daftar Pemain
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const { player, standing } = data;

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="font-bold">
          <Link href="/players">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Semua Pemain
          </Link>
        </Button>

        {data.seasons.length > 0 && (
          <Select
            value={seasonId}
            onValueChange={(val) => {
              setSeasonId(val);
              loadProfile(val);
            }}
          >
            <SelectTrigger className="h-9 w-52 text-xs font-semibold">
              <SelectValue placeholder="Pilih Musim" />
            </SelectTrigger>
            <SelectContent>
              {data.seasons.map((s) => (
                <SelectItem key={s.id} value={s.id} className="text-xs">
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {/* Player Header Card — Premier League Editorial Profile */}
      <Card
        className="overflow-hidden border-t-4 py-6 shadow-2xs"
        style={{ borderTopColor: "var(--league-brand)" }}
      >
        <CardContent className="px-6">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="flex items-center gap-4 sm:gap-5">
              <PlayerAvatar
                name={player.name}
                seed={player.avatarSeed}
                avatarStyle={player.avatarStyle}
                size="xl"
                className="ring-2 ring-border"
              />
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Profil Pemain{" "}
                  {data.activeSeason ? `• ${data.activeSeason.name}` : ""}
                </div>
                <h1 className="font-display text-2xl font-black tracking-tight sm:text-3xl">
                  {player.name}
                </h1>
                {standing && standing.awardBadges?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {standing.awardBadges.map((b) => {
                      const meta = AWARD_META[b.id];
                      return (
                        <span
                          key={b.id}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold",
                            meta.chipClass
                          )}
                        >
                          <AwardGlyph id={b.id} className="h-3.5 w-3.5" />
                          <span>{meta.shortLabel}</span>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {standing && (
              <div className="flex flex-wrap items-center gap-3">
                <div className="rounded-xl border border-border bg-muted/40 px-5 py-3 text-center">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Peringkat
                  </div>
                  <div className="font-mono text-3xl font-black text-foreground tabular-score">
                    #{standing.rank}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    dari {data.totalPlayersInSeason}
                  </div>
                </div>

                <div
                  className="rounded-xl border px-5 py-3 text-center"
                  style={{
                    backgroundColor: "var(--league-soft-bg)",
                    borderColor: "var(--league-soft-border)",
                  }}
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Total Poin
                  </div>
                  <div className="font-mono text-3xl font-black text-primary tabular-score">
                    {standing.totalPoints}
                  </div>
                  <div className="font-mono text-[10px] text-muted-foreground tabular-score">
                    {standing.attendancePoints}H + {standing.matchPoints}M
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Stat Grid */}
      {standing && (
        <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
          <Card className="py-3.5 shadow-2xs">
            <CardContent className="px-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Rekor M-S-K</span>
                <Trophy className="h-3.5 w-3.5 text-primary" />
              </div>
              <div className="mt-2 font-mono text-xl font-black tabular-score">
                <span className="text-emerald-600 dark:text-emerald-400">
                  {standing.wins}
                </span>
                -<span className="text-muted-foreground">{standing.draws}</span>
                -
                <span className="text-rose-600 dark:text-rose-400">
                  {standing.losses}
                </span>
              </div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">
                {standing.played} laga resmi
              </div>
            </CardContent>
          </Card>

          <Card className="py-3.5 shadow-2xs">
            <CardContent className="px-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Win Rate</span>
                <TrendingUp className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div className="mt-2 font-mono text-xl font-black text-emerald-600 dark:text-emerald-400 tabular-score">
                {standing.winRate}%
              </div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">
                Unbeaten: {standing.unbeatenRate}%
              </div>
            </CardContent>
          </Card>

          <Card className="py-3.5 shadow-2xs">
            <CardContent className="px-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Kehadiran</span>
                <CalendarCheck2 className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              </div>
              <div className="mt-2 font-mono text-xl font-black tabular-score">
                {standing.attendances}×
              </div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">
                +{standing.attendancePoints} poin hadir
              </div>
            </CardContent>
          </Card>

          <Card className="py-3.5 shadow-2xs">
            <CardContent className="px-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Win Streak</span>
                <Flame className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400" />
              </div>
              <div className="mt-2 font-mono text-xl font-black tabular-score">
                {standing.longestWinStreak}×
              </div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">
                Unbeaten max: {standing.longestUnbeatenStreak}×
              </div>
            </CardContent>
          </Card>

          <Card className="py-3.5 shadow-2xs">
            <CardContent className="px-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Selisih Skor</span>
                <Shield className="h-3.5 w-3.5 text-primary" />
              </div>
              <div
                className={cn(
                  "mt-2 font-mono text-xl font-black tabular-score",
                  standing.pointDiff >= 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                )}
              >
                {standing.pointDiff >= 0
                  ? `+${standing.pointDiff}`
                  : standing.pointDiff}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                {standing.pointsFor} – {standing.pointsAgainst}
              </div>
            </CardContent>
          </Card>

          <Card className="py-3.5 shadow-2xs">
            <CardContent className="px-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Selisih Set</span>
                <Award className="h-3.5 w-3.5 text-primary" />
              </div>
              <div
                className={cn(
                  "mt-2 font-mono text-xl font-black tabular-score",
                  standing.setDiff >= 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                )}
              >
                {standing.setDiff >= 0
                  ? `+${standing.setDiff}`
                  : standing.setDiff}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                {standing.setsWon}M – {standing.setsLost}K
              </div>
            </CardContent>
          </Card>
        </section>
      )}

      {/* Trend Chart */}
      <Card className="py-5 shadow-2xs">
        <CardHeader className="px-5 pb-2">
          <CardTitle className="flex items-center gap-2 font-display text-base font-extrabold">
            <TrendingUp className="h-4 w-4 text-primary" />
            Grafik Tren Poin Kumulatif per Matchday
          </CardTitle>
        </CardHeader>
        <CardContent className="px-5">
          <TrendChart data={data.trends} />
        </CardContent>
      </Card>

      {/* Partner Chemistry & Opponents Breakdown */}
      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="py-5 shadow-2xs">
          <CardHeader className="px-5 pb-2">
            <CardTitle className="flex items-center gap-2 font-display text-base font-extrabold">
              <HeartHandshake className="h-4 w-4 text-primary" />
              Partner Chemistry (Rekan Setim)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 px-5">
            {data.partners.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                Belum ada data pasangan di musim ini.
              </p>
            ) : (
              data.partners.map((p) => (
                <Link
                  key={p.pairKey}
                  href={`/stats?tab=h2h&playerA=${player.id}&playerB=${p.partner.id}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-muted/35 p-2.5 transition hover:border-primary/40 hover:bg-muted/70"
                >
                  <div className="flex items-center gap-3">
                    <PlayerAvatar
                      name={p.partner.name}
                      seed={p.partner.avatarSeed}
                      avatarStyle={p.partner.avatarStyle}
                      size="sm"
                    />
                    <div>
                      <div className="text-sm font-bold">{p.partner.name}</div>
                      <div className="font-mono text-[11px] text-muted-foreground">
                        {p.played} main • {p.wins}M-{p.draws}S-{p.losses}K
                      </div>
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-score">
                    <div className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                      {p.winRate}% WR
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {p.pointDiff >= 0 ? `+${p.pointDiff}` : p.pointDiff} skor
                    </div>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="py-5 shadow-2xs">
          <CardHeader className="px-5 pb-2">
            <CardTitle className="flex items-center gap-2 font-display text-base font-extrabold">
              <Swords className="h-4 w-4 text-rose-600 dark:text-rose-400" />
              Rekor Lawan (Head-to-Head)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 px-5">
            {data.opponents.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                Belum ada riwayat lawan di musim ini.
              </p>
            ) : (
              data.opponents.slice(0, 8).map((o) => (
                <Link
                  key={o.opponent.id}
                  href={`/stats?tab=h2h&playerA=${player.id}&playerB=${o.opponent.id}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-muted/35 p-2.5 transition hover:border-primary/40 hover:bg-muted/70"
                >
                  <div className="flex items-center gap-3">
                    <PlayerAvatar
                      name={o.opponent.name}
                      seed={o.opponent.avatarSeed}
                      avatarStyle={o.opponent.avatarStyle}
                      size="sm"
                    />
                    <div>
                      <div className="text-sm font-bold">{o.opponent.name}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {o.played}× berhadapan
                      </div>
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-score">
                    <div className="text-xs font-extrabold">
                      <span className="text-emerald-600 dark:text-emerald-400">
                        {o.wins}M
                      </span>
                      -<span className="text-muted-foreground">{o.draws}S</span>
                      -
                      <span className="text-rose-600 dark:text-rose-400">
                        {o.losses}K
                      </span>
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {o.pointDiff >= 0 ? `+${o.pointDiff}` : o.pointDiff} skor
                    </div>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </section>

      {/* Match History */}
      <section className="space-y-3.5">
        <h2 className="font-display text-lg font-extrabold">
          Riwayat Pertandingan ({data.matches.length})
        </h2>
        <div className="grid gap-3.5 md:grid-cols-2">
          {data.matches.map((m) => (
            <MatchCard key={m.id} match={m} showMatchday />
          ))}
        </div>
      </section>
    </div>
  );
}
