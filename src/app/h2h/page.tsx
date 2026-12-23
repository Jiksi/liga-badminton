"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeftRight, HeartHandshake, Swords } from "lucide-react";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { MatchCard, type MatchItem } from "@/components/MatchCard";

interface Player {
  id: string;
  name: string;
  nickname: string;
  department: string;
  avatarColor: string;
  playStyle?: string | null;
}

interface Season {
  id: string;
  name: string;
  isActive: boolean;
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
  unbeatenRate: number;
  pointsEarned: number;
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

function H2HContent() {
  const searchParams = useSearchParams();
  const initialA = searchParams.get("playerA") || "";
  const initialB = searchParams.get("playerB") || "";

  const [players, setPlayers] = useState<Player[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [playerA, setPlayerA] = useState(initialA);
  const [playerB, setPlayerB] = useState(initialB);
  const [seasonId, setSeasonId] = useState("all");
  const [data, setData] = useState<H2HResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadH2H = useCallback(
    async (a: string, b: string, sId: string) => {
      setLoading(true);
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
        const json: H2HResponse = await res.json();
        setData(json);
        setPlayers(json.players || []);
        setSeasons(json.seasons || []);

        if (!a && !b && json.players?.length >= 2) {
          const defA = json.players[0].id;
          const defB = json.players[1].id;
          setPlayerA(defA);
          setPlayerB(defB);
          // Re-fetch with default pair
          const r2 = await fetch(
            `/api/h2h?playerA=${defA}&playerB=${defB}&seasonId=${sId}`,
            { cache: "no-store" }
          );
          if (r2.ok) setData(await r2.json());
        }
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    loadH2H(initialA, initialB, "all");
  }, [initialA, initialB, loadH2H]);

  const handleCompare = (nextA: string, nextB: string, nextSeason: string) => {
    setPlayerA(nextA);
    setPlayerB(nextB);
    setSeasonId(nextSeason);
    if (nextA && nextB && nextA !== nextB) {
      loadH2H(nextA, nextB, nextSeason);
    }
  };

  const h2h = data?.h2h;
  const totalVs = h2h?.versus.played ?? 0;
  const pctA = totalVs > 0 ? ((h2h!.versus.winsA / totalVs) * 100) : 33.3;
  const pctDraw = totalVs > 0 ? ((h2h!.versus.draws / totalVs) * 100) : 33.3;
  const pctB = totalVs > 0 ? ((h2h!.versus.winsB / totalVs) * 100) : 33.3;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 font-display text-2xl font-black sm:text-3xl">
          <Swords className="h-7 w-7 text-emerald-500" />
          Head-to-Head &amp; Partner Chemistry
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Bandingkan 2 pemain kantor secara langsung — baik rekor saat saling
          berhadapan maupun chemistry saat satu tim!
        </p>
      </div>

      {/* Selector Bar */}
      <section className="surface-card rounded-3xl p-5">
        <div className="grid items-end gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-emerald-500">
              Pemain A
            </label>
            <select
              value={playerA}
              onChange={(e) => handleCompare(e.target.value, playerB, seasonId)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold dark:border-slate-700 dark:bg-slate-900"
            >
              {players.map((p) => (
                <option key={p.id} value={p.id} disabled={p.id === playerB}>
                  {p.name} ({p.department})
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-center md:col-span-1">
            <button
              onClick={() => handleCompare(playerB, playerA, seasonId)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 transition hover:border-emerald-500 hover:text-emerald-500 dark:border-slate-700"
              title="Tukar Pemain"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>
          </div>

          <div className="md:col-span-4">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-sky-500">
              Pemain B
            </label>
            <select
              value={playerB}
              onChange={(e) => handleCompare(playerA, e.target.value, seasonId)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold dark:border-slate-700 dark:bg-slate-900"
            >
              {players.map((p) => (
                <option key={p.id} value={p.id} disabled={p.id === playerA}>
                  {p.name} ({p.department})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Periode
            </label>
            <select
              value={seasonId}
              onChange={(e) => handleCompare(playerA, playerB, e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="all">Sepanjang Masa</option>
              {seasons.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* H2H Results */}
      {loading && !h2h ? (
        <div className="h-64 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-800/50" />
      ) : h2h ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* As Opponents */}
          <div className="surface-card rounded-3xl p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
                <Swords className="h-5 w-5 text-rose-500" />
                Sebagai Lawan (Versus)
              </h2>
              <span className="rounded-full bg-slate-200/80 px-3 py-1 font-mono text-xs font-bold dark:bg-slate-800">
                {h2h.versus.played} Pertemuan
              </span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <Link
                href={`/players/${h2h.playerA.id}`}
                className="flex flex-col items-center text-center"
              >
                <PlayerAvatar
                  name={h2h.playerA.name}
                  color={h2h.playerA.avatarColor}
                  size="lg"
                />
                <span className="mt-2 text-sm font-extrabold hover:text-emerald-500">
                  {h2h.playerA.nickname}
                </span>
                <span className="text-[11px] text-slate-400">
                  {h2h.playerA.department}
                </span>
              </Link>

              <div className="flex items-center gap-4 font-mono tabular-score">
                <div className="text-center">
                  <div className="text-3xl font-black text-emerald-500">
                    {h2h.versus.winsA}
                  </div>
                  <div className="text-[10px] uppercase text-slate-400">Menang</div>
                </div>
                <div className="text-center">
                  <div className="text-xl font-black text-amber-500">
                    {h2h.versus.draws}
                  </div>
                  <div className="text-[10px] uppercase text-slate-400">Seri</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-black text-sky-500">
                    {h2h.versus.winsB}
                  </div>
                  <div className="text-[10px] uppercase text-slate-400">Menang</div>
                </div>
              </div>

              <Link
                href={`/players/${h2h.playerB.id}`}
                className="flex flex-col items-center text-center"
              >
                <PlayerAvatar
                  name={h2h.playerB.name}
                  color={h2h.playerB.avatarColor}
                  size="lg"
                />
                <span className="mt-2 text-sm font-extrabold hover:text-sky-500">
                  {h2h.playerB.nickname}
                </span>
                <span className="text-[11px] text-slate-400">
                  {h2h.playerB.department}
                </span>
              </Link>
            </div>

            {/* Tug-of-war bar */}
            <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              {totalVs > 0 ? (
                <>
                  <div
                    className="bg-emerald-500 transition-all"
                    style={{ width: `${pctA}%` }}
                  />
                  <div
                    className="bg-amber-400 transition-all"
                    style={{ width: `${pctDraw}%` }}
                  />
                  <div
                    className="bg-sky-500 transition-all"
                    style={{ width: `${pctB}%` }}
                  />
                </>
              ) : null}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-slate-100/80 p-3 text-center font-mono text-xs dark:bg-slate-900/60">
              <div>
                <div className="text-[10px] uppercase text-slate-500">Total Set</div>
                <div className="mt-0.5 font-extrabold">
                  <span className="text-emerald-500">{h2h.versus.setsA}</span> –{" "}
                  <span className="text-sky-500">{h2h.versus.setsB}</span>
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-slate-500">Total Skor</div>
                <div className="mt-0.5 font-extrabold">
                  <span className="text-emerald-500">{h2h.versus.pointsA}</span> –{" "}
                  <span className="text-sky-500">{h2h.versus.pointsB}</span>
                </div>
              </div>
            </div>

            {h2h.versus.matches.length > 0 && (
              <div className="mt-4 space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Riwayat Duel Terakhir
                </div>
                {h2h.versus.matches.slice(0, 3).map((m) => (
                  <MatchCard key={m.id} match={m} showMatchday />
                ))}
              </div>
            )}
          </div>

          {/* As Teammates */}
          <div className="surface-card rounded-3xl p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
                <HeartHandshake className="h-5 w-5 text-violet-500" />
                Sebagai Rekan Setim (Duet)
              </h2>
              <span className="rounded-full bg-violet-500/15 px-3 py-1 font-mono text-xs font-bold text-violet-400">
                {h2h.asPartners.played} Main Bareng
              </span>
            </div>

            {h2h.asPartners.played === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
                {h2h.playerA.nickname} dan {h2h.playerB.nickname} belum pernah
                dipasangkan satu tim pada periode ini.
              </div>
            ) : (
              <>
                <div className="grid grid-cols-4 gap-2 rounded-2xl bg-gradient-to-r from-violet-500/15 via-emerald-500/10 to-sky-500/15 p-4 text-center font-mono tabular-score">
                  <div>
                    <div className="text-2xl font-black text-emerald-500">
                      {h2h.asPartners.winRate}%
                    </div>
                    <div className="font-sans text-[10px] text-slate-400">
                      Win Rate
                    </div>
                  </div>
                  <div>
                    <div className="text-2xl font-black">
                      {h2h.asPartners.wins}-{h2h.asPartners.draws}-
                      {h2h.asPartners.losses}
                    </div>
                    <div className="font-sans text-[10px] text-slate-400">
                      M-S-K
                    </div>
                  </div>
                  <div>
                    <div className="text-2xl font-black text-violet-400">
                      {h2h.asPartners.setsWon}-{h2h.asPartners.setsLost}
                    </div>
                    <div className="font-sans text-[10px] text-slate-400">
                      Set
                    </div>
                  </div>
                  <div>
                    <div
                      className={`text-2xl font-black ${
                        h2h.asPartners.pointDiff >= 0
                          ? "text-emerald-500"
                          : "text-rose-500"
                      }`}
                    >
                      {h2h.asPartners.pointDiff >= 0
                        ? `+${h2h.asPartners.pointDiff}`
                        : h2h.asPartners.pointDiff}
                    </div>
                    <div className="font-sans text-[10px] text-slate-400">
                      Skor +/-
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Riwayat Main Bareng
                  </div>
                  {h2h.asPartners.matches.slice(0, 3).map((m) => (
                    <MatchCard key={m.id} match={m} showMatchday />
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}

      {/* Full Pair Chemistry Leaderboard */}
      <section className="surface-card overflow-hidden rounded-3xl">
        <div className="border-b border-slate-200/80 p-5 dark:border-slate-800">
          <h2 className="flex items-center gap-2 font-display text-xl font-extrabold">
            <HeartHandshake className="h-5 w-5 text-violet-500" />
            Peringkat Chemistry Semua Pasangan Ganda
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Klik pasangan untuk langsung membandingkan keduanya di panel H2H.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/50">
                <th className="px-4 py-3 text-center">#</th>
                <th className="px-4 py-3">Pasangan</th>
                <th className="px-3 py-3 text-center">Main</th>
                <th className="px-3 py-3 text-center">M / S / K</th>
                <th className="px-3 py-3 text-center">Set</th>
                <th className="px-3 py-3 text-center">Skor +/-</th>
                <th className="px-3 py-3 text-center">Win %</th>
                <th className="px-4 py-3 text-right">Poin Duet</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
              {(data?.allPairs || []).map((pair, idx) => (
                <tr
                  key={pair.pairKey}
                  onClick={() =>
                    handleCompare(pair.player1.id, pair.player2.id, seasonId)
                  }
                  className="cursor-pointer transition hover:bg-emerald-500/5"
                >
                  <td className="px-4 py-3 text-center font-mono text-xs font-bold text-slate-400">
                    {idx + 1}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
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
                        <div className="font-bold">
                          {pair.player1.name} &amp; {pair.player2.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {pair.player1.department} • {pair.player2.department}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-center font-mono font-bold">
                    {pair.played}
                  </td>
                  <td className="px-3 py-3 text-center font-mono text-xs font-bold">
                    <span className="text-emerald-500">{pair.wins}</span>/
                    <span className="text-amber-500">{pair.draws}</span>/
                    <span className="text-rose-500">{pair.losses}</span>
                  </td>
                  <td className="px-3 py-3 text-center font-mono text-xs">
                    {pair.setsWon}-{pair.setsLost}
                  </td>
                  <td className="px-3 py-3 text-center font-mono text-xs font-bold">
                    <span
                      className={
                        pair.pointDiff >= 0
                          ? "text-emerald-500"
                          : "text-rose-500"
                      }
                    >
                      {pair.pointDiff >= 0
                        ? `+${pair.pointDiff}`
                        : pair.pointDiff}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-center font-mono text-xs font-bold text-emerald-500">
                    {pair.winRate}%
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-base font-black text-violet-400">
                    {pair.pointsEarned}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default function H2HPage() {
  return (
    <Suspense
      fallback={
        <div className="h-96 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-800/50" />
      }
    >
      <H2HContent />
    </Suspense>
  );
}
