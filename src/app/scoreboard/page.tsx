"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeftRight,
  Maximize2,
  Minimize2,
  MonitorPlay,
  Plus,
  Radio,
  RotateCcw,
  Save,
  ShieldCheck,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/AuthProvider";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { isSetFinished, type ScoringFormat } from "@/lib/scoring";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

interface PlayerRef {
  id: string;
  name: string;
  avatarSeed?: string | null;
  avatarStyle?: string | null;
}

interface ScoreboardMatch {
  id: string;
  court?: string | null;
  matchOrder: number;
  scoringFormat: ScoringFormat;
  status: string;
  teamAPlayer1: PlayerRef;
  teamAPlayer2: PlayerRef;
  teamBPlayer1: PlayerRef;
  teamBPlayer2: PlayerRef;
  set1A?: number | null;
  set1B?: number | null;
  set2A?: number | null;
  set2B?: number | null;
  set3A?: number | null;
  set3B?: number | null;
  season: {
    id: string;
    name: string;
    pointsPerSet: number;
    maxPointsPerSet: number;
    useDeuce: boolean;
    winPoints: number;
    drawPoints: number;
    lossPoints: number;
  };
  matchday: {
    id: string;
    title: string;
  };
}

interface HistorySnapshot {
  currentSet: number;
  scores: Array<[number, number]>;
  serving: "A" | "B";
  swapped: boolean;
}

function shortName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  return parts[0] || fullName;
}

