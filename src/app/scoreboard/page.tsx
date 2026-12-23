"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeftRight,
  CheckCircle2,
  Maximize2,
  Minimize2,
  MonitorPlay,
  Radio,
  RotateCcw,
  Save,
  ShieldCheck,
  Undo2,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { isSetFinished, type ScoringFormat } from "@/lib/scoring";

interface PlayerRef {
  id: string;
  name: string;
  nickname: string;
  department: string;
  avatarColor: string;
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

function ScoreboardContent() {
  const searchParams = useSearchParams();
  const queryMatchId = searchParams.get("matchId");
  const { isAdmin, openLoginModal } = useAuth();

  const [pendingMatches, setPendingMatches] = useState<ScoreboardMatch[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<ScoreboardMatch | null>(null);
  const [mode, setMode] = useState<"MATCHDAY" | "QUICK">("MATCHDAY");

  // Quick Match fallback names & format
  const [quickFormat, setQuickFormat] = useState<ScoringFormat>("TWO_SET_21");
  const [quickTeamA, setQuickTeamA] = useState("Tim Hijau (A)");
  const [quickTeamB, setQuickTeamB] = useState("Tim Biru (B)");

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
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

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
  }, [queryMatchId]);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  const selectMatchForBoard = (m: ScoreboardMatch) => {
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
    setSavedMsg("");
    setErrorMsg("");
  };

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

  // Compute sets won across completed sets
  const completedSetCount = activeFormat === "ONE_SET_30" ? 1 : activeFormat === "TWO_SET_21" ? 2 : 3;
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
    setSavedMsg("");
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
    const maxSets = activeFormat === "ONE_SET_30" ? 1 : activeFormat === "TWO_SET_21" ? 2 : 3;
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

