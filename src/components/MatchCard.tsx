"use client";

import React from "react";
import Link from "next/link";
import { MonitorPlay, Radio } from "lucide-react";
import { PlayerAvatar } from "./PlayerAvatar";

export interface MatchPlayerRef {
  id: string;
  name: string;
  nickname: string;
  department: string;
  avatarColor: string;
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

  return (
    <div className="surface-card group rounded-2xl p-4 transition hover:border-emerald-500/40">
      {/* Top Meta Row */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-slate-200/70 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            #{match.matchOrder}
          </span>
          {match.court && (
            <span className="font-semibold text-slate-500 dark:text-slate-400">
              {match.court}
            </span>
          )}
          {!match.isOfficial && (
            <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-[10px] font-bold text-violet-500">
              Exhibition
            </span>
          )}
          {showMatchday && match.matchday && (
            <Link
              href={`/matchdays?id=${match.matchday.id}`}
              className="text-emerald-600 hover:underline dark:text-emerald-400"
            >
              {match.matchday.title}
            </Link>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isLive && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold text-rose-500">
              <Radio className="h-3 w-3 animate-pulse" />
              LIVE
            </span>
          )}
          {match.status === "SCHEDULED" && (
            <span className="rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold text-sky-500">
              Terjadwal
            </span>
          )}
          {isCompleted && isDraw && (
            <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-500">
              Imbang 1-1 (+1 pt)
            </span>
          )}
          {isCompleted && !isDraw && (
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-500">
              Selesai ({match.setsWonA}-{match.setsWonB})
            </span>
          )}
        </div>
      </div>

      {/* Match Teams & Scores */}
      <div className="space-y-2">
        {/* Team A */}
        <div
          className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition ${
            aWon
              ? "border border-emerald-500/30 bg-emerald-500/10"
              : isDraw
              ? "border border-amber-500/20 bg-amber-500/5"
              : "bg-slate-100/70 dark:bg-slate-900/50"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex -space-x-2">
              <PlayerAvatar
                name={match.teamAPlayer1.name}
                color={match.teamAPlayer1.avatarColor}
                size="sm"
              />
              <PlayerAvatar
                name={match.teamAPlayer2.name}
                color={match.teamAPlayer2.avatarColor}
                size="sm"
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1 text-sm font-bold">
                <Link
                  href={`/players/${match.teamAPlayer1.id}`}
                  className="hover:text-emerald-500 hover:underline"
                >
                  {match.teamAPlayer1.nickname}
                </Link>
                <span className="text-slate-400">&amp;</span>
                <Link
                  href={`/players/${match.teamAPlayer2.id}`}
                  className="hover:text-emerald-500 hover:underline"
                >
                  {match.teamAPlayer2.nickname}
                </Link>
                {aWon && (
                  <span className="ml-1 rounded bg-emerald-500 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-slate-950">
                    MENANG
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {match.teamAPlayer1.department} • {match.teamAPlayer2.department}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 font-mono tabular-score">
            {sets.length > 0 ? (
              sets.map(([a, b], idx) => (
                <span
                  key={idx}
                  className={`flex h-8 w-9 items-center justify-center rounded-lg text-sm font-extrabold ${
                    a > b
                      ? "bg-emerald-500/20 text-emerald-500"
                      : "bg-slate-200/70 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                >
                  {a}
                </span>
              ))
            ) : (
              <span className="text-xs text-slate-400">—</span>
            )}
          </div>
        </div>

        {/* Team B */}
        <div
          className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition ${
            bWon
              ? "border border-emerald-500/30 bg-emerald-500/10"
              : isDraw
              ? "border border-amber-500/20 bg-amber-500/5"
              : "bg-slate-100/70 dark:bg-slate-900/50"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex -space-x-2">
              <PlayerAvatar
                name={match.teamBPlayer1.name}
                color={match.teamBPlayer1.avatarColor}
                size="sm"
              />
              <PlayerAvatar
                name={match.teamBPlayer2.name}
                color={match.teamBPlayer2.avatarColor}
                size="sm"
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1 text-sm font-bold">
                <Link
                  href={`/players/${match.teamBPlayer1.id}`}
                  className="hover:text-emerald-500 hover:underline"
                >
                  {match.teamBPlayer1.nickname}
                </Link>
                <span className="text-slate-400">&amp;</span>
                <Link
                  href={`/players/${match.teamBPlayer2.id}`}
                  className="hover:text-emerald-500 hover:underline"
                >
                  {match.teamBPlayer2.nickname}
                </Link>
                {bWon && (
                  <span className="ml-1 rounded bg-emerald-500 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-slate-950">
                    MENANG
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {match.teamBPlayer1.department} • {match.teamBPlayer2.department}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 font-mono tabular-score">
            {sets.length > 0 ? (
              sets.map(([a, b], idx) => (
                <span
                  key={idx}
                  className={`flex h-8 w-9 items-center justify-center rounded-lg text-sm font-extrabold ${
                    b > a
                      ? "bg-emerald-500/20 text-emerald-500"
                      : "bg-slate-200/70 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                >
                  {b}
                </span>
              ))
            ) : (
              <span className="text-xs text-slate-400">—</span>
            )}
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      {(!isCompleted || actions) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/60 pt-3 dark:border-slate-800/80">
          {!isCompleted ? (
            <Link
              href={`/scoreboard?matchId=${match.id}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-600 transition hover:bg-emerald-500 hover:text-slate-950 dark:text-emerald-400"
            >
              <MonitorPlay className="h-3.5 w-3.5" />
              Buka di Live Scoreboard
            </Link>
          ) : (
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              Total Skor: {match.totalPointsA} – {match.totalPointsB}
            </span>
          )}
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
    </div>
  );
}
