"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Flame,
  RefreshCw,
  Search,
  Swords,
  Users,
} from "lucide-react";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { PlayerAwardIcons } from "@/components/AwardIcon";
import type { PlayerAwardBadge } from "@/lib/awards";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface PlayerStanding {
  rank: number;
  player: {
    id: string;
    name: string;
    avatarSeed: string;
    avatarStyle: string;
    isActive: boolean;
  };
  attendances: number;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  totalPoints: number;
  pointDiff: number;
  winRate: number;
  longestWinStreak: number;
  awardBadges: PlayerAwardBadge[];
}

export default function PlayersPage() {
  const [standings, setStandings] = useState<PlayerStanding[]>([]);
  const [seasonName, setSeasonName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const loadPlayers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal memuat daftar pemain.");
      const data = await res.json();
      setStandings(data.standings || []);
      setSeasonName(data.activeSeason?.name || "");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan jaringan."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlayers();
  }, [loadPlayers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return standings;
    return standings.filter((s) => s.player.name.toLowerCase().includes(q));
  }, [standings, search]);

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-4 shadow-2xs sm:flex-row sm:items-center sm:p-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <Users className="h-3.5 w-3.5 text-primary" />
            <span>Skuad Liga {seasonName ? `• ${seasonName}` : ""}</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-black tracking-tight sm:text-3xl">
            Daftar Pemain
          </h1>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama pemain..."
            className="h-9 pl-9 text-xs"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Skeleton key={n} className="h-44 rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <Card className="border-destructive/30">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <AlertCircle className="h-8 w-8 text-destructive" />
            <p className="text-xs text-muted-foreground">{error}</p>
            <Button variant="outline" size="sm" onClick={loadPlayers}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              Coba Lagi
            </Button>
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="py-12 text-center text-sm text-muted-foreground">
          Tidak ada pemain ditemukan.
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s) => (
            <Card
              key={s.player.id}
              className="group py-4 shadow-2xs transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
            >
              <CardContent className="flex h-full flex-col justify-between gap-4 px-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Link href={`/players/${s.player.id}`} className="shrink-0">
                      <PlayerAvatar
                        name={s.player.name}
                        seed={s.player.avatarSeed}
                        avatarStyle={s.player.avatarStyle}
                        size="lg"
                      />
                    </Link>
                    <div className="min-w-0 space-y-1">
                      <Link
                        href={`/players/${s.player.id}`}
                        className="block truncate font-display text-base font-extrabold group-hover:text-primary hover:underline"
                      >
                        {s.player.name}
                      </Link>
                      <PlayerAwardIcons badges={s.awardBadges} />
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <Badge
                      variant={s.rank <= 3 ? "default" : "secondary"}
                      className={cn(
                        "font-mono text-[11px] font-extrabold",
                        s.rank === 1 && "bg-amber-500 text-white hover:bg-amber-500"
                      )}
                    >
                      #{s.rank}
                    </Badge>
                    <div className="mt-1 font-mono text-2xl font-black text-foreground tabular-score">
                      {s.totalPoints}
                    </div>
                    <div className="text-[10px] font-semibold uppercase text-muted-foreground">
                      Poin
                    </div>
                  </div>
                </div>

                <Link
                  href={`/players/${s.player.id}`}
                  className="grid grid-cols-4 gap-2 rounded-lg bg-muted/60 p-2.5 text-center font-mono text-xs transition group-hover:bg-muted"
                >
                  <div>
                    <div className="font-bold">{s.attendances}×</div>
                    <div className="font-sans text-[10px] text-muted-foreground">
                      Hadir
                    </div>
                  </div>
                  <div>
                    <div className="font-bold">
                      {s.wins}-{s.draws}-{s.losses}
                    </div>
                    <div className="font-sans text-[10px] text-muted-foreground">
                      M-S-K
                    </div>
                  </div>
                  <div>
                    <div className="font-bold text-emerald-600 dark:text-emerald-400">
                      {s.winRate}%
                    </div>
                    <div className="font-sans text-[10px] text-muted-foreground">
                      Win%
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-center gap-0.5 font-bold text-orange-600 dark:text-orange-400">
                      <Flame className="h-3 w-3" />
                      {s.longestWinStreak}
                    </div>
                    <div className="font-sans text-[10px] text-muted-foreground">
                      Streak
                    </div>
                  </div>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="flex justify-center pt-2">
        <Button asChild variant="outline" className="font-bold">
          <Link href="/stats?tab=h2h">
            <Swords className="mr-1.5 h-4 w-4" />
            Bandingkan 2 Pemain di Head-to-Head
          </Link>
        </Button>
      </div>
    </div>
  );
}