  const resetBoard = () => {
    if (!confirm("Reset papan skor ke 0 - 0?")) return;
    setCurrentSet(1);
    setScores([
      [0, 0],
      [0, 0],
      [0, 0],
    ]);
    setServing("A");
    setSwapped(false);
    setHistory([]);
    setSavedMsg("");
    setErrorMsg("");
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
    setErrorMsg("");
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
          activeFormat === "BO3_21" && (currentSet >= 3 || scores[2][0] > 0 || scores[2][1] > 0)
            ? scores[2][0]
            : null,
        set3B:
          activeFormat === "BO3_21" && (currentSet >= 3 || scores[2][0] > 0 || scores[2][1] > 0)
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
        setErrorMsg(json.error || "Gagal menyimpan skor");
        return;
      }
      setSavedMsg(
        isMatchOver
          ? "Hasil akhir tersimpan ke Matchday & klasemen otomatis diperbarui!"
          : "Progress skor LIVE berhasil disimpan!"
      );
      setSelectedMatch(json);
      if (isMatchOver) {
        setPendingMatches((prev) => prev.filter((m) => m.id !== selectedMatch.id));
      }
    } finally {
      setSaving(false);
    }
  };

  const teamALabel =
    mode === "MATCHDAY" && selectedMatch
      ? `${selectedMatch.teamAPlayer1.nickname} & ${selectedMatch.teamAPlayer2.nickname}`
      : quickTeamA;
  const teamBLabel =
    mode === "MATCHDAY" && selectedMatch
      ? `${selectedMatch.teamBPlayer1.nickname} & ${selectedMatch.teamBPlayer2.nickname}`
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

    const themeClasses = isTeamA
      ? "border-emerald-500/40 bg-gradient-to-b from-emerald-500/15 via-emerald-950/20 to-transparent hover:border-emerald-400"
      : "border-sky-500/40 bg-gradient-to-b from-sky-500/15 via-sky-950/20 to-transparent hover:border-sky-400";

    const accentText = isTeamA ? "text-emerald-400" : "text-sky-400";
    const btnBg = isTeamA
      ? "bg-emerald-500 hover:bg-emerald-400 text-slate-950"
      : "bg-sky-500 hover:bg-sky-400 text-slate-950";

    return (
      <div
        className={`surface-card relative flex flex-col justify-between rounded-3xl border-2 p-5 transition sm:p-7 ${themeClasses}`}
      >
        {/* Top Team Identity */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`rounded-md bg-black/20 px-2 py-0.5 font-mono text-xs font-extrabold uppercase ${accentText}`}
              >
                {isTeamA ? "TIM A" : "TIM B"}
              </span>
              {isServing && !isMatchOver && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black uppercase text-slate-950">
                  ● SERVIS
                </span>
              )}
              {isSetPt && (
                <span className="animate-pulse rounded-full bg-rose-500 px-2.5 py-0.5 text-[11px] font-black uppercase text-white">
                  {activeFormat === "TWO_SET_21" && currentSet === 2
                    ? "MATCH POINT"
                    : "SET POINT"}
                </span>
              )}
            </div>

            <h2 className="mt-2 font-display text-xl font-black sm:text-2xl">
              {label}
            </h2>

            {playersList.length > 0 && (
              <div className="mt-2 flex items-center gap-2">
                {playersList.map((p) => (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-1.5 rounded-full bg-black/15 py-0.5 pl-1 pr-2.5 text-[11px] font-semibold dark:bg-white/10"
                  >
                    <PlayerAvatar
                      name={p.name}
                      color={p.avatarColor}
                      size="xs"
                    />
                    {p.name}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="text-right">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Set Menang
            </div>
            <div className={`font-mono text-3xl font-black tabular-score ${accentText}`}>
              {setsWon}
            </div>
          </div>
        </div>

        {/* Giant Tap Score Area */}
        <button
          type="button"
          onClick={() => addPoint(side)}
          disabled={currentSetDone || isMatchOver}
          className="my-6 flex flex-col items-center justify-center rounded-2xl bg-black/10 py-8 transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-75 dark:bg-black/30 sm:py-12"
        >
          <span className="font-mono text-8xl font-black leading-none tracking-tighter tabular-score sm:text-9xl">
            {String(score).padStart(2, "0")}
          </span>
          <span className="mt-3 text-xs font-bold uppercase tracking-widest text-slate-400">
            {currentSetDone || isMatchOver
              ? "Set Selesai"
              : "Ketuk Layar untuk +1 Poin"}
          </span>
        </button>

        {/* Bottom Big +1 Button */}
        <button
          type="button"
          onClick={() => addPoint(side)}
          disabled={currentSetDone || isMatchOver}
          className={`w-full rounded-2xl py-4 font-display text-lg font-black shadow-lg transition active:scale-[0.99] disabled:opacity-40 ${btnBg}`}
        >
          +1 POIN {isTeamA ? "TIM A" : "TIM B"}
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Control Bar */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-black sm:text-3xl">
            <MonitorPlay className="h-7 w-7 text-emerald-500" />
            Live Scoreboard Digital
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Papan skor di pinggir lapangan — ketuk +1 langsung dari HP/tablet,
            otomatis hitung format 2 set (Menang 2-0 / Imbang 1-1 / Kalah 0-2).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-300 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
            <button
              onClick={() => setMode("MATCHDAY")}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                mode === "MATCHDAY"
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Laga Matchday ({pendingMatches.length})
            </button>
            <button
              onClick={() => setMode("QUICK")}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                mode === "QUICK"
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Quick Match Bebas
            </button>
          </div>

          <button
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold transition hover:border-emerald-500 dark:border-slate-700 dark:bg-slate-900"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-4 w-4" /> Keluar Fullscreen
              </>
            ) : (
              <>
                <Maximize2 className="h-4 w-4" /> Layar Penuh
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mode Selector Bar */}
      {mode === "MATCHDAY" ? (
        <div className="surface-card flex flex-col justify-between gap-3 rounded-2xl p-4 sm:flex-row sm:items-center">
          {pendingMatches.length > 0 || selectedMatch ? (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-2.5 py-1 text-xs font-bold text-rose-500">
                  <Radio className="h-3.5 w-3.5 animate-pulse" />
                  Pilih Laga
                </span>
                <select
                  value={selectedMatch?.id || ""}
                  onChange={(e) => {
                    const found = pendingMatches.find(
                      (m) => m.id === e.target.value
                    );
                    if (found) selectMatchForBoard(found);
                  }}
                  className="max-w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold outline-none dark:border-slate-700 dark:bg-slate-900"
                >
                  {selectedMatch &&
                    !pendingMatches.some((m) => m.id === selectedMatch.id) && (
                      <option value={selectedMatch.id}>
                        #{selectedMatch.matchOrder} • {selectedMatch.teamAPlayer1.nickname} &amp;{" "}
                        {selectedMatch.teamAPlayer2.nickname} vs{" "}
                        {selectedMatch.teamBPlayer1.nickname} &amp;{" "}
                        {selectedMatch.teamBPlayer2.nickname} (Selesai)
                      </option>
                    )}
                  {pendingMatches.map((m) => (
                    <option key={m.id} value={m.id}>
                      [{m.court || "Lapangan"}] {m.teamAPlayer1.nickname} &amp;{" "}
                      {m.teamAPlayer2.nickname} vs {m.teamBPlayer1.nickname} &amp;{" "}
                      {m.teamBPlayer2.nickname} ({m.matchday.title})
                    </option>
                  ))}
                </select>
              </div>

              {selectedMatch && (
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Target: <strong className="text-emerald-500">{targetPoints} pt</strong>{" "}
                  {useDeuce ? `(Deuce max ${maxPoints})` : "(Tanpa Deuce)"} •{" "}
                  {activeFormat === "TWO_SET_21"
                    ? "2 Set Langsung"
                    : activeFormat === "ONE_SET_30"
                    ? "1 Set"
                    : "Best of 3"}
                </div>
              )}
            </>
          ) : (
            <div className="flex w-full flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
              <span>
                Semua laga Matchday sudah selesai. Buat laga baru di Matchday atau
                pakai mode Quick Match.
              </span>
              <Link
                href="/matchdays"
                className="font-bold text-emerald-500 hover:underline"
              >
                Ke Halaman Matchday →
              </Link>
            </div>
          )}
        </div>
      ) : (
        <div className="surface-card grid gap-3 rounded-2xl p-4 sm:grid-cols-3">
          <input
            value={quickTeamA}
            onChange={(e) => setQuickTeamA(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-900"
            placeholder="Nama Tim A"
          />
          <input
            value={quickTeamB}
            onChange={(e) => setQuickTeamB(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-900"
            placeholder="Nama Tim B"
          />
          <select
            value={quickFormat}
            onChange={(e) => {
              setQuickFormat(e.target.value as ScoringFormat);
              setCurrentSet(1);
              setScores([
                [0, 0],
                [0, 0],
                [0, 0],
              ]);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="TWO_SET_21">2 Set × 21 Poin (Rabu Liga)</option>
            <option value="ONE_SET_30">1 Set × 30 Poin</option>
            <option value="BO3_21">Best of 3 × 21 Poin (BWF)</option>
          </select>
        </div>
      )}

      {/* Set Ribbon & Live Alerts */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-center gap-2">
          {Array.from({ length: completedSetCount }).map((_, idx) => {
            const setNo = idx + 1;
            const [a, b] = scores[idx];
            const isCur = currentSet === setNo;
            return (
              <button
                key={setNo}
                onClick={() => setCurrentSet(setNo)}
                className={`rounded-xl px-3 py-1.5 font-mono text-xs font-extrabold transition ${
                  isCur
                    ? "bg-emerald-500 text-slate-950"
                    : "bg-slate-200/70 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                SET {setNo}: {a}–{b}
              </button>
            );
          })}
          {isDeuce && (
            <span className="animate-pulse rounded-full bg-amber-400 px-3 py-1 text-xs font-black uppercase text-slate-950">
              DEUCE! (Selisih 2, Max {maxPoints})
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleUndo}
            disabled={history.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-bold transition hover:border-amber-500 hover:text-amber-500 disabled:opacity-40 dark:border-slate-700"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Undo
          </button>
          <button
            onClick={() => setSwapped((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-bold transition hover:border-emerald-500 hover:text-emerald-500 dark:border-slate-700"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            Tukar Sisi
          </button>
          <button
            onClick={resetBoard}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 px-3 py-1.5 text-xs font-bold text-rose-500 transition hover:bg-rose-500/10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Main 2-Side Arena Scoreboard */}
      <div className="grid gap-5 md:grid-cols-2">
        {renderCourtPanel(leftSide)}
        {renderCourtPanel(rightSide)}
      </div>

      {/* Set Transition OR Final Result Action Banner */}
      {currentSetDone && !isMatchOver && (
        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-amber-500/40 bg-amber-500/15 p-5 sm:flex-row">
          <div>
            <div className="font-display text-lg font-black text-amber-400">
              Set {currentSet} Selesai ({curA} – {curB})!
            </div>
            <p className="text-xs text-slate-300">
              Lanjut ke Set {currentSet + 1} (sisi lapangan akan otomatis ditukar).
            </p>
          </div>
          <button
            onClick={startNextSet}
            className="rounded-xl bg-amber-400 px-6 py-3 text-sm font-black text-slate-950 shadow-lg transition hover:bg-amber-300"
          >
            Mulai Set {currentSet + 1} &amp; Tukar Sisi →
          </button>
        </div>
      )}

      {isMatchOver && (
        <div className="rounded-3xl border-2 border-emerald-500/50 bg-gradient-to-r from-emerald-500/20 via-teal-500/10 to-amber-500/15 p-6 text-center shadow-xl">
          <div className="text-xs font-extrabold uppercase tracking-widest text-emerald-400">
            Pertandingan Selesai
          </div>
          <div className="mt-2 font-display text-2xl font-black sm:text-3xl">
            {setsWonA > setsWonB
              ? `${teamALabel} MENANG (${setsWonA}–${setsWonB})`
              : setsWonB > setsWonA
              ? `${teamBLabel} MENANG (${setsWonB}–${setsWonA})`
              : `HASIL IMBANG (${setsWonA}–${setsWonB}) — Masing-masing +${
                  selectedMatch?.season.drawPoints ?? 1
                } Poin!`}
          </div>
          <div className="mt-2 font-mono text-sm font-bold text-slate-400">
            Set 1: {scores[0][0]}–{scores[0][1]}
            {activeFormat !== "ONE_SET_30" &&
              `  •  Set 2: ${scores[1][0]}–${scores[1][1]}`}
            {activeFormat === "BO3_21" &&
              (scores[2][0] > 0 || scores[2][1] > 0) &&
              `  •  Set 3: ${scores[2][0]}–${scores[2][1]}`}
          </div>

          {mode === "MATCHDAY" && selectedMatch && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={handleSaveToMatchday}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-6 py-3 text-sm font-black text-slate-950 shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-400 disabled:opacity-50"
              >
                {isAdmin ? (
                  <>
                    <Save className="h-4 w-4" />
                    {saving ? "Menyimpan..." : "Simpan Hasil ke Matchday & Klasemen"}
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    Login Admin untuk Simpan Hasil
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Save Progress button mid-match for Admin */}
      {mode === "MATCHDAY" && selectedMatch && !isMatchOver && isAdmin && (
        <div className="flex justify-end">
          <button
            onClick={handleSaveToMatchday}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-500 transition hover:bg-emerald-500 hover:text-slate-950"
          >
            <Save className="h-3.5 w-3.5" />
            Simpan Progress Skor Sementara
          </button>
        </div>
      )}

      {savedMsg && (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-sm font-bold text-emerald-400">
          <CheckCircle2 className="h-5 w-5" />
          {savedMsg}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-center text-sm font-bold text-rose-400">
          {errorMsg}
        </div>
      )}
    </div>
  );
}

export default function ScoreboardPage() {
  return (
    <Suspense
      fallback={
        <div className="h-96 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-800/50" />
      }
    >
      <ScoreboardContent />
    </Suspense>
  );
}
