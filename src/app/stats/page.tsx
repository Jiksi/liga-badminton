"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useState,
} from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeftRight,
  Award,
  BarChart3,
  CalendarDays,
  ChevronRight,
  Crown,
  Flame,
  HeartHandshake,
  Radio,
  RefreshCw,
  Swords,
  Trophy,
  Users,
} from "lucide-react";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { MatchCard, type MatchItem } from "@/components/MatchCard";
import { AwardGlyph, PlayerAwardIcons } from "@/components/AwardIcon";
import {
  AWARD_META,
  type AwardId,
  type PlayerAwardBadge,
} from "@/lib/awards";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  pointDiff: number;
  winRate: number;
  awardBadges: PlayerAwardBadge[];
}

interface SeasonAward {
  id: AwardId;
  title: string;
  subtitle: string;
  metric: string;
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
  setsWon: number;
  setsLost: number;
  pointDiff: number;
  winRate: number;
  pointsEarned: number;
}

interface DashboardStatsResponse {
  seasons: Season[];
  activeSeason: Season | null;
  standings: PlayerStanding[];
  awards: SeasonAward[];
  topPairs: PairChemistry[];
  recentMatches: MatchItem[];
  liveMatches: MatchItem[];
  summary: {
    totalPlayers: number;
    totalMatchdays: number;
    completedMatches: number;
    liveMatchesCount: number;
  };
}

interface H2HResponse {
  players: Player[];
  seasons: Season[];
  allPairs: PairChemistry[];
  h2h: {
    playerA: Player;
    playerB: Player;
    versus: {
      played: number;
      winsA: number;
      draws: number;
      winsB: number;
      setsA: number;
      setsB: number;
      pointsA: number;
      pointsB: number;
      matches: MatchItem[];
    };
    asPartners: {
      played: number;
      wins: number;
      draws: number;
      losses: number;
      setsWon: number;
      setsLost: number;
      pointDiff: number;
      winRate: number;
      matches: MatchItem[];
    };
  } | null;
}

function StatsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialTab = searchParams.get("tab") || "overview";
  const initialSeason = searchParams.get("season") || "";
  const initialPlayerA = searchParams.get("playerA") || "";
  const initialPlayerB = searchParams.get("playerB") || "";
  const initialH2HSeason = searchParams.get("h2hSeason") || "all";

  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [seasonId, setSeasonId] = useState<string>(initialSeason);
  const [dashboard, setDashboard] = useState<DashboardStatsResponse | null>(
    null
  );
  const [loadingDash, setLoadingDash] = useState(true);
  const [errorDash, setErrorDash] = useState<string | null>(null);

  // H2H & All Pairs state
  const [playerA, setPlayerA] = useState<string>(initialPlayerA);
  const [playerB, setPlayerB] = useState<string>(initialPlayerB);
  const [h2hSeason, setH2hSeason] = useState<string>(initialH2HSeason);
  const [h2hData, setH2hData] = useState<H2HResponse | null>(null);
  const [loadingH2H, setLoadingH2H] = useState(true);

  const loadDashboardStats = useCallback(async (selectedSeason?: string) => {
    setLoadingDash(true);
    setErrorDash(null);
    try {
      const qs = selectedSeason ? `?seasonId=${selectedSeason}` : "";
      const res = await fetch(`/api/dashboard${qs}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal memuat data statistik.");
      const json: DashboardStatsResponse = await res.json();
      setDashboard(json);
      if (!selectedSeason && json.activeSeason?.id) {
        setSeasonId(json.activeSeason.id);
      } else if (selectedSeason) {
        setSeasonId(selectedSeason);
      }
    } catch (err) {
      setErrorDash(
        err instanceof Error ? err.message : "Terjadi kesalahan jaringan."
      );
    } finally {
      setLoadingDash(false);
    }
  }, []);

  const loadH2HData = useCallback(
    async (a: string, b: string, sId: string) => {
      setLoadingH2H(true);
      try {
        const params = new URLSearchParams();
        if (a && b && a !== b) {
          params.set("playerA", a);
          params.set("playerB", b);
        }
        if (sId) params.set("seasonId", sId);

        const res = await fetch(`/api/h2h?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const json: H2HResponse = await res.json();
        setH2hData(json);

        if ((!a || !b || a === b) && json.players?.length >= 2) {
          const defA = json.players[0].id;
          const defB = json.players[1].id;
          setPlayerA(defA);
          setPlayerB(defB);
          const r2 = await fetch(
            `/api/h2h?playerA=${defA}&playerB=${defB}&seasonId=${sId}`,
            { cache: "no-store" }
          );
          if (r2.ok) setH2hData(await r2.json());
        }
      } finally {
        setLoadingH2H(false);
      }
    },
    []
  );

  useEffect(() => {
    loadDashboardStats(initialSeason || undefined);
  }, [initialSeason, loadDashboardStats]);

  useEffect(() => {
    loadH2HData(initialPlayerA, initialPlayerB, initialH2HSeason);
  }, [initialPlayerA, initialPlayerB, initialH2HSeason, loadH2HData]);

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t && t !== activeTab) setActiveTab(t);
  }, [searchParams, activeTab]);

  const syncUrl = (updates: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v) params.set(k, v);
      else params.delete(k);
    }
    router.replace(`/stats?${params.toString()}`, { scroll: false });
  };

  const handleSeasonChange = (nextSeason: string) => {
    setSeasonId(nextSeason);
    syncUrl({ season: nextSeason });
    loadDashboardStats(nextSeason);
  };

  const handleTabChange = (nextTab: string) => {
    setActiveTab(nextTab);
    syncUrl({ tab: nextTab });
  };

  const handleComparePlayers = (nextA: string, nextB: string, nextS: string) => {
    setPlayerA(nextA);
    setPlayerB(nextB);
    setH2hSeason(nextS);
    setActiveTab("h2h");
    syncUrl({
      tab: "h2h",
      playerA: nextA,
      playerB: nextB,
      h2hSeason: nextS,
    });
    if (nextA && nextB && nextA !== nextB) {
      loadH2HData(nextA, nextB, nextS);
    }
  };

  if (loadingDash && !dashboard) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full rounded-xl" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-24 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    );
  }

  if (errorDash && !dashboard) {
    return (
      <Card className="border-destructive/30">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
          <AlertCircle className="h-8 w-8 text-destructive" />
          <div className="space-y-1">
            <h2 className="font-display text-base font-bold">
              Tidak Dapat Memuat Statistik
            </h2>
            <p className="text-xs text-muted-foreground">{errorDash}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadDashboardStats(seasonId || undefined)}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Coba Lagi
          </Button>
        </CardContent>
      </Card>
    );
  }

  const top3 = dashboard?.standings.slice(0, 3) ?? [];
  const h2h = h2hData?.h2h;
  const totalVs = h2h?.versus.played ?? 0;
  const pctA = totalVs > 0 ? (h2h!.versus.winsA / totalVs) * 100 : 33.3;
  const pctDraw = totalVs > 0 ? (h2h!.versus.draws / totalVs) * 100 : 33.3;
  const pctB = totalVs > 0 ? (h2h!.versus.winsB / totalVs) * 100 : 33.3;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-4 shadow-2xs sm:flex-row sm:items-center sm:p-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <BarChart3 className="h-3.5 w-3.5 text-primary" />
            <span>Pusat Analitik Liga</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-black tracking-tight sm:text-3xl">
            Statistik, Awards &amp; Head-to-Head
          </h1>
        </div>

        {dashboard && dashboard.seasons.length > 0 && (
          <Select value={seasonId} onValueChange={handleSeasonChange}>
            <SelectTrigger className="h-9 w-full text-xs font-semibold sm:w-56">
              <SelectValue placeholder="Pilih Musim" />
            </SelectTrigger>
            <SelectContent>
              {dashboard.seasons.map((s) => (
                <SelectItem key={s.id} value={s.id} className="text-xs">
                  {s.name} {s.isActive ? "(Aktif)" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {/* KPI Summary Cards */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Card className="gap-1.5 py-4 shadow-2xs">
          <CardContent className="px-4">
            <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
              <span>Pemain Aktif</span>
              <Users className="h-4 w-4 text-primary" />
            </div>
            <div className="mt-2 font-mono text-2xl font-black tabular-score sm:text-3xl">
              {dashboard?.summary.totalPlayers ?? 0}
            </div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">
              Terdaftar di liga
            </div>
          </CardContent>
        </Card>

        <Card className="gap-1.5 py-4 shadow-2xs">
          <CardContent className="px-4">
            <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
              <span>Matchday</span>
              <CalendarDays className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            </div>
            <div className="mt-2 font-mono text-2xl font-black tabular-score sm:text-3xl">
              {dashboard?.summary.totalMatchdays ?? 0}
            </div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">
              Sesi musim berjalan
            </div>
          </CardContent>
        </Card>

        <Card className="gap-1.5 py-4 shadow-2xs">
          <CardContent className="px-4">
            <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
              <span>Laga Selesai</span>
              <Trophy className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="mt-2 font-mono text-2xl font-black tabular-score sm:text-3xl">
              {dashboard?.summary.completedMatches ?? 0}
            </div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">
              Pertandingan ganda resmi
            </div>
          </CardContent>
        </Card>

        <Card className="gap-1.5 py-4 shadow-2xs">
          <CardContent className="px-4">
            <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
              <span>Menunggu / Live</span>
              <Radio className="h-4 w-4 text-rose-600 dark:text-rose-400" />
            </div>
            <div className="mt-2 font-mono text-2xl font-black tabular-score sm:text-3xl">
              {dashboard?.liveMatches.length ?? 0}
            </div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">
              <Link href="/scoreboard" className="font-semibold text-primary hover:underline">
                Buka Live Scoreboard →
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Main Analytics Tabs */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-5">
        <TabsList className="grid w-full grid-cols-3 sm:w-auto sm:inline-flex">
          <TabsTrigger value="overview" className="gap-1.5 text-xs font-bold">
            <Award className="h-3.5 w-3.5" />
            <span>Awards &amp; Sorotan</span>
          </TabsTrigger>
          <TabsTrigger value="pairs" className="gap-1.5 text-xs font-bold">
            <HeartHandshake className="h-3.5 w-3.5" />
            <span>Top Partner</span>
          </TabsTrigger>
          <TabsTrigger value="h2h" className="gap-1.5 text-xs font-bold">
            <Swords className="h-3.5 w-3.5" />
            <span>Head-to-Head</span>
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: OVERVIEW (PODIUM, FULL AWARDS, TOP PAIRS PREVIEW, RECENT MATCHES) */}
        <TabsContent value="overview" className="space-y-8">
          {/* Top 3 Podium */}
          {top3.length > 0 && (
            <section className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
                  <Crown className="h-5 w-5 text-amber-500" />
                  Podium Top 3 Sementara
                </h2>
                <Link
                  href={seasonId ? `/?season=${seasonId}` : "/"}
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                >
                  Lihat Klasemen Lengkap <ChevronRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {top3.map((row, idx) => {
                  const topBorders = [
                    "border-t-4 border-t-amber-500",
                    "border-t-4 border-t-slate-400",
                    "border-t-4 border-t-orange-500",
                  ];
                  const rankPill = [
                    "bg-amber-500 text-white",
                    "bg-slate-500 text-white",
                    "bg-orange-500 text-white",
                  ];
                  return (
                    <Card
                      key={row.player.id}
                      className={cn(
                        "py-4 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md",
                        topBorders[idx]
                      )}
                    >
                      <CardContent className="space-y-4 px-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="relative shrink-0">
                              <PlayerAvatar
                                name={row.player.name}
                                seed={row.player.avatarSeed}
                                avatarStyle={row.player.avatarStyle}
                                size="lg"
                              />
                              <span
                                className={cn(
                                  "absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full font-mono text-[11px] font-black shadow-xs",
                                  rankPill[idx]
                                )}
                              >
                                {row.rank}
                              </span>
                            </div>
                            <div className="min-w-0 space-y-1">
                              <Link
                                href={`/players/${row.player.id}`}
                                className="block truncate font-display text-base font-extrabold hover:text-primary hover:underline"
                              >
                                {row.player.name}
                              </Link>
                              <PlayerAwardIcons badges={row.awardBadges} />
                            </div>
                          </div>

                          <div className="shrink-0 text-right">
                            <div className="font-mono text-2xl font-black leading-none text-foreground tabular-score">
                              {row.totalPoints}
                            </div>
                            <div className="mt-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                              Poin
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 rounded-lg bg-muted/60 p-2.5 text-center text-xs">
                          <div>
                            <div className="font-mono font-bold tabular-score">
                              {row.wins}M-{row.draws}S-{row.losses}K
                            </div>
                            <div className="text-[10px] text-muted-foreground">
                              Rekor
                            </div>
                          </div>
                          <div>
                            <div className="font-mono font-bold tabular-score">
                              {row.attendances}× (+{row.attendancePoints})
                            </div>
                            <div className="text-[10px] text-muted-foreground">
                              Hadir
                            </div>
                          </div>
                          <div>
                            <div
                              className={cn(
                                "font-mono font-bold tabular-score",
                                row.pointDiff >= 0
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-rose-600 dark:text-rose-400"
                              )}
                            >
                              {row.pointDiff >= 0
                                ? `+${row.pointDiff}`
                                : row.pointDiff}
                            </div>
                            <div className="text-[10px] text-muted-foreground">
                              Skor +/-
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </section>
          )}

          {/* Full Awards & Sorotan Musim Cards */}
          {dashboard && dashboard.awards.length > 0 && (
            <section className="space-y-3.5">
              <div>
                <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
                  <Award className="h-5 w-5 text-amber-500" />
                  Awards &amp; Sorotan Musim
                </h2>
                <p className="text-xs text-muted-foreground">
                  Rincian lengkap pemegang penghargaan musim ini (juga tampil
                  sebagai ikon di tabel klasemen utama).
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {dashboard.awards.map((award) => {
                  const meta = AWARD_META[award.id] ?? AWARD_META.mvp;
                  return (
                    <Card
                      key={award.id}
                      className={cn("py-4 shadow-2xs", meta.cardBorderClass)}
                    >
                      <CardContent className="space-y-3.5 px-5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2.5">
                            <span
                              className={cn(
                                "mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border",
                                meta.chipClass
                              )}
                            >
                              <AwardGlyph id={award.id} className="h-4 w-4" />
                            </span>
                            <div>
                              <div className="font-display text-sm font-extrabold">
                                {award.title}
                              </div>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {award.subtitle}
                              </p>
                            </div>
                          </div>
                          <Badge
                            variant="secondary"
                            className="shrink-0 font-mono text-xs font-extrabold"
                          >
                            {award.metric}
                          </Badge>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          {award.players.map((p) => (
                            <Link
                              key={p.id}
                              href={`/players/${p.id}`}
                              className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 py-1 pl-1 pr-3 text-xs font-bold text-foreground transition hover:border-primary/40 hover:bg-muted"
                            >
                              <PlayerAvatar
                                name={p.name}
                                seed={p.avatarSeed}
                                avatarStyle={p.avatarStyle}
                                size="xs"
                              />
                              <span>{p.name}</span>
                            </Link>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </section>
          )}

          {/* Top Partner Chemistry & Live/Recent Matches */}
          <section className="grid gap-6 lg:grid-cols-12">
            <Card className="py-5 shadow-2xs lg:col-span-5">
              <CardHeader className="px-5 pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 font-display text-base font-extrabold">
                    <HeartHandshake className="h-4 w-4 text-primary" />
                    Top Partner Chemistry
                  </CardTitle>
                  <Button
                    variant="link"
                    size="sm"
                    onClick={() => handleTabChange("pairs")}
                    className="h-auto p-0 text-xs font-bold"
                  >
                    Lihat semua
                  </Button>
                </div>
                <CardDescription className="text-xs">
                  Klik pasangan untuk membandingkan detail duet di Head-to-Head.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 px-5">
                {dashboard?.topPairs.slice(0, 6).map((pair, idx) => (
                  <button
                    type="button"
                    key={pair.pairKey}
                    onClick={() =>
                      handleComparePlayers(
                        pair.player1.id,
                        pair.player2.id,
                        seasonId || "all"
                      )
                    }
                    className="flex w-full items-center justify-between gap-3 rounded-lg border border-border/60 bg-muted/35 p-2.5 text-left transition hover:border-primary/40 hover:bg-muted/70"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="w-4 font-mono text-xs font-bold text-muted-foreground">
                        {idx + 1}
                      </span>
                      <div className="flex shrink-0 -space-x-2">
                        <PlayerAvatar
                          name={pair.player1.name}
                          seed={pair.player1.avatarSeed}
                          avatarStyle={pair.player1.avatarStyle}
                          size="sm"
                          className="ring-2 ring-card"
                        />
                        <PlayerAvatar
                          name={pair.player2.name}
                          seed={pair.player2.avatarSeed}
                          avatarStyle={pair.player2.avatarStyle}
                          size="sm"
                          className="ring-2 ring-card"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold sm:text-sm">
                          {pair.player1.name} &amp; {pair.player2.name}
                        </div>
                        <div className="font-mono text-[11px] text-muted-foreground">
                          {pair.played} main • {pair.wins}M-{pair.draws}S-
                          {pair.losses}K
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right font-mono tabular-score">
                      <div className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                        {pair.winRate}% WR
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {pair.pointDiff >= 0
                          ? `+${pair.pointDiff}`
                          : pair.pointDiff}{" "}
                        skor
                      </div>
                    </div>
                  </button>
                ))}

                {(!dashboard || dashboard.topPairs.length === 0) && (
                  <p className="py-6 text-center text-xs text-muted-foreground">
                    Belum ada data duet ganda.
                  </p>
                )}
              </CardContent>
            </Card>

            <div className="space-y-3.5 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-base font-extrabold">
                  <Flame className="h-4 w-4 text-primary" />
                  Pertandingan Berlangsung &amp; Terbaru
                </h2>
                <Link
                  href="/matchdays"
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                >
                  Semua Matchday <ChevronRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="grid gap-3.5 md:grid-cols-2">
                {[
                  ...(dashboard?.liveMatches.slice(0, 2) ?? []),
                  ...(dashboard?.recentMatches.slice(0, 4) ?? []),
                ]
                  .slice(0, 4)
                  .map((m) => (
                    <MatchCard key={m.id} match={m} showMatchday />
                  ))}
              </div>

              {dashboard &&
                dashboard.liveMatches.length === 0 &&
                dashboard.recentMatches.length === 0 && (
                  <Card className="py-10 text-center text-xs text-muted-foreground">
                    Belum ada pertandingan tercatat pada musim ini.
                  </Card>
                )}
            </div>
          </section>
        </TabsContent>

        {/* TAB 2: ALL DOUBLES PAIRS LEADERBOARD */}
        <TabsContent value="pairs">
          <Card className="overflow-hidden py-0 shadow-2xs">
            <CardHeader className="border-b border-border px-5 py-4">
              <CardTitle className="font-display text-lg font-extrabold">
                Peringkat Chemistry Semua Pasangan Ganda
              </CardTitle>
              <CardDescription className="text-xs">
                Klik baris pasangan mana saja untuk melihat rekor duet &amp;
                head-to-head mereka.
              </CardDescription>
            </CardHeader>

            <div className="overflow-x-auto">
              <Table className="min-w-[600px]">
                <TableHeader>
                  <TableRow className="bg-muted/60 hover:bg-muted/60">
                    <TableHead className="w-12 text-center text-[11px] font-bold uppercase">
                      #
                    </TableHead>
                    <TableHead className="text-[11px] font-bold uppercase">
                      Pasangan Ganda
                    </TableHead>
                    <TableHead className="text-center text-[11px] font-bold uppercase">
                      Main
                    </TableHead>
                    <TableHead className="text-center text-[11px] font-bold uppercase">
                      M / S / K
                    </TableHead>
                    <TableHead className="text-center text-[11px] font-bold uppercase">
                      Set
                    </TableHead>
                    <TableHead className="text-center text-[11px] font-bold uppercase">
                      Skor +/-
                    </TableHead>
                    <TableHead className="text-center text-[11px] font-bold uppercase">
                      Win %
                    </TableHead>
                    <TableHead className="px-4 text-right text-[11px] font-extrabold uppercase">
                      Poin Duet
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(h2hData?.allPairs || dashboard?.topPairs || []).map(
                    (pair, idx) => (
                      <TableRow
                        key={pair.pairKey}
                        onClick={() =>
                          handleComparePlayers(
                            pair.player1.id,
                            pair.player2.id,
                            h2hSeason
                          )
                        }
                        className="cursor-pointer hover:bg-muted/40"
                      >
                        <TableCell className="text-center font-mono text-xs font-bold text-muted-foreground">
                          {idx + 1}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="flex -space-x-2">
                              <PlayerAvatar
                                name={pair.player1.name}
                                seed={pair.player1.avatarSeed}
                                avatarStyle={pair.player1.avatarStyle}
                                size="sm"
                                className="ring-2 ring-card"
                              />
                              <PlayerAvatar
                                name={pair.player2.name}
                                seed={pair.player2.avatarSeed}
                                avatarStyle={pair.player2.avatarStyle}
                                size="sm"
                                className="ring-2 ring-card"
                              />
                            </div>
                            <span className="font-bold">
                              {pair.player1.name} &amp; {pair.player2.name}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-center font-mono text-xs font-bold">
                          {pair.played}
                        </TableCell>
                        <TableCell className="text-center font-mono text-xs font-semibold">
                          <span className="text-emerald-600 dark:text-emerald-400">
                            {pair.wins}
                          </span>
                          {" / "}
                          <span className="text-muted-foreground">
                            {pair.draws}
                          </span>
                          {" / "}
                          <span className="text-rose-600 dark:text-rose-400">
                            {pair.losses}
                          </span>
                        </TableCell>
                        <TableCell className="text-center font-mono text-xs">
                          {pair.setsWon ?? 0}–{pair.setsLost ?? 0}
                        </TableCell>
                        <TableCell className="text-center font-mono text-xs font-bold">
                          <span
                            className={
                              pair.pointDiff >= 0
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                            }
                          >
                            {pair.pointDiff >= 0
                              ? `+${pair.pointDiff}`
                              : pair.pointDiff}
                          </span>
                        </TableCell>
                        <TableCell className="text-center font-mono text-xs font-bold">
                          {pair.winRate}%
                        </TableCell>
                        <TableCell className="px-4 text-right font-mono text-sm font-black">
                          {pair.pointsEarned}
                        </TableCell>
                      </TableRow>
                    )
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        </TabsContent>

        {/* TAB 3: HEAD-TO-HEAD EXPLORER */}
        <TabsContent value="h2h" className="space-y-6">
          <Card className="py-4 shadow-2xs">
            <CardContent className="px-5">
              <div className="grid items-end gap-3 md:grid-cols-12">
                <div className="space-y-1.5 md:col-span-4">
                  <span className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Pemain A
                  </span>
                  <Select
                    value={playerA}
                    onValueChange={(val) =>
                      handleComparePlayers(val, playerB, h2hSeason)
                    }
                  >
                    <SelectTrigger className="w-full text-xs font-bold">
                      <SelectValue placeholder="Pilih Pemain A" />
                    </SelectTrigger>
                    <SelectContent>
                      {(h2hData?.players || []).map((p) => (
                        <SelectItem
                          key={p.id}
                          value={p.id}
                          disabled={p.id === playerB}
                          className="text-xs"
                        >
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex justify-center md:col-span-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() =>
                      handleComparePlayers(playerB, playerA, h2hSeason)
                    }
                    title="Tukar Pemain"
                    aria-label="Tukar Pemain A dan Pemain B"
                  >
                    <ArrowLeftRight className="h-4 w-4" />
                  </Button>
                </div>

                <div className="space-y-1.5 md:col-span-4">
                  <span className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Pemain B
                  </span>
                  <Select
                    value={playerB}
                    onValueChange={(val) =>
                      handleComparePlayers(playerA, val, h2hSeason)
                    }
                  >
                    <SelectTrigger className="w-full text-xs font-bold">
                      <SelectValue placeholder="Pilih Pemain B" />
                    </SelectTrigger>
                    <SelectContent>
                      {(h2hData?.players || []).map((p) => (
                        <SelectItem
                          key={p.id}
                          value={p.id}
                          disabled={p.id === playerA}
                          className="text-xs"
                        >
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5 md:col-span-3">
                  <span className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Periode Data
                  </span>
                  <Select
                    value={h2hSeason}
                    onValueChange={(val) =>
                      handleComparePlayers(playerA, playerB, val)
                    }
                  >
                    <SelectTrigger className="w-full text-xs font-bold">
                      <SelectValue placeholder="Pilih Periode" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" className="text-xs">
                        Sepanjang Masa
                      </SelectItem>
                      {(h2hData?.seasons || dashboard?.seasons || []).map(
                        (s) => (
                          <SelectItem key={s.id} value={s.id} className="text-xs">
                            {s.name}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {loadingH2H && !h2h ? (
            <Skeleton className="h-64 w-full rounded-xl" />
          ) : h2h ? (
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Versus Card */}
              <Card className="py-5 shadow-2xs">
                <CardContent className="space-y-5 px-5">
                  <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-2 font-display text-base font-extrabold">
                      <Swords className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                      Sebagai Lawan (Versus)
                    </h2>
                    <Badge variant="secondary" className="font-mono text-xs">
                      {h2h.versus.played} Pertemuan
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <Link
                      href={`/players/${h2h.playerA.id}`}
                      className="flex max-w-[120px] flex-col items-center text-center"
                    >
                      <PlayerAvatar
                        name={h2h.playerA.name}
                        seed={h2h.playerA.avatarSeed}
                        avatarStyle={h2h.playerA.avatarStyle}
                        size="lg"
                      />
                      <span className="mt-2 line-clamp-2 text-xs font-extrabold hover:text-primary sm:text-sm">
                        {h2h.playerA.name}
                      </span>
                    </Link>

                    <div className="flex items-center gap-4 font-mono tabular-score">
                      <div className="text-center">
                        <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
                          {h2h.versus.winsA}
                        </div>
                        <div className="text-[10px] uppercase text-muted-foreground">
                          Menang
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-xl font-black text-muted-foreground">
                          {h2h.versus.draws}
                        </div>
                        <div className="text-[10px] uppercase text-muted-foreground">
                          Seri
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-3xl font-black text-sky-600 dark:text-sky-400">
                          {h2h.versus.winsB}
                        </div>
                        <div className="text-[10px] uppercase text-muted-foreground">
                          Menang
                        </div>
                      </div>
                    </div>

                    <Link
                      href={`/players/${h2h.playerB.id}`}
                      className="flex max-w-[120px] flex-col items-center text-center"
                    >
                      <PlayerAvatar
                        name={h2h.playerB.name}
                        seed={h2h.playerB.avatarSeed}
                        avatarStyle={h2h.playerB.avatarStyle}
                        size="lg"
                      />
                      <span className="mt-2 line-clamp-2 text-xs font-extrabold hover:text-primary sm:text-sm">
                        {h2h.playerB.name}
                      </span>
                    </Link>
                  </div>

                  {/* Tug-of-war bar */}
                  <div className="flex h-2.5 overflow-hidden rounded-full bg-muted">
                    {totalVs > 0 && (
                      <>
                        <div
                          className="bg-emerald-600 transition-all"
                          style={{ width: `${pctA}%` }}
                        />
                        <div
                          className="bg-slate-400 transition-all"
                          style={{ width: `${pctDraw}%` }}
                        />
                        <div
                          className="bg-sky-600 transition-all"
                          style={{ width: `${pctB}%` }}
                        />
                      </>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 rounded-lg bg-muted/60 p-3 text-center font-mono text-xs">
                    <div>
                      <div className="text-[10px] uppercase text-muted-foreground">
                        Total Set
                      </div>
                      <div className="mt-0.5 font-extrabold">
                        <span className="text-emerald-600 dark:text-emerald-400">
                          {h2h.versus.setsA}
                        </span>{" "}
                        –{" "}
                        <span className="text-sky-600 dark:text-sky-400">
                          {h2h.versus.setsB}
                        </span>
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-muted-foreground">
                        Total Skor
                      </div>
                      <div className="mt-0.5 font-extrabold">
                        <span className="text-emerald-600 dark:text-emerald-400">
                          {h2h.versus.pointsA}
                        </span>{" "}
                        –{" "}
                        <span className="text-sky-600 dark:text-sky-400">
                          {h2h.versus.pointsB}
                        </span>
                      </div>
                    </div>
                  </div>

                  {h2h.versus.matches.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Riwayat Duel Terakhir
                      </div>
                      {h2h.versus.matches.slice(0, 3).map((m) => (
                        <MatchCard key={m.id} match={m} showMatchday />
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Partners Card */}
              <Card className="py-5 shadow-2xs">
                <CardContent className="space-y-5 px-5">
                  <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-2 font-display text-base font-extrabold">
                      <HeartHandshake className="h-4 w-4 text-primary" />
                      Sebagai Rekan Setim (Duet)
                    </h2>
                    <Badge variant="secondary" className="font-mono text-xs">
                      {h2h.asPartners.played} Main Bareng
                    </Badge>
                  </div>

                  {h2h.asPartners.played === 0 ? (
                    <div className="rounded-lg border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
                      {h2h.playerA.name} dan {h2h.playerB.name} belum pernah
                      dipasangkan satu tim pada periode ini.
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-4 gap-2 rounded-lg bg-muted/60 p-4 text-center font-mono tabular-score">
                        <div>
                          <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                            {h2h.asPartners.winRate}%
                          </div>
                          <div className="font-sans text-[10px] text-muted-foreground">
                            Win Rate
                          </div>
                        </div>
                        <div>
                          <div className="text-xl font-black">
                            {h2h.asPartners.wins}-{h2h.asPartners.draws}-
                            {h2h.asPartners.losses}
                          </div>
                          <div className="font-sans text-[10px] text-muted-foreground">
                            M-S-K
                          </div>
                        </div>
                        <div>
                          <div className="text-xl font-black">
                            {h2h.asPartners.setsWon}-{h2h.asPartners.setsLost}
                          </div>
                          <div className="font-sans text-[10px] text-muted-foreground">
                            Set
                          </div>
                        </div>
                        <div>
                          <div
                            className={cn(
                              "text-xl font-black",
                              h2h.asPartners.pointDiff >= 0
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                            )}
                          >
                            {h2h.asPartners.pointDiff >= 0
                              ? `+${h2h.asPartners.pointDiff}`
                              : h2h.asPartners.pointDiff}
                          </div>
                          <div className="font-sans text-[10px] text-muted-foreground">
                            Skor +/-
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          Riwayat Main Bareng
                        </div>
                        {h2h.asPartners.matches.slice(0, 3).map((m) => (
                          <MatchCard key={m.id} match={m} showMatchday />
                        ))}
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          ) : null}
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function StatsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-80 w-full rounded-xl" />
        </div>
      }
    >
      <StatsPageContent />
    </Suspense>
  );
}