function ScoreboardContent() {
  const searchParams = useSearchParams();
  const queryMatchId = searchParams.get("matchId");
  const { isAdmin, openLoginModal } = useAuth();

  const [pendingMatches, setPendingMatches] = useState<ScoreboardMatch[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<ScoreboardMatch | null>(
    null
  );
  const [mode, setMode] = useState<"MATCHDAY" | "QUICK">("MATCHDAY");

  // Quick Match fallback names & format
  const [quickFormat, setQuickFormat] = useState<ScoringFormat>("TWO_SET_21");
  const [quickTeamA, setQuickTeamA] = useState("Tim A");
  const [quickTeamB, setQuickTeamB] = useState("Tim B");

  // Live scoring state
  const [currentSet, setCurrentSet] = useState<number>(1);
  const [scores, setScores] = useState<Array<[number, number]>>([
    [0, 0],
    [0, 0],
    [0, 0],
  ]);
  const [serving, setServing] = useState<"A" | "B">("A");
  const [swapped, setSwapped] = useState<boolean>(false);
  const [history, setHistory] = useState<HistorySnapshot[]>([]);
  const [isDirty, setIsDirty] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [pendingSwitchMatch, setPendingSwitchMatch] =
    useState<ScoreboardMatch | null>(null);

  const selectMatchForBoard = useCallback((m: ScoreboardMatch) => {
    setMode("MATCHDAY");
    setSelectedMatch(m);
    const s1: [number, number] = [m.set1A ?? 0, m.set1B ?? 0];
    const s2: [number, number] = [m.set2A ?? 0, m.set2B ?? 0];
    const s3: [number, number] = [m.set3A ?? 0, m.set3B ?? 0];
    setScores([s1, s2, s3]);
    setCurrentSet(1);
    setServing("A");
    setSwapped(false);
    setHistory([]);
    setIsDirty(false);
  }, []);

  const loadMatches = useCallback(async () => {
    const res = await fetch("/api/matches", { cache: "no-store" });
    if (!res.ok) return;
    const all: ScoreboardMatch[] = await res.json();
    const active = all.filter((m) => m.status !== "COMPLETED");
    setPendingMatches(active);

    if (queryMatchId) {
      const exact = all.find((m) => m.id === queryMatchId);
      if (exact) {
        selectMatchForBoard(exact);
        return;
      }
    }

    if (active.length > 0) {
      selectMatchForBoard(active[0]);
    } else {
      setMode("QUICK");
    }
  }, [queryMatchId, selectMatchForBoard]);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  // Warn before accidental browser tab close when matchday scores are unsaved
  useEffect(() => {
    if (!isDirty || mode !== "MATCHDAY") return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty, mode]);

  const activeFormat: ScoringFormat =
    mode === "MATCHDAY" && selectedMatch
      ? selectedMatch.scoringFormat
      : quickFormat;

  const targetPoints =
    activeFormat === "ONE_SET_30"
      ? 30
      : mode === "MATCHDAY" && selectedMatch
      ? selectedMatch.season.pointsPerSet
      : 21;

  const useDeuce =
    activeFormat === "ONE_SET_30"
      ? false
      : mode === "MATCHDAY" && selectedMatch
      ? selectedMatch.season.useDeuce
      : true;

  const maxPoints =
    activeFormat === "ONE_SET_30"
      ? 30
      : mode === "MATCHDAY" && selectedMatch
      ? selectedMatch.season.maxPointsPerSet
      : 30;

  const [curA, curB] = scores[currentSet - 1];
  const currentSetDone = isSetFinished(
    curA,
    curB,
    targetPoints,
    useDeuce,
    maxPoints
  );

  const completedSetCount =
    activeFormat === "ONE_SET_30" ? 1 : activeFormat === "TWO_SET_21" ? 2 : 3;
  let setsWonA = 0;
  let setsWonB = 0;
  for (let i = 0; i < completedSetCount; i++) {
    const [a, b] = scores[i];
    if (isSetFinished(a, b, targetPoints, useDeuce, maxPoints)) {
      if (a > b) setsWonA += 1;
      else if (b > a) setsWonB += 1;
    }
  }

  const isMatchOver =
    (activeFormat === "ONE_SET_30" && setsWonA + setsWonB >= 1) ||
    (activeFormat === "TWO_SET_21" && setsWonA + setsWonB >= 2) ||
    (activeFormat === "BO3_21" && (setsWonA >= 2 || setsWonB >= 2));

  const isDeuce =
    !currentSetDone &&
    useDeuce &&
    curA >= targetPoints - 1 &&
    curB >= targetPoints - 1 &&
    curA === curB;

  const isSetPointA =
    !currentSetDone &&
    isSetFinished(curA + 1, curB, targetPoints, useDeuce, maxPoints);
  const isSetPointB =
    !currentSetDone &&
    isSetFinished(curA, curB + 1, targetPoints, useDeuce, maxPoints);

  const addPoint = (team: "A" | "B") => {
    if (currentSetDone || isMatchOver) return;
    setHistory((prev) => [
      ...prev.slice(-60),
      {
        currentSet,
        scores: scores.map((s) => [...s] as [number, number]),
        serving,
        swapped,
      },
    ]);
    setScores((prev) => {
      const next = prev.map((s) => [...s] as [number, number]);
      if (team === "A") next[currentSet - 1][0] += 1;
      else next[currentSet - 1][1] += 1;
      return next;
    });
    setServing(team);
    setIsDirty(true);
  };

  const handleUndo = () => {
    const last = history[history.length - 1];
    if (!last) return;
    setCurrentSet(last.currentSet);
    setScores(last.scores);
    setServing(last.serving);
    setSwapped(last.swapped);
    setHistory((prev) => prev.slice(0, -1));
  };

  const startNextSet = () => {
    if (isMatchOver) return;
    const maxSets =
      activeFormat === "ONE_SET_30"
        ? 1
        : activeFormat === "TWO_SET_21"
        ? 2
        : 3;
    if (currentSet < maxSets) {
      setHistory((prev) => [
        ...prev,
        {
          currentSet,
          scores: scores.map((s) => [...s] as [number, number]),
          serving,
          swapped,
        },
      ]);
      setCurrentSet((c) => c + 1);
      setSwapped((s) => !s);
    }
  };

  const executeResetBoard = () => {
    setConfirmResetOpen(false);
    setCurrentSet(1);
    setScores([
      [0, 0],
      [0, 0],
      [0, 0],
    ]);
    setServing("A");
    setSwapped(false);
    setHistory([]);
    setIsDirty(false);
    toast.info("Papan skor di-reset ke 0 - 0");
  };

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const handleSaveToMatchday = async () => {
    if (!selectedMatch) return;
    if (!isAdmin) {
      openLoginModal();
      return;
    }

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        status: isMatchOver ? "COMPLETED" : "LIVE",
        set1A: scores[0][0],
        set1B: scores[0][1],
        set2A:
          activeFormat !== "ONE_SET_30" && (currentSet >= 2 || isMatchOver)
            ? scores[1][0]
            : null,
        set2B:
          activeFormat !== "ONE_SET_30" && (currentSet >= 2 || isMatchOver)
            ? scores[1][1]
            : null,
        set3A:
          activeFormat === "BO3_21" &&
          (currentSet >= 3 || scores[2][0] > 0 || scores[2][1] > 0)
            ? scores[2][0]
            : null,
        set3B:
          activeFormat === "BO3_21" &&
          (currentSet >= 3 || scores[2][0] > 0 || scores[2][1] > 0)
            ? scores[2][1]
            : null,
      };

      const res = await fetch(`/api/matches/${selectedMatch.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Gagal menyimpan skor");
        return;
      }
      setIsDirty(false);
      setSelectedMatch(json);
      if (isMatchOver) {
        setPendingMatches((prev) =>
          prev.filter((m) => m.id !== selectedMatch.id)
        );
        toast.success("Hasil akhir tersimpan & klasemen otomatis diperbarui!");
      } else {
        toast.success("Progress skor sementara berhasil disimpan");
      }
    } finally {
      setSaving(false);
    }
  };

  const teamALabel =
    mode === "MATCHDAY" && selectedMatch
      ? `${shortName(selectedMatch.teamAPlayer1.name)} & ${shortName(
          selectedMatch.teamAPlayer2.name
        )}`
      : quickTeamA;
  const teamBLabel =
    mode === "MATCHDAY" && selectedMatch
      ? `${shortName(selectedMatch.teamBPlayer1.name)} & ${shortName(
          selectedMatch.teamBPlayer2.name
        )}`
      : quickTeamB;

  const leftSide = swapped ? "B" : "A";
  const rightSide = swapped ? "A" : "B";

  const renderCourtPanel = (side: "A" | "B") => {
    const isTeamA = side === "A";
    const score = isTeamA ? curA : curB;
    const setsWon = isTeamA ? setsWonA : setsWonB;
    const isServing = serving === side;
    const isSetPt = isTeamA ? isSetPointA : isSetPointB;
    const label = isTeamA ? teamALabel : teamBLabel;
    const playersList =
      mode === "MATCHDAY" && selectedMatch
        ? isTeamA
          ? [selectedMatch.teamAPlayer1, selectedMatch.teamAPlayer2]
          : [selectedMatch.teamBPlayer1, selectedMatch.teamBPlayer2]
        : [];

    const topBorderClass = isTeamA
      ? "border-t-4 border-t-emerald-600"
      : "border-t-4 border-t-sky-600";
    const accentColor = isTeamA
      ? "text-emerald-700 dark:text-emerald-400"
      : "text-sky-700 dark:text-sky-400";
    const tapZoneClass = isTeamA
      ? "border-emerald-500/30 bg-emerald-500/8 hover:bg-emerald-500/14 active:bg-emerald-500/20"
      : "border-sky-500/30 bg-sky-500/8 hover:bg-sky-500/14 active:bg-sky-500/20";

    return (
      <Card
        className={cn(
          "flex flex-col justify-between py-4 shadow-2xs sm:py-5",
          topBorderClass
        )}
      >
        <CardContent className="flex h-full flex-col justify-between gap-4 px-4 sm:px-6">
          {/* Top Team Identity */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge
                  variant="secondary"
                  className={cn("font-mono text-[11px] font-extrabold", accentColor)}
                >
                  {isTeamA ? "TIM A" : "TIM B"}
                </Badge>
                {isServing && !isMatchOver && (
                  <Badge className="bg-amber-500 text-[10px] font-black uppercase text-white hover:bg-amber-500">
                    ● Servis
                  </Badge>
                )}
                {isSetPt && (
                  <Badge
                    variant="destructive"
                    className="animate-pulse text-[10px] font-black uppercase"
                  >
                    {activeFormat === "TWO_SET_21" && currentSet === 2
                      ? "Match Point"
                      : "Set Point"}
                  </Badge>
                )}
              </div>

              <h2 className="mt-1.5 truncate font-display text-lg font-black sm:text-2xl">
                {label}
              </h2>

              {playersList.length > 0 && (
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {playersList.map((p) => (
                    <span
                      key={p.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 py-0.5 pl-1 pr-2.5 text-[11px] font-semibold text-foreground"
                    >
                      <PlayerAvatar
                        name={p.name}
                        seed={p.avatarSeed}
                        avatarStyle={p.avatarStyle}
                        size="xs"
                      />
                      <span>{p.name}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="shrink-0 text-right">
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Set
              </div>
              <div
                className={cn(
                  "font-mono text-2xl font-black tabular-score sm:text-3xl",
                  accentColor
                )}
              >
                {setsWon}
              </div>
            </div>
          </div>

          {/* Single Ergonomic Tap-to-Score Zone (fits mobile viewport comfortably) */}
          <button
            type="button"
            onClick={() => addPoint(side)}
            disabled={currentSetDone || isMatchOver}
            className={cn(
              "flex flex-col items-center justify-center rounded-xl border-2 py-7 transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 sm:py-11",
              tapZoneClass
            )}
          >
            <span className="font-mono text-7xl font-black leading-none tracking-tighter text-foreground tabular-score sm:text-9xl">
              {String(score).padStart(2, "0")}
            </span>
            <span
              className={cn(
                "mt-3 inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-wider",
                currentSetDone || isMatchOver
                  ? "text-muted-foreground"
                  : accentColor
              )}
            >
              {currentSetDone || isMatchOver ? (
                "Set Selesai"
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5 stroke-[3]" />
                  Ketuk +1 Poin {isTeamA ? "Tim A" : "Tim B"}
                </>
              )}
            </span>
          </button>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-5">
      {/* Top Control Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-4 shadow-2xs sm:p-5 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <MonitorPlay className="h-3.5 w-3.5 text-primary" />
            <span>Papan Skor Pinggir Lapangan</span>
            {mode === "MATCHDAY" && isDirty && (
              <Badge
                variant="outline"
                className="border-amber-500/40 bg-amber-500/10 text-[10px] font-bold text-amber-700 dark:text-amber-300"
              >
                Belum Disimpan
              </Badge>
            )}
          </div>
          <h1 className="mt-1 font-display text-2xl font-black tracking-tight sm:text-3xl">
            Live Scoreboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-border bg-muted/50 p-1">
            <button
              type="button"
              onClick={() => setMode("MATCHDAY")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-bold transition",
                mode === "MATCHDAY"
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Laga Matchday ({pendingMatches.length})
            </button>
            <button
              type="button"
              onClick={() => setMode("QUICK")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-bold transition",
                mode === "QUICK"
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Quick Match
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={toggleFullscreen}
            className="font-bold"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="mr-1.5 h-3.5 w-3.5" /> Keluar Fullscreen
              </>
            ) : (
              <>
                <Maximize2 className="mr-1.5 h-3.5 w-3.5" /> Layar Penuh
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Mode Selector Bar */}
      {mode === "MATCHDAY" ? (
        <Card className="py-3.5 shadow-2xs">
          <CardContent className="flex flex-col justify-between gap-3 px-4 sm:flex-row sm:items-center">
            {pendingMatches.length > 0 || selectedMatch ? (
              <>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Badge variant="destructive" className="gap-1 text-[10px]">
                    <Radio className="h-2.5 w-2.5 animate-pulse" />
                    Pilih Laga
                  </Badge>
                  <Select
                    value={selectedMatch?.id || ""}
                    onValueChange={(val) => {
                      const found = pendingMatches.find((m) => m.id === val);
                      if (!found) return;
                      if (isDirty) {
                        setPendingSwitchMatch(found);
                      } else {
                        selectMatchForBoard(found);
                      }
                    }}
                  >
                    <SelectTrigger className="h-9 max-w-full text-xs font-bold sm:w-[400px]">
                      <SelectValue placeholder="Pilih pertandingan" />
                    </SelectTrigger>
                    <SelectContent>
                      {selectedMatch &&
                        !pendingMatches.some(
                          (m) => m.id === selectedMatch.id
                        ) && (
                          <SelectItem
                            value={selectedMatch.id}
                            className="text-xs"
                          >
                            #{selectedMatch.matchOrder} •{" "}
                            {shortName(selectedMatch.teamAPlayer1.name)} &amp;{" "}
                            {shortName(selectedMatch.teamAPlayer2.name)} vs{" "}
                            {shortName(selectedMatch.teamBPlayer1.name)} &amp;{" "}
                            {shortName(selectedMatch.teamBPlayer2.name)} (Selesai)
                          </SelectItem>
                        )}
                      {pendingMatches.map((m) => (
                        <SelectItem key={m.id} value={m.id} className="text-xs">
                          [{m.court || "Lapangan"}]{" "}
                          {shortName(m.teamAPlayer1.name)} &amp;{" "}
                          {shortName(m.teamAPlayer2.name)} vs{" "}
                          {shortName(m.teamBPlayer1.name)} &amp;{" "}
                          {shortName(m.teamBPlayer2.name)} ({m.matchday.title})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedMatch && (
                  <div className="text-xs font-medium text-muted-foreground">
                    Target:{" "}
                    <strong className="text-foreground">
                      {targetPoints} poin
                    </strong>{" "}
                    {useDeuce ? `(Deuce maks ${maxPoints})` : "(Tanpa Deuce)"} •{" "}
                    {activeFormat === "TWO_SET_21"
                      ? "2 Set"
                      : activeFormat === "ONE_SET_30"
                      ? "1 Set"
                      : "Best of 3"}
                  </div>
                )}
              </>
            ) : (
              <div className="flex w-full flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  Semua laga Matchday sudah selesai. Jadwalkan laga baru di
                  Matchday atau gunakan Quick Match.
                </span>
                <Link
                  href="/matchdays"
                  className="font-bold text-primary hover:underline"
                >
                  Ke Halaman Matchday →
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="py-3.5 shadow-2xs">
          <CardContent className="grid gap-3 px-4 sm:grid-cols-3">
            <Input
              value={quickTeamA}
              onChange={(e) => setQuickTeamA(e.target.value)}
              className="h-9 text-xs font-bold"
              placeholder="Nama Tim A"
            />
            <Input
              value={quickTeamB}
              onChange={(e) => setQuickTeamB(e.target.value)}
              className="h-9 text-xs font-bold"
              placeholder="Nama Tim B"
            />
            <Select
              value={quickFormat}
              onValueChange={(val) => {
                setQuickFormat(val as ScoringFormat);
                setCurrentSet(1);
                setScores([
                  [0, 0],
                  [0, 0],
                  [0, 0],
                ]);
              }}
            >
              <SelectTrigger className="h-9 text-xs font-bold">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TWO_SET_21">2 Set × 21 Poin</SelectItem>
                <SelectItem value="ONE_SET_30">1 Set × 30 Poin</SelectItem>
                <SelectItem value="BO3_21">Best of 3 × 21 Poin (BWF)</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      )}

      {/* Set Ribbon & Separated Safe Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          {Array.from({ length: completedSetCount }).map((_, idx) => {
            const setNo = idx + 1;
            const [a, b] = scores[idx];
            const isCur = currentSet === setNo;
            return (
              <Button
                key={setNo}
                type="button"
                variant={isCur ? "default" : "secondary"}
                size="sm"
                onClick={() => setCurrentSet(setNo)}
                className="h-8 font-mono text-xs font-extrabold"
              >
                SET {setNo}: {a}–{b}
              </Button>
            );
          })}
          {isDeuce && (
            <Badge className="animate-pulse bg-amber-500 text-xs font-black uppercase text-white hover:bg-amber-500">
              Deuce! (Selisih 2, Maks {maxPoints})
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleUndo}
            disabled={history.length === 0}
            className="h-8 text-xs font-bold"
          >
            <Undo2 className="mr-1.5 h-3.5 w-3.5" />
            Undo
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSwapped((s) => !s)}
            className="h-8 text-xs font-bold"
          >
            <ArrowLeftRight className="mr-1.5 h-3.5 w-3.5" />
            Tukar Sisi
          </Button>

          {mode === "MATCHDAY" && selectedMatch && !isMatchOver && isAdmin && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleSaveToMatchday}
              disabled={saving}
              className="h-8 text-xs font-bold"
            >
              <Save className="mr-1.5 h-3.5 w-3.5" />
              Simpan Sementara
            </Button>
          )}

          {/* Separated destructive Reset trigger with AlertDialog confirmation */}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setConfirmResetOpen(true)}
            className="ml-2 h-8 text-xs font-bold text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <RotateCcw className="mr-1 h-3.5 w-3.5" />
            Reset
          </Button>
        </div>
      </div>

      {/* Main 2-Side Arena Scoreboard */}
      <div className="grid gap-4 md:grid-cols-2">
        {renderCourtPanel(leftSide)}
        {renderCourtPanel(rightSide)}
      </div>

      {/* Set Transition Banner */}
      {currentSetDone && !isMatchOver && (
        <Card className="border-amber-500/40 bg-amber-500/10 py-4">
          <CardContent className="flex flex-col items-center justify-between gap-4 px-5 sm:flex-row">
            <div>
              <div className="font-display text-base font-black text-amber-800 dark:text-amber-300">
                Set {currentSet} Selesai ({curA} – {curB})
              </div>
              <p className="text-xs text-foreground/80">
                Lanjut ke Set {currentSet + 1} (posisi sisi lapangan otomatis
                ditukar).
              </p>
            </div>
            <Button onClick={startNextSet} className="font-bold">
              Mulai Set {currentSet + 1} &amp; Tukar Sisi →
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Match Over Banner */}
      {isMatchOver && (
        <Card className="border-2 border-primary/40 py-6 text-center shadow-md">
          <CardContent className="space-y-3 px-5">
            <div className="text-xs font-extrabold uppercase tracking-widest text-primary">
              Pertandingan Selesai
            </div>
            <div className="font-display text-2xl font-black sm:text-3xl">
              {setsWonA > setsWonB
                ? `${teamALabel} MENANG (${setsWonA}–${setsWonB})`
                : setsWonB > setsWonA
                ? `${teamBLabel} MENANG (${setsWonB}–${setsWonA})`
                : `HASIL IMBANG (${setsWonA}–${setsWonB})`}
            </div>
            <div className="font-mono text-sm font-bold text-muted-foreground">
              Set 1: {scores[0][0]}–{scores[0][1]}
              {activeFormat !== "ONE_SET_30" &&
                `  •  Set 2: ${scores[1][0]}–${scores[1][1]}`}
              {activeFormat === "BO3_21" &&
                (scores[2][0] > 0 || scores[2][1] > 0) &&
                `  •  Set 3: ${scores[2][0]}–${scores[2][1]}`}
            </div>

            {mode === "MATCHDAY" && selectedMatch && (
              <div className="pt-2">
                <Button
                  size="lg"
                  onClick={handleSaveToMatchday}
                  disabled={saving}
                  className="font-extrabold"
                >
                  {isAdmin ? (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      {saving
                        ? "Menyimpan..."
                        : "Simpan Hasil ke Matchday & Klasemen"}
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="mr-2 h-4 w-4" />
                      Login Admin untuk Simpan Hasil
                    </>
                  )}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* AlertDialog: Confirm Reset */}
      <AlertDialog open={confirmResetOpen} onOpenChange={setConfirmResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset Papan Skor ke 0 – 0?</AlertDialogTitle>
            <AlertDialogDescription>
              Seluruh hitungan skor pada sesi papan skor saat ini akan
              dikembalikan ke 0 – 0.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={executeResetBoard}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Ya, Reset Skor
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* AlertDialog: Unsaved Changes When Switching Match */}
      <AlertDialog
        open={Boolean(pendingSwitchMatch)}
        onOpenChange={(open) => {
          if (!open) setPendingSwitchMatch(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Ganti Laga Tanpa Menyimpan?</AlertDialogTitle>
            <AlertDialogDescription>
              Skor pertandingan saat ini belum disimpan ke Matchday. Jika
              berganti laga sekarang, perubahan skor di layar akan hilang.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Tetap di Laga Ini</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (pendingSwitchMatch) {
                  selectMatchForBoard(pendingSwitchMatch);
                }
                setPendingSwitchMatch(null);
              }}
            >
              Ganti Laga
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function ScoreboardPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <ScoreboardContent />
    </Suspense>
  );
}
