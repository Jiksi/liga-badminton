"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Edit3,
  Plus,
  Radio,
  Shuffle,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { MatchCard, type MatchItem } from "@/components/MatchCard";
import { formatDateID, formatScoringLabel } from "@/lib/scoring";

interface Player {
  id: string;
  name: string;
  nickname: string;
  department: string;
  avatarColor: string;
  isActive: boolean;
}

interface Season {
  id: string;
  name: string;
  isActive: boolean;
  scoringFormat: string;
  pointsPerSet: number;
  attendancePoints: number;
  targetMatchesPerDay: number;
}

interface Matchday {
  id: string;
  seasonId: string;
  title: string;
  date: string;
  venue?: string | null;
  status: string;
  notes?: string | null;
  season: Season;
  attendances: Array<{ id: string; playerId: string; player: Player }>;
  matches: MatchItem[];
}

function getNextWednesdayISO(): string {
  const now = new Date();
  const day = now.getDay();
  const diff = (3 - day + 7) % 7;
  const wed = new Date(now);
  wed.setDate(now.getDate() + diff);
  const yyyy = wed.getFullYear();
  const mm = String(wed.getMonth() + 1).padStart(2, "0");
  const dd = String(wed.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function MatchdaysContent() {
  const searchParams = useSearchParams();
  const initialId = searchParams.get("id");
  const { isAdmin, openLoginModal } = useAuth();

  const [seasons, setSeasons] = useState<Season[]>([]);
  const [seasonId, setSeasonId] = useState<string>("");
  const [players, setPlayers] = useState<Player[]>([]);
  const [matchdays, setMatchdays] = useState<Matchday[]>([]);
  const [selectedId, setSelectedId] = useState<string>(initialId || "");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string>("");

  // Modals
  const [createMdOpen, setCreateMdOpen] = useState(false);
  const [attendanceModalOpen, setAttendanceModalOpen] = useState(false);
  const [matchModalOpen, setMatchModalOpen] = useState(false);
  const [editingMatch, setEditingMatch] = useState<MatchItem | null>(null);

  // Create Matchday Form
  const [mdTitle, setMdTitle] = useState("");
  const [mdDate, setMdDate] = useState(getNextWednesdayISO());
  const [mdVenue, setMdVenue] = useState("GOR Tepok Bulu Sentral, Lapangan 1 & 2");
  const [mdNotes, setMdNotes] = useState("");
  const [mdStatus, setMdStatus] = useState<"SCHEDULED" | "LIVE" | "COMPLETED">("LIVE");

  // Attendance selection
  const [checkedPlayerIds, setCheckedPlayerIds] = useState<string[]>([]);

  // Create/Edit Match Form
  const [court, setCourt] = useState("Lapangan 1");
  const [isOfficial, setIsOfficial] = useState(true);
  const [scoringFormat, setScoringFormat] = useState<"TWO_SET_21" | "ONE_SET_30" | "BO3_21">("TWO_SET_21");
  const [a1, setA1] = useState("");
  const [a2, setA2] = useState("");
  const [b1, setB1] = useState("");
  const [b2, setB2] = useState("");
  const [includeScores, setIncludeScores] = useState(false);
  const [set1A, setSet1A] = useState("21");
  const [set1B, setSet1B] = useState("15");
  const [set2A, setSet2A] = useState("21");
  const [set2B, setSet2B] = useState("17");
  const [set3A, setSet3A] = useState("");
  const [set3B, setSet3B] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const loadAll = useCallback(
    async (targetSeason?: string) => {
      setLoading(true);
      try {
        const [seasonsRes, playersRes] = await Promise.all([
          fetch("/api/seasons", { cache: "no-store" }),
          fetch("/api/players", { cache: "no-store" }),
        ]);
        const sData: Season[] = await seasonsRes.json();
        const pData: Player[] = await playersRes.json();
        setSeasons(sData);
        setPlayers(pData);

        const chosenSeason =
          targetSeason ||
          sData.find((s) => s.isActive)?.id ||
          sData[0]?.id ||
          "";
        setSeasonId(chosenSeason);

        const mdRes = await fetch(
          chosenSeason ? `/api/matchdays?seasonId=${chosenSeason}` : "/api/matchdays",
          { cache: "no-store" }
        );
        const mdData: Matchday[] = await mdRes.json();
        setMatchdays(mdData);

        setSelectedId((prev) => {
          if (initialId && mdData.some((m) => m.id === initialId)) return initialId;
          if (prev && mdData.some((m) => m.id === prev)) return prev;
          return mdData[0]?.id || "";
        });
      } finally {
        setLoading(false);
      }
    },
    [initialId]
  );

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const activeMatchday = useMemo(
    () => matchdays.find((m) => m.id === selectedId) ?? matchdays[0] ?? null,
    [matchdays, selectedId]
  );

  // Count how many official matches each player has in activeMatchday
  const matchCountByPlayer = useMemo(() => {
    const map = new Map<string, number>();
    if (!activeMatchday) return map;
    for (const m of activeMatchday.matches) {
      if (!m.isOfficial) continue;
      for (const pid of [
        m.teamAPlayer1.id,
        m.teamAPlayer2.id,
        m.teamBPlayer1.id,
        m.teamBPlayer2.id,
      ]) {
        map.set(pid, (map.get(pid) ?? 0) + 1);
      }
    }
    return map;
  }, [activeMatchday]);

  const openCreateMatchday = () => {
    const nextNum = matchdays.length + 1;
    setMdTitle(`Matchday #${nextNum} — Rabu Rutin`);
    setMdDate(getNextWednesdayISO());
    setMdNotes("");
    setMdStatus("LIVE");
    setFormError("");
    setCreateMdOpen(true);
  };

  const handleCreateMatchday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seasonId) return;
    setSaving(true);
    setFormError("");
    try {
      const res = await fetch("/api/matchdays", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          seasonId,
          title: mdTitle,
          date: new Date(`${mdDate}T19:00:00`).toISOString(),
          venue: mdVenue,
          notes: mdNotes || null,
          status: mdStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error || "Gagal membuat matchday");
        return;
      }
      setCreateMdOpen(false);
      setSelectedId(json.id);
      await loadAll(seasonId);
      showToast("Matchday Rabu berhasil dibuat!");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStatus = async (status: "SCHEDULED" | "LIVE" | "COMPLETED") => {
    if (!activeMatchday) return;
    const res = await fetch(`/api/matchdays/${activeMatchday.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadAll(seasonId);
      showToast(`Status diubah ke ${status === "LIVE" ? "Berlangsung" : status === "COMPLETED" ? "Selesai" : "Terjadwal"}`);
    }
  };

  const handleDeleteMatchday = async () => {
    if (!activeMatchday) return;
    if (!confirm(`Hapus "${activeMatchday.title}" beserta seluruh pertandingan di dalamnya?`)) return;
    const res = await fetch(`/api/matchdays/${activeMatchday.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setSelectedId("");
      await loadAll(seasonId);
      showToast("Matchday dihapus");
    }
  };

  const openAttendanceModal = () => {
    if (!activeMatchday) return;
    setCheckedPlayerIds(activeMatchday.attendances.map((a) => a.playerId));
    setAttendanceModalOpen(true);
  };

  const saveAttendance = async () => {
    if (!activeMatchday) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/matchdays/${activeMatchday.id}/attendance`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerIds: checkedPlayerIds }),
      });
      if (res.ok) {
        setAttendanceModalOpen(false);
        await loadAll(seasonId);
        showToast(
          `Kehadiran diperbarui (${checkedPlayerIds.length} pemain dapat +${activeMatchday.season.attendancePoints} pt)`
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const openNewMatchModal = () => {
    if (!activeMatchday) return;
    setEditingMatch(null);
    setCourt("Lapangan 1");
    setIsOfficial(true);
    setScoringFormat(
      (activeMatchday.season.scoringFormat as "TWO_SET_21" | "ONE_SET_30" | "BO3_21") ||
        "TWO_SET_21"
    );
    setIncludeScores(false);
    setSet1A("21");
    setSet1B("16");
    setSet2A("21");
    setSet2B("18");
    setSet3A("");
    setSet3B("");
    setFormError("");

    // Pre-fill smart random 4 from attendees with fewest matches!
    const pool =
      activeMatchday.attendances.length >= 4
        ? activeMatchday.attendances.map((a) => a.player)
        : players.filter((p) => p.isActive);
    const picked = pickFairFour(pool, matchCountByPlayer);
    setA1(picked[0]?.id || "");
    setA2(picked[1]?.id || "");
    setB1(picked[2]?.id || "");
    setB2(picked[3]?.id || "");
    setMatchModalOpen(true);
  };

  const openEditMatchModal = (m: MatchItem) => {
    setEditingMatch(m);
    setCourt(m.court || "Lapangan 1");
    setIsOfficial(m.isOfficial);
    setScoringFormat(
      (m.scoringFormat as "TWO_SET_21" | "ONE_SET_30" | "BO3_21") || "TWO_SET_21"
    );
    setA1(m.teamAPlayer1.id);
    setA2(m.teamAPlayer2.id);
    setB1(m.teamBPlayer1.id);
    setB2(m.teamBPlayer2.id);
    const hasScores = m.set1A != null && m.set1B != null;
    setIncludeScores(hasScores || m.status === "COMPLETED");
    setSet1A(m.set1A != null ? String(m.set1A) : "21");
    setSet1B(m.set1B != null ? String(m.set1B) : "15");
    setSet2A(m.set2A != null ? String(m.set2A) : "21");
    setSet2B(m.set2B != null ? String(m.set2B) : "17");
    setSet3A(m.set3A != null ? String(m.set3A) : "");
    setSet3B(m.set3B != null ? String(m.set3B) : "");
    setFormError("");
    setMatchModalOpen(true);
  };

  const pickFairFour = (pool: Player[], countMap: Map<string, number>) => {
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    shuffled.sort((x, y) => (countMap.get(x.id) ?? 0) - (countMap.get(y.id) ?? 0));
    return shuffled.slice(0, 4);
  };

  const handleQuickShuffle = () => {
    if (!activeMatchday) return;
    const pool =
      activeMatchday.attendances.length >= 4
        ? activeMatchday.attendances.map((a) => a.player)
        : players.filter((p) => p.isActive);
    if (pool.length < 4) {
      setFormError("Minimal 4 pemain dibutuhkan untuk mengacak ganda.");
      return;
    }
    const picked = pickFairFour(pool, matchCountByPlayer);
    setA1(picked[0].id);
    setA2(picked[1].id);
    setB1(picked[2].id);
    setB2(picked[3].id);
    setFormError("");
  };

  const handleSaveMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMatchday) return;
    if (new Set([a1, a2, b1, b2]).size !== 4) {
      setFormError("Pilih 4 pemain yang berbeda.");
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      const payload: Record<string, unknown> = {
        matchdayId: activeMatchday.id,
        court,
        scoringFormat,
        isOfficial,
        teamAPlayer1Id: a1,
        teamAPlayer2Id: a2,
        teamBPlayer1Id: b1,
        teamBPlayer2Id: b2,
      };

      if (includeScores) {
        payload.status = "COMPLETED";
        payload.set1A = Number(set1A);
        payload.set1B = Number(set1B);
        if (scoringFormat !== "ONE_SET_30") {
          payload.set2A = Number(set2A);
          payload.set2B = Number(set2B);
        } else {
          payload.set2A = null;
          payload.set2B = null;
        }
        if (scoringFormat === "BO3_21" && set3A !== "" && set3B !== "") {
          payload.set3A = Number(set3A);
          payload.set3B = Number(set3B);
        } else {
          payload.set3A = null;
          payload.set3B = null;
        }
      } else {
        payload.status = editingMatch?.status === "LIVE" ? "LIVE" : "SCHEDULED";
        payload.set1A = null;
        payload.set1B = null;
        payload.set2A = null;
        payload.set2B = null;
        payload.set3A = null;
        payload.set3B = null;
      }

      const url = editingMatch
        ? `/api/matches/${editingMatch.id}`
        : "/api/matches";
      const method = editingMatch ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error || "Gagal menyimpan pertandingan");
        return;
      }

      setMatchModalOpen(false);
      await loadAll(seasonId);
      showToast(
        editingMatch
          ? "Pertandingan diperbarui!"
          : includeScores
          ? "Hasil pertandingan disimpan!"
          : "Pertandingan dijadwalkan (siap di Live Scoreboard)!"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMatch = async (matchId: string) => {
    if (!confirm("Hapus pertandingan ini?")) return;
    const res = await fetch(`/api/matches/${matchId}`, { method: "DELETE" });
    if (res.ok) {
      await loadAll(seasonId);
      showToast("Pertandingan dihapus");
    }
  };

  const availablePlayers = useMemo(() => {
    if (!activeMatchday) return players;
    const attendeeSet = new Set(activeMatchday.attendances.map((a) => a.playerId));
    return [...players]
      .filter((p) => p.isActive || attendeeSet.has(p.id))
      .sort((x, y) => {
        const ax = attendeeSet.has(x.id) ? 0 : 1;
        const ay = attendeeSet.has(y.id) ? 0 : 1;
        if (ax !== ay) return ax - ay;
        return x.name.localeCompare(y.name);
      });
  }, [activeMatchday, players]);

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed right-4 top-20 z-50 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-xl">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-black sm:text-3xl">
            <CalendarDays className="h-7 w-7 text-emerald-500" />
            Matchday Rabu &amp; Kehadiran
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Check-in pemain hadir (+1 poin), pantau jatah 2 match per Rabu, dan
            kelola hasil pertandingan 2 set.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {seasons.length > 0 && (
            <select
              value={seasonId}
              onChange={(e) => loadAll(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-bold outline-none dark:border-slate-700 dark:bg-slate-900"
            >
              {seasons.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}

          {isAdmin ? (
            <button
              onClick={openCreateMatchday}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-extrabold text-slate-950 shadow-md shadow-emerald-500/20 transition hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" />
              Matchday Baru
            </button>
          ) : (
            <button
              onClick={openLoginModal}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-bold text-emerald-500 transition hover:bg-emerald-500/20"
            >
              Login Admin untuk Kelola
            </button>
          )}
        </div>
      </div>

      {loading && matchdays.length === 0 ? (
        <div className="h-72 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-800/50" />
      ) : matchdays.length === 0 ? (
        <div className="surface-card rounded-3xl p-12 text-center">
          <CalendarDays className="mx-auto h-12 w-12 text-slate-400" />
          <h2 className="mt-3 font-display text-lg font-bold">
            Belum Ada Matchday di Musim Ini
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Admin dapat membuat Matchday Rabu pertama untuk mulai mencatat
            kehadiran dan skor.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Rail: Matchdays List */}
          <div className="space-y-2.5 lg:col-span-4">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Daftar Sesi ({matchdays.length})
            </div>
            {matchdays.map((md) => {
              const selected = activeMatchday?.id === md.id;
              return (
                <button
                  key={md.id}
                  onClick={() => setSelectedId(md.id)}
                  className={`w-full rounded-2xl border p-4 text-left transition ${
                    selected
                      ? "border-emerald-500 bg-emerald-500/10 shadow-md"
                      : "surface-card hover:border-emerald-500/40"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-display text-sm font-extrabold">
                      {md.title}
                    </div>
                    {md.status === "LIVE" ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-500">
                        <Radio className="h-2.5 w-2.5 animate-pulse" />
                        LIVE
                      </span>
                    ) : md.status === "COMPLETED" ? (
                      <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-500">
                        Selesai
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-500">
                        Terjadwal
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {formatDateID(md.date)}
                  </div>
                  <div className="mt-2.5 flex items-center gap-3 font-mono text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    <span>{md.attendances.length} Hadir</span>
                    <span>•</span>
                    <span>{md.matches.length} Match</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Detail Area */}
          {activeMatchday && (
            <div className="space-y-6 lg:col-span-8">
              {/* Active Matchday Info Card */}
              <div className="surface-card rounded-3xl p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-xl font-black">
                        {activeMatchday.title}
                      </h2>
                      <span className="rounded-lg bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-500">
                        {formatScoringLabel(
                          activeMatchday.season.scoringFormat,
                          activeMatchday.season.pointsPerSet
                        )}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {formatDateID(activeMatchday.date)}
                      {activeMatchday.venue ? ` • ${activeMatchday.venue}` : ""}
                    </p>
                    {activeMatchday.notes && (
                      <p className="mt-2 rounded-xl bg-slate-100/80 px-3 py-2 text-xs text-slate-600 dark:bg-slate-900/60 dark:text-slate-300">
                        {activeMatchday.notes}
                      </p>
                    )}
                  </div>

                  {isAdmin && (
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={activeMatchday.status}
                        onChange={(e) =>
                          handleUpdateStatus(
                            e.target.value as "SCHEDULED" | "LIVE" | "COMPLETED"
                          )
                        }
                        className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold outline-none dark:border-slate-700 dark:bg-slate-900"
                      >
                        <option value="SCHEDULED">Terjadwal</option>
                        <option value="LIVE">Berlangsung (LIVE)</option>
                        <option value="COMPLETED">Selesai</option>
                      </select>
                      <button
                        onClick={handleDeleteMatchday}
                        className="rounded-xl border border-rose-500/30 p-2 text-rose-500 transition hover:bg-rose-500/10"
                        title="Hapus Matchday"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Attendance & Quota Tracker */}
                <div className="mt-5 border-t border-slate-200/80 pt-4 dark:border-slate-800">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <UserCheck className="h-4 w-4 text-sky-500" />
                      <span className="text-sm font-bold">
                        Pemain Hadir ({activeMatchday.attendances.length})
                      </span>
                      <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[11px] font-bold text-sky-500">
                        +{activeMatchday.season.attendancePoints} pt hadir
                      </span>
                      <span className="text-xs text-slate-400">
                        • Maks {activeMatchday.season.targetMatchesPerDay} match poin/pemain
                      </span>
                    </div>

                    {isAdmin && (
                      <button
                        onClick={openAttendanceModal}
                        className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-500 transition hover:bg-emerald-500 hover:text-slate-950"
                      >
                        Kelola Check-in
                      </button>
                    )}
                  </div>

                  {activeMatchday.attendances.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Belum ada pemain check-in pada sesi ini.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {activeMatchday.attendances.map(({ player }) => {
                        const count = matchCountByPlayer.get(player.id) ?? 0;
                        const target = activeMatchday.season.targetMatchesPerDay;
                        const quotaStyle =
                          count === target
                            ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/30"
                            : count > target
                            ? "bg-amber-500/15 text-amber-500 border-amber-500/30"
                            : "bg-slate-200/80 text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";

                        return (
                          <div
                            key={player.id}
                            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1.5 pr-2.5 text-xs font-semibold dark:border-slate-800 dark:bg-slate-900/70"
                          >
                            <PlayerAvatar
                              name={player.name}
                              color={player.avatarColor}
                              size="xs"
                            />
                            <span>{player.nickname}</span>
                            <span
                              className={`rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-bold ${quotaStyle}`}
                              title={
                                count > target
                                  ? "Melebihi jatah normal (match tambahan)"
                                  : `Main ${count} dari target ${target} match`
                              }
                            >
                              {count}/{target}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Matches Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-extrabold">
                    Daftar Pertandingan ({activeMatchday.matches.length})
                  </h3>

                  {isAdmin && (
                    <button
                      onClick={openNewMatchModal}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-400"
                    >
                      <Plus className="h-4 w-4" />
                      Tambah Pertandingan
                    </button>
                  )}
                </div>

                {activeMatchday.matches.length === 0 ? (
                  <div className="surface-card rounded-2xl p-8 text-center text-sm text-slate-500">
                    Belum ada pertandingan pada sesi ini.
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {activeMatchday.matches.map((m) => (
                      <MatchCard
                        key={m.id}
                        match={m}
                        actions={
                          isAdmin ? (
                            <>
                              <button
                                onClick={() => openEditMatchModal(m)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold transition hover:border-emerald-500 hover:text-emerald-500 dark:border-slate-700"
                              >
                                <Edit3 className="h-3 w-3" />
                                Skor / Edit
                              </button>
                              <button
                                onClick={() => handleDeleteMatch(m.id)}
                                className="rounded-lg border border-rose-500/30 p-1.5 text-rose-500 transition hover:bg-rose-500/10"
                                title="Hapus"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          ) : undefined
                        }
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal: Create Matchday */}
      {createMdOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="surface-card relative w-full max-w-md rounded-2xl p-6 shadow-2xl">
            <button
              onClick={() => setCreateMdOpen(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <h2 className="font-display text-lg font-extrabold">
              Buat Matchday Rabu Baru
            </h2>
            <form onSubmit={handleCreateMatchday} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500">
                  Judul Matchday
                </label>
                <input
                  value={mdTitle}
                  onChange={(e) => setMdTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-500">
                    Tanggal (Rabu)
                  </label>
                  <input
                    type="date"
                    value={mdDate}
                    onChange={(e) => setMdDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-500">
                    Status Awal
                  </label>
                  <select
                    value={mdStatus}
                    onChange={(e) =>
                      setMdStatus(e.target.value as "SCHEDULED" | "LIVE" | "COMPLETED")
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="LIVE">Berlangsung (LIVE)</option>
                    <option value="SCHEDULED">Terjadwal</option>
                    <option value="COMPLETED">Selesai</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500">
                  Lokasi / GOR
                </label>
                <input
                  value={mdVenue}
                  onChange={(e) => setMdVenue(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500">
                  Catatan (Opsional)
                </label>
                <textarea
                  value={mdNotes}
                  onChange={(e) => setMdNotes(e.target.value)}
                  rows={2}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  placeholder="Contoh: Bawa shuttlecock ekstra, lapangan 1 & 2 jam 19.00"
                />
              </div>
              {formError && (
                <div className="text-xs font-semibold text-rose-500">{formError}</div>
              )}
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
              >
                {saving ? "Menyimpan..." : "Buat Matchday"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Check-in Attendance */}
      {attendanceModalOpen && activeMatchday && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="surface-card relative flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl p-6 shadow-2xl">
            <button
              onClick={() => setAttendanceModalOpen(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <h2 className="font-display text-lg font-extrabold">
              Check-in Kehadiran (+{activeMatchday.season.attendancePoints} Poin)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Centang pemain yang hadir pada {activeMatchday.title}.
            </p>

            <div className="mt-4 grid flex-1 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {players
                .filter((p) => p.isActive || checkedPlayerIds.includes(p.id))
                .map((p) => {
                  const checked = checkedPlayerIds.includes(p.id);
                  return (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() =>
                        setCheckedPlayerIds((prev) =>
                          prev.includes(p.id)
                            ? prev.filter((id) => id !== p.id)
                            : [...prev, p.id]
                        )
                      }
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                        checked
                          ? "border-emerald-500 bg-emerald-500/15"
                          : "border-slate-200 hover:border-slate-400 dark:border-slate-800"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <PlayerAvatar
                          name={p.name}
                          color={p.avatarColor}
                          size="xs"
                        />
                        <div>
                          <div className="text-xs font-bold">{p.name}</div>
                          <div className="text-[10px] text-slate-500">
                            {p.department}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                          checked
                            ? "border-emerald-500 bg-emerald-500 text-slate-950"
                            : "border-slate-400"
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })}
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
              <span className="text-xs font-bold text-emerald-500">
                {checkedPlayerIds.length} pemain dipilih
              </span>
              <button
                onClick={saveAttendance}
                disabled={saving}
                className="rounded-xl bg-emerald-500 px-5 py-2 text-sm font-extrabold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
              >
                {saving ? "Menyimpan..." : "Simpan Kehadiran"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create / Edit Match */}
      {matchModalOpen && activeMatchday && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="surface-card relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl p-6 shadow-2xl">
            <button
              onClick={() => setMatchModalOpen(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 pr-8">
              <h2 className="font-display text-lg font-extrabold">
                {editingMatch ? "Edit Pertandingan & Skor" : "Tambah Pertandingan Ganda"}
              </h2>
              {!editingMatch && (
                <button
                  type="button"
                  onClick={handleQuickShuffle}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-500 transition hover:bg-amber-500 hover:text-slate-950"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  Acak Pasangan Adil
                </button>
              )}
            </div>

            <form onSubmit={handleSaveMatch} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-500">
                    Lapangan
                  </label>
                  <input
                    value={court}
                    onChange={(e) => setCourt(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    placeholder="Lapangan 1"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-500">
                    Format Skor
                  </label>
                  <select
                    value={scoringFormat}
                    onChange={(e) =>
                      setScoringFormat(
                        e.target.value as "TWO_SET_21" | "ONE_SET_30" | "BO3_21"
                      )
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="TWO_SET_21">2 Set × 21 Poin (Default)</option>
                    <option value="ONE_SET_30">1 Set × 30 Poin</option>
                    <option value="BO3_21">Best of 3 × 21 Poin (BWF)</option>
                  </select>
                </div>
              </div>

              {/* Teams Picker */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3.5">
                  <div className="mb-2 text-xs font-extrabold uppercase tracking-wider text-emerald-500">
                    Tim A
                  </div>
                  <div className="space-y-2">
                    {[
                      { val: a1, set: setA1, label: "Pemain A1" },
                      { val: a2, set: setA2, label: "Pemain A2" },
                    ].map((slot) => (
                      <select
                        key={slot.label}
                        value={slot.val}
                        onChange={(e) => slot.set(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                        required
                      >
                        <option value="">-- Pilih {slot.label} --</option>
                        {availablePlayers.map((p) => {
                          const cnt = matchCountByPlayer.get(p.id) ?? 0;
                          return (
                            <option key={p.id} value={p.id}>
                              {p.nickname} ({p.department}) — {cnt}/
                              {activeMatchday.season.targetMatchesPerDay} match
                            </option>
                          );
                        })}
                      </select>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-sky-500/30 bg-sky-500/5 p-3.5">
                  <div className="mb-2 text-xs font-extrabold uppercase tracking-wider text-sky-500">
                    Tim B
                  </div>
                  <div className="space-y-2">
                    {[
                      { val: b1, set: setB1, label: "Pemain B1" },
                      { val: b2, set: setB2, label: "Pemain B2" },
                    ].map((slot) => (
                      <select
                        key={slot.label}
                        value={slot.val}
                        onChange={(e) => slot.set(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                        required
                      >
                        <option value="">-- Pilih {slot.label} --</option>
                        {availablePlayers.map((p) => {
                          const cnt = matchCountByPlayer.get(p.id) ?? 0;
                          return (
                            <option key={p.id} value={p.id}>
                              {p.nickname} ({p.department}) — {cnt}/
                              {activeMatchday.season.targetMatchesPerDay} match
                            </option>
                          );
                        })}
                      </select>
                    ))}
                  </div>
                </div>
              </div>

              {/* Official toggle & Score entry toggle */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-100/80 px-3.5 py-2.5 text-xs dark:bg-slate-900/70">
                <label className="flex cursor-pointer items-center gap-2 font-bold">
                  <input
                    type="checkbox"
                    checked={isOfficial}
                    onChange={(e) => setIsOfficial(e.target.checked)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                  Hitung ke Klasemen Resmi (uncheck jika Exhibition)
                </label>

                <label className="flex cursor-pointer items-center gap-2 font-bold text-emerald-500">
                  <input
                    type="checkbox"
                    checked={includeScores}
                    onChange={(e) => setIncludeScores(e.target.checked)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                  Input Skor Langsung
                </label>
              </div>

              {includeScores && (
                <div className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                  <div className="grid grid-cols-3 items-center gap-2 text-center text-xs font-bold">
                    <span className="text-left text-slate-500">Set</span>
                    <span className="text-emerald-500">Skor Tim A</span>
                    <span className="text-sky-500">Skor Tim B</span>
                  </div>

                  {/* Set 1 */}
                  <div className="grid grid-cols-3 items-center gap-2">
                    <span className="text-xs font-bold">Set 1</span>
                    <input
                      type="number"
                      min={0}
                      max={40}
                      value={set1A}
                      onChange={(e) => setSet1A(e.target.value)}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-center font-mono text-base font-extrabold dark:border-slate-700 dark:bg-slate-900"
                      required
                    />
                    <input
                      type="number"
                      min={0}
                      max={40}
                      value={set1B}
                      onChange={(e) => setSet1B(e.target.value)}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-center font-mono text-base font-extrabold dark:border-slate-700 dark:bg-slate-900"
                      required
                    />
                  </div>

                  {/* Set 2 */}
                  {scoringFormat !== "ONE_SET_30" && (
                    <div className="grid grid-cols-3 items-center gap-2">
                      <span className="text-xs font-bold">Set 2</span>
                      <input
                        type="number"
                        min={0}
                        max={40}
                        value={set2A}
                        onChange={(e) => setSet2A(e.target.value)}
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-center font-mono text-base font-extrabold dark:border-slate-700 dark:bg-slate-900"
                        required
                      />
                      <input
                        type="number"
                        min={0}
                        max={40}
                        value={set2B}
                        onChange={(e) => setSet2B(e.target.value)}
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-center font-mono text-base font-extrabold dark:border-slate-700 dark:bg-slate-900"
                        required
                      />
                    </div>
                  )}

                  {/* Set 3 (Bo3 only) */}
                  {scoringFormat === "BO3_21" && (
                    <div className="grid grid-cols-3 items-center gap-2">
                      <span className="text-xs font-bold">Set 3 (Rubber)</span>
                      <input
                        type="number"
                        min={0}
                        max={40}
                        value={set3A}
                        onChange={(e) => setSet3A(e.target.value)}
                        placeholder="-"
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-center font-mono text-base font-extrabold dark:border-slate-700 dark:bg-slate-900"
                      />
                      <input
                        type="number"
                        min={0}
                        max={40}
                        value={set3B}
                        onChange={(e) => setSet3B(e.target.value)}
                        placeholder="-"
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-center font-mono text-base font-extrabold dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                  )}
                </div>
              )}

              {formError && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
              >
                {saving
                  ? "Menyimpan..."
                  : includeScores
                  ? "Simpan Hasil Pertandingan"
                  : "Jadwalkan (Siap di Live Scoreboard)"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MatchdaysPage() {
  return (
    <Suspense
      fallback={
        <div className="h-96 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-800/50" />
      }
    >
      <MatchdaysContent />
    </Suspense>
  );
}
