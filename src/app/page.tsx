"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowUpRight,
  Radio,
  RefreshCw,
  Search,
} from "lucide-react";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { AwardLegend, PlayerAwardIcons } from "@/components/AwardIcon";
import type { PlayerAwardBadge } from "@/lib/awards";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
  recentForm: Array<"W" | "D" | "L">;
  awardBadges: PlayerAwardBadge[];
}

interface DashboardStandingsData {
  settings: {
    leagueName: string;
    subtitle: string;
    venue: string;
    playDay: string;
  };
  seasons: Season[];
  activeSeason: Season | null;
  standings: PlayerStanding[];
  matchdays: Array<{
    id: string;
    title: string;
    date: string;
    status: string;
  }>;
}

function StandingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlSeasonId = searchParams.get("season") || "";

  const [data, setData] = useState<DashboardStandingsData | null>(null);
  const [seasonId, setSeasonId] = useState<string>(urlSeasonId);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const loadStandings = useCallback(async (selectedSeason?: string) => {
    setLoading(true);
    setError(null);
    try {
      const qs = selectedSeason ? `?seasonId=${selectedSeason}` : "";
      const res = await fetch(`/api/dashboard${qs}`, { cache: "no-store" });
      if (!res.ok) {
        throw new Error("Gagal memuat data klasemen dari server.");
      }
      const json: DashboardStandingsData = await res.json();
      setData(json);
      if (!selectedSeason && json.activeSeason?.id) {
        setSeasonId(json.activeSeason.id);
      } else if (selectedSeason) {
        setSeasonId(selectedSeason);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan jaringan."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStandings(urlSeasonId || undefined);
  }, [urlSeasonId, loadStandings]);

  const handleSeasonChange = (nextId: string) => {
    setSeasonId(nextId);
    const params = new URLSearchParams(searchParams.toString());
    params.set("season", nextId);
    router.replace(`/?${params.toString()}`, { scroll: false });
  };

  const filteredStandings = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    if (!q) return data.standings;
    return data.standings.filter((s) =>
      s.player.name.toLowerCase().includes(q)
    );
  }, [data, search]);

  const liveMatchday = data?.matchdays.find((m) => m.status === "LIVE");
  const season = data?.activeSeason;

  if (loading && !data) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-[480px] w-full rounded-xl" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <Card className="border-destructive/30">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
          <AlertCircle className="h-8 w-8 text-destructive" />
          <div className="space-y-1">
            <h2 className="font-display text-base font-bold">
              Tidak Dapat Memuat Klasemen
            </h2>
            <p className="text-xs text-muted-foreground">{error}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadStandings(seasonId || undefined)}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Coba Lagi
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      {/* Premier League Style Compact Masthead & Filter Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-4 shadow-2xs sm:p-5 lg:flex-row lg:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: "var(--league-brand)" }}
            />
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Klasemen Resmi
              {data?.settings.playDay ? ` • ${data.settings.playDay}` : ""}
              {data?.settings.venue ? ` • ${data.settings.venue}` : ""}
            </span>
            {liveMatchday && (
              <Link href={`/matchdays?id=${liveMatchday.id}`}>
                <Badge
                  variant="destructive"
                  className="gap-1 px-2 py-0.5 text-[10px] font-bold uppercase"
                >
                  <Radio className="h-2.5 w-2.5 animate-pulse" />
                  LIVE: {liveMatchday.title}
                </Badge>
              </Link>
            )}
          </div>

          <h1 className="font-display text-2xl font-black tracking-tight text-foreground sm:text-3xl">
            Klasemen {season ? season.name : "Liga"}
          </h1>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama pemain..."
              className="h-9 pl-9 text-xs"
            />
          </div>

          {data && data.seasons.length > 0 && (
            <Select value={seasonId} onValueChange={handleSeasonChange}>
              <SelectTrigger className="h-9 w-full text-xs font-semibold sm:w-52">
                <SelectValue placeholder="Pilih Musim" />
              </SelectTrigger>
              <SelectContent>
                {data.seasons.map((s) => (
                  <SelectItem key={s.id} value={s.id} className="text-xs">
                    {s.name} {s.isActive ? "(Aktif)" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {/* Main Standings Table — Clean Premier League Layout */}
      <Card className="overflow-hidden py-0 shadow-2xs">
        <div className="overflow-x-auto">
          <Table className="min-w-[420px] sm:min-w-[640px]">
            <TableHeader>
              <TableRow className="border-b border-border bg-muted/60 hover:bg-muted/60">
                <TableHead className="sticky left-0 z-20 w-9 min-w-9 max-w-9 bg-muted/95 px-1 text-center text-[11px] font-bold uppercase tracking-wider text-muted-foreground backdrop-blur-xs sm:w-14 sm:min-w-14 sm:max-w-14 sm:px-3">
                  Pos
                </TableHead>
                <TableHead className="sticky left-9 z-20 w-[124px] min-w-[124px] max-w-[124px] bg-muted/95 px-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground shadow-[inset_-1px_0_0_0_var(--border)] backdrop-blur-xs sm:left-14 sm:w-auto sm:min-w-[190px] sm:max-w-none sm:px-3 sm:shadow-none">
                  Pemain
                </TableHead>
                <TableHead className="px-1.5 text-center text-[11px] font-bold uppercase tracking-wider text-muted-foreground sm:px-2.5">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="cursor-help">Main</span>
                    </TooltipTrigger>
                    <TooltipContent>Jumlah Pertandingan Resmi</TooltipContent>
                  </Tooltip>
                </TableHead>
                <TableHead className="px-1.5 text-center text-[11px] font-bold uppercase tracking-wider text-muted-foreground sm:px-2.5">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="cursor-help">M</span>
                    </TooltipTrigger>
                    <TooltipContent>Menang</TooltipContent>
                  </Tooltip>
                </TableHead>
                <TableHead className="px-1.5 text-center text-[11px] font-bold uppercase tracking-wider text-muted-foreground sm:px-2.5">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="cursor-help">S</span>
                    </TooltipTrigger>
                    <TooltipContent>Seri / Imbang 1-1</TooltipContent>
                  </Tooltip>
                </TableHead>
                <TableHead className="px-1.5 text-center text-[11px] font-bold uppercase tracking-wider text-muted-foreground sm:px-2.5">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="cursor-help">K</span>
                    </TooltipTrigger>
                    <TooltipContent>Kalah</TooltipContent>
                  </Tooltip>
                </TableHead>
                <TableHead className="hidden px-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-muted-foreground md:table-cell">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="cursor-help">Hadir</span>
                    </TooltipTrigger>
                    <TooltipContent>Total Kehadiran Sesi</TooltipContent>
                  </Tooltip>
                </TableHead>
                <TableHead className="hidden px-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-muted-foreground md:table-cell">
                  Set +/-
                </TableHead>
                <TableHead className="px-1.5 text-center text-[11px] font-bold uppercase tracking-wider text-muted-foreground sm:px-2.5">
                  Skor +/-
                </TableHead>
                <TableHead className="hidden px-3 text-center text-[11px] font-bold uppercase tracking-wider text-muted-foreground sm:table-cell">
                  5 Terakhir
                </TableHead>
                <TableHead className="px-2.5 text-right text-[11px] font-extrabold uppercase tracking-wider text-foreground sm:px-4">
                  Poin
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {filteredStandings.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={11}
                    className="py-12 text-center text-sm text-muted-foreground"
                  >
                    {search
                      ? "Tidak ada pemain yang cocok dengan pencarian."
                      : "Belum ada data klasemen pada musim ini."}
                  </TableCell>
                </TableRow>
              ) : (
                filteredStandings.map((row) => {
                  const isLeader = row.rank === 1;
                  const isPodium = row.rank === 2 || row.rank === 3;

                  return (
                    <TableRow
                      key={row.player.id}
                      className="group border-b border-border/70 transition-colors hover:bg-muted/40"
                    >
                      {/* Sticky Rank Cell with Premier League zone indicator bar */}
                      <TableCell className="sticky left-0 z-10 w-9 min-w-9 max-w-9 bg-card py-2.5 pl-1.5 pr-1 text-center font-mono text-xs font-bold tabular-score group-hover:bg-muted/40 sm:w-14 sm:min-w-14 sm:max-w-14 sm:px-3 sm:py-3">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "absolute bottom-0 left-0 top-0 w-1",
                            isLeader
                              ? "bg-amber-500"
                              : isPodium
                              ? "bg-emerald-500"
                              : "bg-transparent"
                          )}
                        />
                        <span
                          className={cn(
                            "inline-flex h-5 w-5 items-center justify-center rounded text-[11px] font-extrabold sm:h-6 sm:w-6 sm:text-xs",
                            isLeader
                              ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                              : isPodium
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "text-muted-foreground"
                          )}
                        >
                          {row.rank}
                        </span>
                      </TableCell>

                      {/* Sticky Player Cell + Inline Award Icons */}
                      <TableCell className="sticky left-9 z-10 w-[124px] min-w-[124px] max-w-[124px] bg-card px-1.5 py-2.5 shadow-[inset_-1px_0_0_0_var(--border)] group-hover:bg-muted/40 sm:left-14 sm:w-auto sm:min-w-[190px] sm:max-w-none sm:px-3 sm:py-3 sm:shadow-none">
                        <div className="flex w-[112px] max-w-[112px] items-center gap-1.5 overflow-hidden sm:w-auto sm:max-w-none sm:gap-2.5 sm:overflow-visible">
                          <Link
                            href={`/players/${row.player.id}`}
                            aria-label={row.player.name}
                            className="shrink-0"
                          >
                            <PlayerAvatar
                              name={row.player.name}
                              seed={row.player.avatarSeed}
                              avatarStyle={row.player.avatarStyle}
                              size="sm"
                              className="h-6 w-6 sm:h-8 sm:w-8"
                            />
                          </Link>
                          <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-2">
                            <Link
                              href={`/players/${row.player.id}`}
                              title={row.player.name}
                              className="block truncate text-xs font-bold leading-tight text-foreground hover:underline group-hover:text-primary sm:text-sm"
                            >
                              {row.player.name}
                            </Link>
                            <PlayerAwardIcons
                              badges={row.awardBadges}
                              compactMobile
                            />
                          </div>
                        </div>
                      </TableCell>

                      {/* Main (Played) */}
                      <TableCell className="px-1.5 py-2.5 text-center font-mono text-xs font-semibold tabular-score sm:px-2.5 sm:py-3">
                        {row.played}
                      </TableCell>

                      {/* Menang */}
                      <TableCell className="px-1.5 py-2.5 text-center font-mono text-xs font-semibold text-foreground tabular-score sm:px-2.5 sm:py-3">
                        {row.wins}
                      </TableCell>

                      {/* Seri */}
                      <TableCell className="px-1.5 py-2.5 text-center font-mono text-xs text-muted-foreground tabular-score sm:px-2.5 sm:py-3">
                        {row.draws}
                      </TableCell>

                      {/* Kalah */}
                      <TableCell className="px-1.5 py-2.5 text-center font-mono text-xs text-muted-foreground tabular-score sm:px-2.5 sm:py-3">
                        {row.losses}
                      </TableCell>

                      {/* Hadir */}
                      <TableCell className="hidden px-2.5 py-3 text-center font-mono text-xs text-muted-foreground tabular-score md:table-cell">
                        {row.attendances}×
                      </TableCell>

                      {/* Set +/- */}
                      <TableCell className="hidden px-2.5 py-3 text-center font-mono text-xs font-semibold tabular-score md:table-cell">
                        <span
                          className={cn(
                            row.setDiff > 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : row.setDiff < 0
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-muted-foreground"
                          )}
                        >
                          {row.setDiff > 0 ? `+${row.setDiff}` : row.setDiff}
                        </span>
                      </TableCell>

                      {/* Skor +/- */}
                      <TableCell className="px-1.5 py-2.5 text-center font-mono text-xs font-semibold tabular-score sm:px-2.5 sm:py-3">
                        <span
                          className={cn(
                            row.pointDiff > 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : row.pointDiff < 0
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-muted-foreground"
                          )}
                        >
                          {row.pointDiff > 0
                            ? `+${row.pointDiff}`
                            : row.pointDiff}
                        </span>
                      </TableCell>

                      {/* Form 5 */}
                      <TableCell className="hidden px-3 py-3 sm:table-cell">
                        <div className="flex items-center justify-center gap-1">
                          {row.recentForm.length === 0 ? (
                            <span className="text-xs text-muted-foreground">
                              —
                            </span>
                          ) : (
                            row.recentForm.map((f, i) => (
                              <span
                                key={i}
                                className={cn(
                                  "inline-flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] font-extrabold text-white",
                                  f === "W"
                                    ? "bg-emerald-600"
                                    : f === "D"
                                    ? "bg-slate-400 dark:bg-slate-600"
                                    : "bg-rose-600"
                                )}
                              >
                                {f === "W" ? "M" : f === "D" ? "S" : "K"}
                              </span>
                            ))
                          )}
                        </div>
                      </TableCell>

                      {/* Total Points */}
                      <TableCell className="bg-muted/25 px-2.5 py-2.5 text-right sm:px-4 sm:py-3">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="cursor-help font-mono text-sm font-black text-foreground tabular-score sm:text-base">
                              {row.totalPoints}
                            </span>
                          </TooltipTrigger>
                          <TooltipContent side="left" className="text-xs">
                            {row.attendancePoints} poin hadir + {row.matchPoints}{" "}
                            poin laga
                          </TooltipContent>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Footer Legend & Quick Rules */}
        <div className="space-y-3 border-t border-border bg-muted/30 px-4 py-3.5 sm:px-5">
          <div className="flex flex-col justify-between gap-2 text-xs text-muted-foreground sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" />
                <span>Pemuncak Klasemen</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
                <span>Zona Podium (Top 3)</span>
              </span>
              {season && (
                <span>
                  Aturan Poin: Menang +{season.winPoints} • Seri +
                  {season.drawPoints} • Kalah {season.lossPoints} • Hadir +
                  {season.attendancePoints}
                </span>
              )}
            </div>

            <Link
              href={seasonId ? `/stats?season=${seasonId}` : "/stats"}
              className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary hover:underline"
            >
              Statistik Lengkap &amp; Awards
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <AwardLegend className="border-t border-border/60 pt-2.5" />
        </div>
      </Card>
    </div>
  );
}

export default function StandingsHomePage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-5">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-[480px] w-full rounded-xl" />
        </div>
      }
    >
      <StandingsContent />
    </Suspense>
  );
}
