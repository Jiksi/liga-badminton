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
  Edit3,
  Plus,
  Radio,
  Shuffle,
  Trash2,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/AuthProvider";
import { useTheme } from "@/components/ThemeProvider";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { MatchCard, type MatchItem } from "@/components/MatchCard";
import { formatDateID, formatScoringLabel } from "@/lib/scoring";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  const { leagueSettings } = useTheme();

  const [seasons, setSeasons] = useState<Season[]>([]);
  const [seasonId, setSeasonId] = useState<string>("");
  const [players, setPlayers] = useState<Player[]>([]);
  const [matchdays, setMatchdays] = useState<Matchday[]>([]);
  const [selectedId, setSelectedId] = useState<string>(initialId || "");
  const [loading, setLoading] = useState(true);

  // Dialogs
  const [createMdOpen, setCreateMdOpen] = useState(false);
  const [attendanceModalOpen, setAttendanceModalOpen] = useState(false);
  const [matchModalOpen, setMatchModalOpen] = useState(false);
  const [editingMatch, setEditingMatch] = useState<MatchItem | null>(null);
  const [confirmDeleteMd, setConfirmDeleteMd] = useState(false);
  const [pendingDeleteMatchId, setPendingDeleteMatchId] = useState<
    string | null
  >(null);

  // Create Matchday Form
  const [mdTitle, setMdTitle] = useState("");
  const [mdDate, setMdDate] = useState(getNextWednesdayISO());
  const [mdVenue, setMdVenue] = useState("");
  const [mdNotes, setMdNotes] = useState("");
  const [mdStatus, setMdStatus] = useState<"SCHEDULED" | "LIVE" | "COMPLETED">(
    "LIVE"
  );

  // Attendance selection
  const [checkedPlayerIds, setCheckedPlayerIds] = useState<string[]>([]);

  // Create/Edit Match Form
  const [court, setCourt] = useState("Lapangan 1");
  const [isOfficial, setIsOfficial] = useState(true);
  const [scoringFormat, setScoringFormat] = useState<
    "TWO_SET_21" | "ONE_SET_30" | "BO3_21"
  >("TWO_SET_21");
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

  const loadAll = useCallback(
    async (targetSeason?: string) => {
      setLoading(true);
      try {
        const [seasonsRes, playersRes] = await Promise.all([
          fetch("/api/seasons", { cache: "no-store" }),
          fetch("/api/players", { cache: "no-store" }),
        ]);
        if (!seasonsRes.ok || !playersRes.ok) {
          throw new Error("Gagal memuat data matchday.");
        }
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
          chosenSeason
            ? `/api/matchdays?seasonId=${chosenSeason}`
            : "/api/matchdays",
          { cache: "no-store" }
        );
        if (mdRes.ok) {
          const mdData: Matchday[] = await mdRes.json();
          setMatchdays(mdData);
          setSelectedId((prev) => {
            if (initialId && mdData.some((m) => m.id === initialId))
              return initialId;
            if (prev && mdData.some((m) => m.id === prev)) return prev;
            return mdData[0]?.id || "";
          });
        }
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Gagal memuat data matchday"
        );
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
    setMdTitle(`Matchday #${nextNum} — ${leagueSettings.playDay || "Rabu"} Rutin`);
    setMdDate(getNextWednesdayISO());
    setMdVenue(leagueSettings.venue || "GOR Badminton Kantor");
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
      toast.success("Matchday berhasil dibuat");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStatus = async (
    status: "SCHEDULED" | "LIVE" | "COMPLETED"
  ) => {
    if (!activeMatchday) return;
    const res = await fetch(`/api/matchdays/${activeMatchday.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadAll(seasonId);
      toast.success(
        `Status diubah ke ${
          status === "LIVE"
            ? "Berlangsung (LIVE)"
            : status === "COMPLETED"
            ? "Selesai"
            : "Terjadwal"
        }`
      );
    }
  };

  const executeDeleteMatchday = async () => {
    if (!activeMatchday) return;
    const res = await fetch(`/api/matchdays/${activeMatchday.id}`, {
      method: "DELETE",
    });
    setConfirmDeleteMd(false);
    if (res.ok) {
      setSelectedId("");
      await loadAll(seasonId);
      toast.success("Matchday dihapus");
    } else {
      toast.error("Gagal menghapus matchday");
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
      const res = await fetch(
        `/api/matchdays/${activeMatchday.id}/attendance`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ playerIds: checkedPlayerIds }),
        }
      );
      if (res.ok) {
        setAttendanceModalOpen(false);
        await loadAll(seasonId);
        toast.success(
          `Kehadiran diperbarui (${checkedPlayerIds.length} pemain dapat +${activeMatchday.season.attendancePoints} poin)`
        );
      } else {
        toast.error("Gagal menyimpan kehadiran");
      }
    } finally {
      setSaving(false);
    }
  };

  const pickFairFour = (pool: Player[], countMap: Map<string, number>) => {
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    shuffled.sort(
      (x, y) => (countMap.get(x.id) ?? 0) - (countMap.get(y.id) ?? 0)
    );
    return shuffled.slice(0, 4);
  };

  const openNewMatchModal = () => {
    if (!activeMatchday) return;
    setEditingMatch(null);
    setCourt("Lapangan 1");
    setIsOfficial(true);
    setScoringFormat(
      (activeMatchday.season.scoringFormat as
        | "TWO_SET_21"
        | "ONE_SET_30"
        | "BO3_21") || "TWO_SET_21"
    );
    setIncludeScores(false);
    setSet1A("21");
    setSet1B("16");
    setSet2A("21");
    setSet2B("18");
    setSet3A("");
    setSet3B("");
    setFormError("");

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
      (m.scoringFormat as "TWO_SET_21" | "ONE_SET_30" | "BO3_21") ||
        "TWO_SET_21"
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
      toast.success(
        editingMatch
          ? "Pertandingan diperbarui"
          : includeScores
          ? "Hasil pertandingan disimpan"
          : "Pertandingan dijadwalkan (siap di Live Scoreboard)"
      );
    } finally {
      setSaving(false);
    }
  };

  const executeDeleteMatch = async () => {
    if (!pendingDeleteMatchId) return;
    const targetId = pendingDeleteMatchId;
    setPendingDeleteMatchId(null);
    const res = await fetch(`/api/matches/${targetId}`, { method: "DELETE" });
    if (res.ok) {
      await loadAll(seasonId);
      toast.success("Pertandingan dihapus");
    } else {
      toast.error("Gagal menghapus pertandingan");
    }
  };

  const availablePlayers = useMemo(() => {
    if (!activeMatchday) return players;
    const attendeeSet = new Set(
      activeMatchday.attendances.map((a) => a.playerId)
    );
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
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-4 shadow-2xs sm:flex-row sm:items-center sm:p-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <CalendarDays className="h-3.5 w-3.5 text-primary" />
            <span>Jadwal &amp; Hasil Sesi</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-black tracking-tight sm:text-3xl">
            Matchday &amp; Kehadiran
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {seasons.length > 0 && (
            <Select value={seasonId} onValueChange={(val) => loadAll(val)}>
              <SelectTrigger className="h-9 w-52 text-xs font-semibold">
                <SelectValue placeholder="Pilih Musim" />
              </SelectTrigger>
              <SelectContent>
                {seasons.map((s) => (
                  <SelectItem key={s.id} value={s.id} className="text-xs">
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {isAdmin ? (
            <Button size="sm" onClick={openCreateMatchday} className="font-bold">
              <Plus className="mr-1.5 h-4 w-4" />
              Matchday Baru
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={openLoginModal}
              className="font-bold"
            >
              Login Admin untuk Kelola
            </Button>
          )}
        </div>
      </div>

      {loading && matchdays.length === 0 ? (
        <Skeleton className="h-72 w-full rounded-xl" />
      ) : matchdays.length === 0 ? (
        <Card className="py-12 text-center">
          <CardContent className="space-y-2">
            <CalendarDays className="mx-auto h-10 w-10 text-muted-foreground" />
            <h2 className="font-display text-base font-bold">
              Belum Ada Matchday di Musim Ini
            </h2>
            <p className="text-xs text-muted-foreground">
              Admin dapat membuat Matchday pertama untuk mulai mencatat kehadiran
              dan skor.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Rail: Matchdays List */}
          <div className="space-y-2 lg:col-span-4">
            <div className="px-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Daftar Sesi ({matchdays.length})
            </div>
            {matchdays.map((md) => {
              const selected = activeMatchday?.id === md.id;
              return (
                <button
                  type="button"
                  key={md.id}
                  onClick={() => setSelectedId(md.id)}
                  className={cn(
                    "w-full rounded-xl border p-4 text-left transition",
                    selected
                      ? "border-primary bg-card ring-1 ring-primary/30 shadow-xs"
                      : "border-border bg-card hover:border-primary/40 hover:bg-muted/30"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-display text-sm font-extrabold">
                      {md.title}
                    </div>
                    {md.status === "LIVE" ? (
                      <Badge
                        variant="destructive"
                        className="shrink-0 gap-1 text-[10px] font-bold"
                      >
                        <Radio className="h-2.5 w-2.5 animate-pulse" />
                        LIVE
                      </Badge>
                    ) : md.status === "COMPLETED" ? (
                      <Badge
                        variant="outline"
                        className="shrink-0 border-emerald-500/40 bg-emerald-500/10 text-[10px] font-bold text-emerald-700 dark:text-emerald-300"
                      >
                        Selesai
                      </Badge>
                    ) : (
                      <Badge
                        variant="secondary"
                        className="shrink-0 text-[10px] font-semibold"
                      >
                        Terjadwal
                      </Badge>
                    )}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {formatDateID(md.date)}
                  </div>
                  <div className="mt-2.5 flex items-center gap-3 font-mono text-[11px] font-bold text-foreground/80">
                    <span>{md.attendances.length} Hadir</span>
                    <span>•</span>
                    <span>{md.matches.length} Laga</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Detail Area */}
          {activeMatchday && (
            <div className="space-y-6 lg:col-span-8">
              <Card className="py-5 shadow-2xs">
                <CardContent className="space-y-5 px-5">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-xl font-black">
                          {activeMatchday.title}
                        </h2>
                        <Badge variant="secondary" className="text-xs">
                          {formatScoringLabel(
                            activeMatchday.season.scoringFormat,
                            activeMatchday.season.pointsPerSet
                          )}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatDateID(activeMatchday.date)}
                        {activeMatchday.venue ? ` • ${activeMatchday.venue}` : ""}
                      </p>
                      {activeMatchday.notes && (
                        <p className="mt-2.5 rounded-lg border border-border/60 bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                          {activeMatchday.notes}
                        </p>
                      )}
                    </div>

                    {isAdmin && (
                      <div className="flex shrink-0 items-center gap-2">
                        <Select
                          value={activeMatchday.status}
                          onValueChange={(val) =>
                            handleUpdateStatus(
                              val as "SCHEDULED" | "LIVE" | "COMPLETED"
                            )
                          }
                        >
                          <SelectTrigger className="h-8 w-40 text-xs font-bold">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="SCHEDULED" className="text-xs">
                              Terjadwal
                            </SelectItem>
                            <SelectItem value="LIVE" className="text-xs">
                              Berlangsung (LIVE)
                            </SelectItem>
                            <SelectItem value="COMPLETED" className="text-xs">
                              Selesai
                            </SelectItem>
                          </SelectContent>
                        </Select>

                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => setConfirmDeleteMd(true)}
                          title="Hapus Matchday"
                          aria-label="Hapus Matchday"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Attendance & Quota Tracker */}
                  <div className="border-t border-border pt-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <UserCheck className="h-4 w-4 text-primary" />
                        <span className="text-sm font-bold">
                          Pemain Hadir ({activeMatchday.attendances.length})
                        </span>
                        <Badge variant="secondary" className="text-[11px]">
                          +{activeMatchday.season.attendancePoints} pt hadir
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          • Maks {activeMatchday.season.targetMatchesPerDay} laga
                          poin/pemain
                        </span>
                      </div>

                      {isAdmin && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={openAttendanceModal}
                          className="h-8 text-xs font-bold"
                        >
                          Kelola Check-in
                        </Button>
                      )}
                    </div>

                    {activeMatchday.attendances.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        Belum ada pemain check-in pada sesi ini.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {activeMatchday.attendances.map(({ player }) => {
                          const count = matchCountByPlayer.get(player.id) ?? 0;
                          const target =
                            activeMatchday.season.targetMatchesPerDay;
                          const quotaStyle =
                            count === target
                              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : count > target
                              ? "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                              : "border-border bg-muted text-muted-foreground";

                          return (
                            <Tooltip key={player.id}>
                              <TooltipTrigger asChild>
                                <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background py-1 pl-1 pr-2.5 text-xs font-semibold">
                                  <PlayerAvatar
                                    name={player.name}
                                    seed={player.avatarSeed}
                                    avatarStyle={player.avatarStyle}
                                    size="xs"
                                  />
                                  <span>{player.name}</span>
                                  <span
                                    className={cn(
                                      "rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-bold",
                                      quotaStyle
                                    )}
                                  >
                                    {count}/{target}
                                  </span>
                                </div>
                              </TooltipTrigger>
                              <TooltipContent className="text-xs">
                                {count > target
                                  ? `${count} pertandingan (melebihi kuota poin harian ${target})`
                                  : `Bermain ${count} dari kuota ${target} laga resmi`}
                              </TooltipContent>
                            </Tooltip>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Matches Section */}
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-extrabold">
                    Daftar Pertandingan ({activeMatchday.matches.length})
                  </h3>

                  {isAdmin && (
                    <Button
                      size="sm"
                      onClick={openNewMatchModal}
                      className="font-bold"
                    >
                      <Plus className="mr-1.5 h-4 w-4" />
                      Tambah Pertandingan
                    </Button>
                  )}
                </div>

                {activeMatchday.matches.length === 0 ? (
                  <Card className="py-10 text-center text-sm text-muted-foreground">
                    Belum ada pertandingan pada sesi ini.
                  </Card>
                ) : (
                  <div className="grid gap-3.5 md:grid-cols-2">
                    {activeMatchday.matches.map((m) => (
                      <MatchCard
                        key={m.id}
                        match={m}
                        actions={
                          isAdmin ? (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 px-2.5 text-xs font-semibold"
                                onClick={() => openEditMatchModal(m)}
                              >
                                <Edit3 className="mr-1 h-3 w-3" />
                                Skor / Edit
                              </Button>
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-7 w-7 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                onClick={() => setPendingDeleteMatchId(m.id)}
                                title="Hapus Pertandingan"
                                aria-label="Hapus Pertandingan"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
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

      {/* Dialog: Create Matchday */}
      <Dialog open={createMdOpen} onOpenChange={setCreateMdOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-extrabold">
              Buat Matchday Baru
            </DialogTitle>
            <DialogDescription className="text-xs">
              Tambahkan sesi pertandingan baru ke musim berjalan.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateMatchday} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="md-title">Judul Matchday</Label>
              <Input
                id="md-title"
                value={mdTitle}
                onChange={(e) => setMdTitle(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="md-date">Tanggal</Label>
                <Input
                  id="md-date"
                  type="date"
                  value={mdDate}
                  onChange={(e) => setMdDate(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Status Awal</Label>
                <Select
                  value={mdStatus}
                  onValueChange={(val) =>
                    setMdStatus(val as "SCHEDULED" | "LIVE" | "COMPLETED")
                  }
                >
                  <SelectTrigger className="w-full text-xs font-semibold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LIVE">Berlangsung (LIVE)</SelectItem>
                    <SelectItem value="SCHEDULED">Terjadwal</SelectItem>
                    <SelectItem value="COMPLETED">Selesai</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="md-venue">Lokasi / GOR</Label>
              <Input
                id="md-venue"
                value={mdVenue}
                onChange={(e) => setMdVenue(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="md-notes">Catatan (Opsional)</Label>
              <Textarea
                id="md-notes"
                rows={2}
                value={mdNotes}
                onChange={(e) => setMdNotes(e.target.value)}
                placeholder="Contoh: Lapangan 1 & 2 pukul 19.00"
              />
            </div>

            {formError && (
              <p className="text-xs font-semibold text-destructive">
                {formError}
              </p>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateMdOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={saving} className="font-bold">
                {saving ? "Menyimpan..." : "Buat Matchday"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog: Check-in Attendance */}
      <Dialog open={attendanceModalOpen} onOpenChange={setAttendanceModalOpen}>
        <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-extrabold">
              Check-in Kehadiran (
              +{activeMatchday?.season.attendancePoints ?? 1} Poin)
            </DialogTitle>
            <DialogDescription className="text-xs">
              Pilih pemain yang hadir pada {activeMatchday?.title}.
            </DialogDescription>
          </DialogHeader>

          <div className="grid flex-1 grid-cols-1 gap-2 overflow-y-auto py-2 pr-1 sm:grid-cols-2">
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
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left transition",
                      checked
                        ? "border-primary bg-primary/8"
                        : "border-border hover:bg-muted/50"
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <PlayerAvatar
                        name={p.name}
                        seed={p.avatarSeed}
                        avatarStyle={p.avatarStyle}
                        size="xs"
                      />
                      <span className="truncate text-xs font-bold">
                        {p.name}
                      </span>
                    </div>
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded border",
                        checked
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-input"
                      )}
                    >
                      {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                    </span>
                  </button>
                );
              })}
          </div>

          <DialogFooter className="flex items-center justify-between border-t border-border pt-3 sm:justify-between">
            <span className="text-xs font-bold text-primary">
              {checkedPlayerIds.length} pemain dipilih
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAttendanceModalOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={saveAttendance}
                disabled={saving}
                className="font-bold"
              >
                {saving ? "Menyimpan..." : "Simpan Kehadiran"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: Create / Edit Match */}
      <Dialog open={matchModalOpen} onOpenChange={setMatchModalOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
              <DialogTitle className="font-display text-lg font-extrabold">
                {editingMatch
                  ? "Edit Pertandingan & Skor"
                  : "Tambah Pertandingan Ganda"}
              </DialogTitle>
              {!editingMatch && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleQuickShuffle}
                  className="h-8 text-xs font-bold"
                >
                  <Shuffle className="mr-1.5 h-3.5 w-3.5" />
                  Acak Pasangan Adil
                </Button>
              )}
            </div>
            <DialogDescription className="text-xs">
              Pilih 4 pemain berbeda untuk pasangan Tim A dan Tim B.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveMatch} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="match-court">Lapangan</Label>
                <Input
                  id="match-court"
                  value={court}
                  onChange={(e) => setCourt(e.target.value)}
                  placeholder="Lapangan 1"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Format Skor</Label>
                <Select
                  value={scoringFormat}
                  onValueChange={(val) =>
                    setScoringFormat(
                      val as "TWO_SET_21" | "ONE_SET_30" | "BO3_21"
                    )
                  }
                >
                  <SelectTrigger className="w-full text-xs font-semibold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TWO_SET_21">
                      2 Set × 21 Poin (Default)
                    </SelectItem>
                    <SelectItem value="ONE_SET_30">1 Set × 30 Poin</SelectItem>
                    <SelectItem value="BO3_21">
                      Best of 3 × 21 Poin (BWF)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Teams Picker */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5">
                <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Tim A
                </div>
                {[
                  { val: a1, set: setA1, label: "Pemain A1" },
                  { val: a2, set: setA2, label: "Pemain A2" },
                ].map((slot) => (
                  <Select
                    key={slot.label}
                    value={slot.val}
                    onValueChange={slot.set}
                  >
                    <SelectTrigger className="w-full bg-card text-xs font-semibold">
                      <SelectValue placeholder={`Pilih ${slot.label}`} />
                    </SelectTrigger>
                    <SelectContent>
                      {availablePlayers.map((p) => {
                        const cnt = matchCountByPlayer.get(p.id) ?? 0;
                        return (
                          <SelectItem key={p.id} value={p.id} className="text-xs">
                            {p.name} ({cnt}/
                            {activeMatchday?.season.targetMatchesPerDay ?? 2}{" "}
                            laga)
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                ))}
              </div>

              <div className="space-y-2 rounded-xl border border-sky-500/30 bg-sky-500/5 p-3.5">
                <div className="text-xs font-extrabold uppercase tracking-wider text-sky-700 dark:text-sky-400">
                  Tim B
                </div>
                {[
                  { val: b1, set: setB1, label: "Pemain B1" },
                  { val: b2, set: setB2, label: "Pemain B2" },
                ].map((slot) => (
                  <Select
                    key={slot.label}
                    value={slot.val}
                    onValueChange={slot.set}
                  >
                    <SelectTrigger className="w-full bg-card text-xs font-semibold">
                      <SelectValue placeholder={`Pilih ${slot.label}`} />
                    </SelectTrigger>
                    <SelectContent>
                      {availablePlayers.map((p) => {
                        const cnt = matchCountByPlayer.get(p.id) ?? 0;
                        return (
                          <SelectItem key={p.id} value={p.id} className="text-xs">
                            {p.name} ({cnt}/
                            {activeMatchday?.season.targetMatchesPerDay ?? 2}{" "}
                            laga)
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                ))}
              </div>
            </div>

            {/* Official & Direct Score Toggles */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 text-xs">
              <label className="flex cursor-pointer items-center gap-2 font-semibold">
                <Switch
                  checked={isOfficial}
                  onCheckedChange={setIsOfficial}
                />
                <span>Laga Resmi (masuk poin klasemen)</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2 font-bold text-primary">
                <Switch
                  checked={includeScores}
                  onCheckedChange={setIncludeScores}
                />
                <span>Input Skor Langsung</span>
              </label>
            </div>

            {includeScores && (
              <div className="space-y-3 rounded-xl border border-border p-4">
                <div className="grid grid-cols-3 items-center gap-2 text-center text-xs font-bold">
                  <span className="text-left text-muted-foreground">Set</span>
                  <span className="text-emerald-700 dark:text-emerald-400">
                    Skor Tim A
                  </span>
                  <span className="text-sky-700 dark:text-sky-400">
                    Skor Tim B
                  </span>
                </div>

                <div className="grid grid-cols-3 items-center gap-2">
                  <span className="text-xs font-bold">Set 1</span>
                  <Input
                    type="number"
                    min={0}
                    max={40}
                    value={set1A}
                    onChange={(e) => setSet1A(e.target.value)}
                    className="text-center font-mono text-base font-extrabold"
                    required
                  />
                  <Input
                    type="number"
                    min={0}
                    max={40}
                    value={set1B}
                    onChange={(e) => setSet1B(e.target.value)}
                    className="text-center font-mono text-base font-extrabold"
                    required
                  />
                </div>

                {scoringFormat !== "ONE_SET_30" && (
                  <div className="grid grid-cols-3 items-center gap-2">
                    <span className="text-xs font-bold">Set 2</span>
                    <Input
                      type="number"
                      min={0}
                      max={40}
                      value={set2A}
                      onChange={(e) => setSet2A(e.target.value)}
                      className="text-center font-mono text-base font-extrabold"
                      required
                    />
                    <Input
                      type="number"
                      min={0}
                      max={40}
                      value={set2B}
                      onChange={(e) => setSet2B(e.target.value)}
                      className="text-center font-mono text-base font-extrabold"
                      required
                    />
                  </div>
                )}

                {scoringFormat === "BO3_21" && (
                  <div className="grid grid-cols-3 items-center gap-2">
                    <span className="text-xs font-bold">Set 3 (Rubber)</span>
                    <Input
                      type="number"
                      min={0}
                      max={40}
                      value={set3A}
                      onChange={(e) => setSet3A(e.target.value)}
                      placeholder="-"
                      className="text-center font-mono text-base font-extrabold"
                    />
                    <Input
                      type="number"
                      min={0}
                      max={40}
                      value={set3B}
                      onChange={(e) => setSet3B(e.target.value)}
                      placeholder="-"
                      className="text-center font-mono text-base font-extrabold"
                    />
                  </div>
                )}
              </div>
            )}

            {formError && (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
                {formError}
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setMatchModalOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={saving} className="font-bold">
                {saving
                  ? "Menyimpan..."
                  : includeScores
                  ? "Simpan Hasil Pertandingan"
                  : "Jadwalkan ke Scoreboard"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* AlertDialog: Confirm Delete Matchday */}
      <AlertDialog open={confirmDeleteMd} onOpenChange={setConfirmDeleteMd}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Matchday Ini?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini akan menghapus{" "}
              <strong>{activeMatchday?.title}</strong> beserta seluruh data
              kehadiran dan pertandingan di dalamnya secara permanen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={executeDeleteMatchday}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Ya, Hapus Matchday
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* AlertDialog: Confirm Delete Match */}
      <AlertDialog
        open={Boolean(pendingDeleteMatchId)}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteMatchId(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Pertandingan?</AlertDialogTitle>
            <AlertDialogDescription>
              Pertandingan ini akan dihapus dari sesi matchday dan perhitungan
              klasemen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={executeDeleteMatch}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Hapus Pertandingan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function MatchdaysPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <MatchdaysContent />
    </Suspense>
  );
}
