"use client";

import React from "react";
import Link from "next/link";
import { MonitorPlay, Radio } from "lucide-react";
import { PlayerAvatar } from "./PlayerAvatar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface MatchPlayerRef {
  id: string;
  name: string;
  avatarSeed?: string | null;
  avatarStyle?: string | null;
}

export interface MatchItem {
  id: string;
  matchdayId: string;
  court?: string | null;
  matchOrder: number;
  scoringFormat: string;
  isOfficial: boolean;
  status: string;
  teamAPlayer1: MatchPlayerRef;
  teamAPlayer2: MatchPlayerRef;
  teamBPlayer1: MatchPlayerRef;
  teamBPlayer2: MatchPlayerRef;
  set1A?: number | null;
  set1B?: number | null;
  set2A?: number | null;
  set2B?: number | null;
  set3A?: number | null;
  set3B?: number | null;
  setsWonA: number;
  setsWonB: number;
  totalPointsA: number;
  totalPointsB: number;
  winner?: string | null;
  matchday?: {
    id: string;
    title: string;
    date: string;
  };
}

interface MatchCardProps {
  match: MatchItem;
  showMatchday?: boolean;
  actions?: React.ReactNode;
}

export function MatchCard({
  match,
  showMatchday = false,
  actions,
}: MatchCardProps) {
  const isCompleted = match.status === "COMPLETED";
  const isLive = match.status === "LIVE";
  const aWon = isCompleted && match.winner === "A";
  const bWon = isCompleted && match.winner === "B";
  const isDraw = isCompleted && match.winner === "DRAW";

  const sets: Array<[number, number]> = [];
  if (match.set1A != null && match.set1B != null)
    sets.push([match.set1A, match.set1B]);
  if (match.set2A != null && match.set2B != null)
    sets.push([match.set2A, match.set2B]);
  if (match.set3A != null && match.set3B != null)
    sets.push([match.set3A, match.set3B]);

  const renderTeamRow = (
    p1: MatchPlayerRef,
    p2: MatchPlayerRef,
    won: boolean,
    teamIndex: 0 | 1
  ) => (
    <div
      className={cn(
        "flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 transition-colors",
        won
          ? "border-emerald-500/40 bg-emerald-500/8"
          : isDraw
          ? "border-amber-500/30 bg-amber-500/5"
          : "border-border/60 bg-muted/35"
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex -space-x-2">
          <PlayerAvatar
            name={p1.name}
            seed={p1.avatarSeed}
            avatarStyle={p1.avatarStyle}
            size="sm"
            className="ring-2 ring-card"
          />
          <PlayerAvatar
            name={p2.name}
            seed={p2.avatarSeed}
            avatarStyle={p2.avatarStyle}
            size="sm"
            className="ring-2 ring-card"
          />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1 text-xs font-bold sm:text-sm">
            <Link
              href={`/players/${p1.id}`}
              className="truncate hover:text-primary hover:underline"
            >
              {p1.name}
            </Link>
            <span className="text-muted-foreground">&amp;</span>
            <Link
              href={`/players/${p2.id}`}
              className="truncate hover:text-primary hover:underline"
            >
              {p2.name}
            </Link>
            {won && (
              <Badge
                variant="secondary"
                className="ml-1 bg-emerald-600 px-1.5 py-0 text-[9px] font-extrabold uppercase text-white"
              >
                Menang
              </Badge>
            )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 font-mono tabular-score">
        {sets.length > 0 ? (
          sets.map((pair, idx) => {
            const myScore = pair[teamIndex];
            const oppScore = pair[teamIndex === 0 ? 1 : 0];
            const setWon = myScore > oppScore;
            return (
              <span
                key={idx}
                className={cn(
                  "flex h-7 w-8 items-center justify-center rounded-md border text-xs font-extrabold",
                  setWon
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "border-border bg-background text-muted-foreground"
                )}
              >
                {myScore}
              </span>
            );
          })
        ) : (
          <span className="px-2 text-xs text-muted-foreground">—</span>
        )}
      </div>
    </div>
  );

  return (
    <Card className="gap-3 p-4 shadow-2xs transition-colors hover:border-primary/40">
      {/* Top Meta Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded bg-muted px-2 py-0.5 font-mono text-[11px] font-bold text-foreground">
            #{match.matchOrder}
          </span>
          {match.court && (
            <span className="font-semibold text-muted-foreground">
              {match.court}
            </span>
          )}
          {!match.isOfficial && (
            <Badge variant="outline" className="text-[10px]">
              Eksibisi
            </Badge>
          )}
          {showMatchday && match.matchday && (
            <Link
              href={`/matchdays?id=${match.matchday.id}`}
              className="font-medium text-primary hover:underline"
            >
              {match.matchday.title}
            </Link>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {isLive && (
            <Badge variant="destructive" className="gap-1 text-[10px] font-bold">
              <Radio className="h-2.5 w-2.5 animate-pulse" />
              LIVE
            </Badge>
          )}
          {match.status === "SCHEDULED" && (
            <Badge variant="secondary" className="text-[10px] font-semibold">
              Terjadwal
            </Badge>
          )}
          {isCompleted && isDraw && (
            <Badge
              variant="outline"
              className="border-amber-500/40 bg-amber-500/10 text-[10px] font-bold text-amber-700 dark:text-amber-300"
            >
              Imbang 1-1
            </Badge>
          )}
          {isCompleted && !isDraw && (
            <Badge
              variant="outline"
              className="border-emerald-500/40 bg-emerald-500/10 text-[10px] font-bold text-emerald-700 dark:text-emerald-300"
            >
              Selesai ({match.setsWonA}-{match.setsWonB})
            </Badge>
          )}
        </div>
      </div>

      {/* Teams */}
      <div className="space-y-2">
        {renderTeamRow(match.teamAPlayer1, match.teamAPlayer2, aWon, 0)}
        {renderTeamRow(match.teamBPlayer1, match.teamBPlayer2, bWon, 1)}
      </div>

      {/* Footer Actions */}
      {(!isCompleted || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5">
          {!isCompleted ? (
            <Button asChild variant="secondary" size="sm" className="h-8 text-xs font-bold">
              <Link href={`/scoreboard?matchId=${match.id}`}>
                <MonitorPlay className="mr-1.5 h-3.5 w-3.5" />
                Buka di Scoreboard
              </Link>
            </Button>
          ) : (
            <span className="font-mono text-[11px] text-muted-foreground tabular-score">
              Total Skor: {match.totalPointsA} – {match.totalPointsB}
            </span>
          )}
          {actions && <div className="flex items-center gap-1.5">{actions}</div>}
        </div>
      )}
    </Card>
  );
}
