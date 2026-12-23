"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  KeyRound,
  Lock,
  Plus,
  Save,
  Settings,
  ShieldCheck,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { formatScoringLabel } from "@/lib/scoring";

interface Player {
  id: string;
  name: string;
  nickname: string;
  department: string;
  avatarColor: string;
  playStyle?: string | null;
  isActive: boolean;
}

interface Season {
  id: string;
  name: string;
  description?: string | null;
  startDate: string;
  isActive: boolean;
  scoringFormat: "TWO_SET_21" | "ONE_SET_30" | "BO3_21";
  pointsPerSet: number;
  maxPointsPerSet: number;
  useDeuce: boolean;
  winPoints: number;
  drawPoints: number;
  lossPoints: number;
  attendancePoints: number;
  targetMatchesPerDay: number;
  _count?: { matchdays: number; matches: number };
}

interface LeagueSettings {
  leagueName: string;
  subtitle: string;
  venue: string;
  playDay: string;
}

const AVATAR_COLORS = [
  "#10b981",
  "#0ea5e9",
  "#f59e0b",
  "#8b5cf6",
  "#ef4444",
  "#ec4899",
  "#14b8a6",
  "#f97316",
  "#6366f1",
  "#22c55e",
  "#eab308",
  "#06b6d4",
];

export default function AdminPage() {
  const { isAdmin, admin, loading: authLoading, refreshAuth } = useAuth();
  const [tab, setTab] = useState<"players" | "seasons" | "league" | "security">(
    "players"
  );
  const [toast, setToast] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Inline Login form (when unauthenticated)
  const [loginUser, setLoginUser] = useState("admin");
  const [loginPass, setLoginPass] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Data
  const [players, setPlayers] = useState<Player[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [settings, setSettings] = useState<LeagueSettings>({
    leagueName: "Liga Badminton Kantor",
    subtitle: "",
    venue: "",
    playDay: "Rabu",
  });

  // Player form
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [pName, setPName] = useState("");
  const [pNick, setPNick] = useState("");
  const [pDept, setPDept] = useState("Engineering");
  const [pStyle, setPStyle] = useState("");
  const [pColor, setPColor] = useState(AVATAR_COLORS[0]);

  // Season form
  const [sName, setSName] = useState("");
  const [sDesc, setSDesc] = useState("");
  const [sStart, setSStart] = useState(new Date().toISOString().slice(0, 10));
  const [sFormat, setSFormat] = useState<"TWO_SET_21" | "ONE_SET_30" | "BO3_21">(
    "TWO_SET_21"
  );
  const [sPointsPerSet, setSPointsPerSet] = useState(21);
  const [sMaxPoints, setSMaxPoints] = useState(30);
  const [sUseDeuce, setSUseDeuce] = useState(true);
  const [sWinPts, setSWinPts] = useState(2);
  const [sDrawPts, setSDrawPts] = useState(1);
  const [sLossPts, setSLossPts] = useState(0);
  const [sAttPts, setSAttPts] = useState(1);
  const [sTargetMatches, setSTargetMatches] = useState(2);

  // Password form
  const [curPass, setCurPass] = useState("");
  const [newPass, setNewPass] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setErrorMsg("");
    setTimeout(() => setToast(""), 3500);
  };

  const loadAdminData = useCallback(async () => {
    const [pRes, sRes, setRes] = await Promise.all([
      fetch("/api/players", { cache: "no-store" }),
      fetch("/api/seasons", { cache: "no-store" }),
      fetch("/api/settings", { cache: "no-store" }),
    ]);
    if (pRes.ok) setPlayers(await pRes.json());
    if (sRes.ok) setSeasons(await sRes.json());
    if (setRes.ok) setSettings(await setRes.json());
  }, []);

  useEffect(() => {
    if (isAdmin) {
      loadAdminData();
    }
  }, [isAdmin, loadAdminData]);

  const handleInlineLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: loginUser, password: loginPass }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Login gagal");
        return;
      }
      setLoginPass("");
      await refreshAuth();
    } finally {
      setLoginLoading(false);
    }
  };

  // Player CRUD
  const handleSavePlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    const payload = {
      name: pName,
      nickname: pNick || pName.split(" ")[0],
      department: pDept,
      playStyle: pStyle || null,
      avatarColor: pColor,
    };

    const url = editingPlayerId
      ? `/api/players/${editingPlayerId}`
      : "/api/players";
    const method = editingPlayerId ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      setErrorMsg(json.error || "Gagal menyimpan pemain");
      return;
    }

    setEditingPlayerId(null);
    setPName("");
    setPNick("");
    setPStyle("");
    setPColor(AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)]);
    await loadAdminData();
    showToast(editingPlayerId ? "Data pemain diperbarui!" : "Pemain baru ditambahkan!");
  };

  const startEditPlayer = (p: Player) => {
    setEditingPlayerId(p.id);
    setPName(p.name);
    setPNick(p.nickname);
    setPDept(p.department);
    setPStyle(p.playStyle || "");
    setPColor(p.avatarColor);
  };

  const togglePlayerActive = async (p: Player) => {
    const res = await fetch(`/api/players/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !p.isActive }),
    });
    if (res.ok) {
      await loadAdminData();
      showToast(`${p.nickname} sekarang ${!p.isActive ? "Aktif" : "Nonaktif"}`);
    }
  };

  const deletePlayer = async (p: Player) => {
    if (!confirm(`Hapus / arsipkan pemain "${p.name}"?`)) return;
    const res = await fetch(`/api/players/${p.id}`, { method: "DELETE" });
    const json = await res.json();
    if (res.ok) {
      await loadAdminData();
      showToast(json.message || "Pemain dihapus");
    }
  };

  // Season CRUD
  const handleCreateSeason = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    const res = await fetch("/api/seasons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: sName,
        description: sDesc || null,
        startDate: new Date(`${sStart}T00:00:00`).toISOString(),
        isActive: true,
        scoringFormat: sFormat,
        pointsPerSet: Number(sPointsPerSet),
        maxPointsPerSet: Number(sMaxPoints),
        useDeuce: sUseDeuce,
        winPoints: Number(sWinPts),
        drawPoints: Number(sDrawPts),
        lossPoints: Number(sLossPts),
        attendancePoints: Number(sAttPts),
        targetMatchesPerDay: Number(sTargetMatches),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setErrorMsg(json.error || "Gagal membuat musim");
      return;
    }
    setSName("");
    setSDesc("");
    await loadAdminData();
    showToast(`Musim "${json.name}" dibuat dan diaktifkan!`);
  };

  const activateSeason = async (id: string) => {
    const res = await fetch(`/api/seasons/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: true }),
    });
    if (res.ok) {
      await loadAdminData();
      showToast("Musim aktif diganti!");
    }
  };

  const deleteSeason = async (s: Season) => {
    if (
      !confirm(
        `Hapus musim "${s.name}" beserta seluruh matchday dan pertandingannya?`
      )
    )
      return;
    const res = await fetch(`/api/seasons/${s.id}`, { method: "DELETE" });
    if (res.ok) {
      await loadAdminData();
      showToast("Musim dihapus");
    }
  };

  // League Settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      showToast("Identitas & pengaturan liga disimpan!");
    } else {
      const j = await res.json();
      setErrorMsg(j.error || "Gagal menyimpan pengaturan");
    }
  };

  // Password
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    const res = await fetch("/api/auth/password", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: curPass, newPassword: newPass }),
    });
    const json = await res.json();
    if (!res.ok) {
      setErrorMsg(json.error || "Gagal mengganti password");
      return;
    }
    setCurPass("");
    setNewPass("");
    showToast("Password admin berhasil diperbarui!");
  };

  // Reset DB
  const handleReset = async (mode: "clear_matches" | "clear_all_data") => {
    const msg =
      mode === "clear_matches"
        ? "Yakin ingin menghapus SEMUA Matchday & Pertandingan? Daftar pemain & musim tetap dipertahankan."
        : "Yakin ingin mengosongkan SEMUA data contoh (Pemain, Musim, Matchday, Pertandingan)? Akun Admin tetap aman.";
    if (!confirm(msg)) return;
    const res = await fetch("/api/admin/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode }),
    });
    const json = await res.json();
    if (res.ok) {
      await loadAdminData();
      showToast(json.message);
    }
  };

  if (authLoading) {
    return (
      <div className="h-64 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-800/50" />
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md py-10">
        <div className="surface-card rounded-3xl p-7 shadow-xl">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-xl font-black">
                Panel Admin Panitia
              </h1>
              <p className="text-xs text-slate-500">
                Halaman ini khusus panitia untuk kelola liga.
              </p>
            </div>
          </div>

          <form onSubmit={handleInlineLogin} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-500">
                Username
              </label>
              <input
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-500">
                Password
              </label>
              <input
                type="password"
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                placeholder="Masukkan password admin"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                required
              />
            </div>
            {errorMsg && (
              <div className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500">
                {errorMsg}
              </div>
            )}
            <button
              type="submit"
              disabled={loginLoading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
            >
              <Lock className="h-4 w-4" />
              {loginLoading ? "Memverifikasi..." : "Masuk ke Panel Admin"}
            </button>
            <p className="text-center text-xs text-slate-500">
              Akun default: <code className="font-mono font-bold">admin</code> /{" "}
              <code className="font-mono font-bold">admin123</code>
            </p>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed right-4 top-20 z-50 flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-xl">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-black sm:text-3xl">
            <Settings className="h-7 w-7 text-emerald-500" />
            Panel Admin &amp; Pengaturan Liga
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Login sebagai <strong className="text-emerald-500">{admin?.name}</strong>{" "}
            (@{admin?.username})
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "players", label: `Pemain (${players.length})`, icon: Users },
          { id: "seasons", label: `Musim & Aturan (${seasons.length})`, icon: Trophy },
          { id: "league", label: "Identitas Liga", icon: Settings },
          { id: "security", label: "Password & Reset", icon: KeyRound },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => {
                setTab(t.id as typeof tab);
                setErrorMsg("");
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                active
                  ? "bg-emerald-500 text-slate-950 shadow-md"
                  : "surface-card text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-bold text-rose-500">
          {errorMsg}
        </div>
      )}

      {/* TAB 1: PLAYERS */}
      {tab === "players" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="surface-card rounded-3xl p-5 lg:col-span-4">
            <h2 className="font-display text-lg font-extrabold">
              {editingPlayerId ? "Edit Pemain" : "Tambah Pemain Baru"}
            </h2>
            <form onSubmit={handleSavePlayer} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500">
                  Nama Lengkap
                </label>
                <input
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="Contoh: Hendra Setiawan"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-500">
                    Panggilan
                  </label>
                  <input
                    value={pNick}
                    onChange={(e) => setPNick(e.target.value)}
                    placeholder="Hendra"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-500">
                    Divisi Kantor
                  </label>
                  <input
                    value={pDept}
                    onChange={(e) => setPDept(e.target.value)}
                    placeholder="Engineering"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500">
                  Gaya Main (Opsional)
                </label>
                <input
                  value={pStyle}
                  onChange={(e) => setPStyle(e.target.value)}
                  placeholder="Smash Power / Playmaker Depan / All-Rounder"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-500">
                  Warna Avatar
                </label>
                <div className="flex flex-wrap gap-2">
                  {AVATAR_COLORS.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setPColor(c)}
                      className={`h-7 w-7 rounded-full transition ${
                        pColor === c ? "scale-110 ring-2 ring-white ring-offset-2 ring-offset-slate-900" : ""
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
                >
                  <Plus className="h-4 w-4" />
                  {editingPlayerId ? "Simpan Perubahan" : "Tambah Pemain"}
                </button>
                {editingPlayerId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPlayerId(null);
                      setPName("");
                      setPNick("");
                      setPStyle("");
                    }}
                    className="rounded-xl border border-slate-300 px-3 text-xs font-bold dark:border-slate-700"
                  >
                    Batal
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="surface-card overflow-hidden rounded-3xl lg:col-span-8">
            <div className="border-b border-slate-200/80 p-4 dark:border-slate-800">
              <h2 className="font-display text-base font-extrabold">
                Daftar Semua Pemain ({players.length})
              </h2>
            </div>
            <div className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
              {players.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <PlayerAvatar
                      name={p.name}
                      color={p.avatarColor}
                      size="sm"
                    />
                    <div>
                      <div className="flex items-center gap-2 text-sm font-bold">
                        <span>{p.name}</span>
                        <span className="text-xs font-normal text-slate-400">
                          ({p.nickname})
                        </span>
                        {!p.isActive && (
                          <span className="rounded bg-slate-500/20 px-1.5 py-0.5 text-[10px] font-bold text-slate-400">
                            Nonaktif
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">
                        {p.department}
                        {p.playStyle ? ` • ${p.playStyle}` : ""}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => startEditPlayer(p)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-bold hover:border-emerald-500 hover:text-emerald-500 dark:border-slate-700"
                    >
                      <Edit3 className="h-3 w-3" /> Edit
                    </button>
                    <button
                      onClick={() => togglePlayerActive(p)}
                      className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-bold hover:border-amber-500 hover:text-amber-500 dark:border-slate-700"
                    >
                      {p.isActive ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                    <button
                      onClick={() => deletePlayer(p)}
                      className="rounded-lg border border-rose-500/30 p-1.5 text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SEASONS */}
      {tab === "seasons" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="surface-card rounded-3xl p-5 lg:col-span-5">
            <h2 className="font-display text-lg font-extrabold">
              Buat Musim Baru
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Atur format set, bobot poin menang/imbang/kalah, poin kehadiran,
              dan jatah main per Rabu.
            </p>
            <form onSubmit={handleCreateSeason} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500">
                  Nama Musim
                </label>
                <input
                  value={sName}
                  onChange={(e) => setSName(e.target.value)}
                  placeholder="Contoh: Musim 2 — Q1 2027"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-500">
                    Tanggal Mulai
                  </label>
                  <input
                    type="date"
                    value={sStart}
                    onChange={(e) => setSStart(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-500">
                    Format Skor
                  </label>
                  <select
                    value={sFormat}
                    onChange={(e) =>
                      setSFormat(e.target.value as typeof sFormat)
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="TWO_SET_21">2 Set × 21 (Default)</option>
                    <option value="ONE_SET_30">1 Set × 30</option>
                    <option value="BO3_21">Best of 3 × 21 (BWF)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-500">
                    Target Poin/Set
                  </label>
                  <input
                    type="number"
                    value={sPointsPerSet}
                    onChange={(e) => setSPointsPerSet(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm font-bold dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-500">
                    Max Deuce
                  </label>
                  <input
                    type="number"
                    value={sMaxPoints}
                    onChange={(e) => setSMaxPoints(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm font-bold dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-500">
                    Jatah Match/Rabu
                  </label>
                  <input
                    type="number"
                    value={sTargetMatches}
                    onChange={(e) => setSTargetMatches(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm font-bold dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-emerald-500">
                    Menang
                  </label>
                  <input
                    type="number"
                    value={sWinPts}
                    onChange={(e) => setSWinPts(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm font-bold dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-amber-500">
                    Imbang
                  </label>
                  <input
                    type="number"
                    value={sDrawPts}
                    onChange={(e) => setSDrawPts(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm font-bold dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-rose-500">
                    Kalah
                  </label>
                  <input
                    type="number"
                    value={sLossPts}
                    onChange={(e) => setSLossPts(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm font-bold dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-sky-500">
                    Hadir
                  </label>
                  <input
                    type="number"
                    value={sAttPts}
                    onChange={(e) => setSAttPts(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm font-bold dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={sUseDeuce}
                  onChange={(e) => setSUseDeuce(e.target.checked)}
                  className="h-4 w-4 accent-emerald-500"
                />
                Gunakan Deuce / Setting (selisih 2 poin sampai max)
              </label>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500">
                  Deskripsi (Opsional)
                </label>
                <textarea
                  value={sDesc}
                  onChange={(e) => setSDesc(e.target.value)}
                  rows={2}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
              >
                <Plus className="h-4 w-4" />
                Buat &amp; Aktifkan Musim Baru
              </button>
            </form>
          </div>

          <div className="space-y-3 lg:col-span-7">
            {seasons.map((s) => (
              <div
                key={s.id}
                className={`surface-card rounded-2xl p-5 ${
                  s.isActive ? "border-emerald-500/50" : ""
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-lg font-extrabold">
                        {s.name}
                      </h3>
                      {s.isActive && (
                        <span className="rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-black uppercase text-slate-950">
                          Musim Aktif
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatScoringLabel(s.scoringFormat, s.pointsPerSet)} •
                      Menang +{s.winPoints}, Imbang +{s.drawPoints}, Kalah{" "}
                      {s.lossPoints}, Hadir +{s.attendancePoints} • Jatah{" "}
                      {s.targetMatchesPerDay} match/sesi
                    </p>
                    <p className="mt-1 font-mono text-xs text-slate-400">
                      {s._count?.matchdays ?? 0} Matchday •{" "}
                      {s._count?.matches ?? 0} Pertandingan
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {!s.isActive && (
                      <button
                        onClick={() => activateSeason(s.id)}
                        className="rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-500 hover:bg-emerald-500 hover:text-slate-950"
                      >
                        Jadikan Aktif
                      </button>
                    )}
                    <button
                      onClick={() => deleteSeason(s)}
                      className="rounded-xl border border-rose-500/30 p-2 text-rose-500 hover:bg-rose-500/10"
                      title="Hapus Musim"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: LEAGUE IDENTITY */}
      {tab === "league" && (
        <div className="surface-card max-w-xl rounded-3xl p-6">
          <h2 className="font-display text-lg font-extrabold">
            Identitas &amp; Lokasi Liga
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Ubah nama liga, tagline, hari main, dan lokasi GOR yang tampil di
            header &amp; halaman utama.
          </p>
          <form onSubmit={handleSaveSettings} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-500">
                Nama Liga
              </label>
              <input
                value={settings.leagueName}
                onChange={(e) =>
                  setSettings({ ...settings, leagueName: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold dark:border-slate-700 dark:bg-slate-900"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-500">
                Subtitle / Tagline
              </label>
              <input
                value={settings.subtitle}
                onChange={(e) =>
                  setSettings({ ...settings, subtitle: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500">
                  Hari Main Rutin
                </label>
                <input
                  value={settings.playDay}
                  onChange={(e) =>
                    setSettings({ ...settings, playDay: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500">
                  Lokasi GOR
                </label>
                <input
                  value={settings.venue}
                  onChange={(e) =>
                    setSettings({ ...settings, venue: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
            >
              <Save className="h-4 w-4" />
              Simpan Pengaturan Liga
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: SECURITY & RESET */}
      {tab === "security" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="surface-card rounded-3xl p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
              <KeyRound className="h-5 w-5 text-emerald-500" />
              Ganti Password Admin
            </h2>
            <form onSubmit={handleChangePassword} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500">
                  Password Saat Ini
                </label>
                <input
                  type="password"
                  value={curPass}
                  onChange={(e) => setCurPass(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500">
                  Password Baru (min. 6 karakter)
                </label>
                <input
                  type="password"
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  minLength={6}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                  required
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
              >
                Perbarui Password
              </button>
            </form>
          </div>

          <div className="surface-card rounded-3xl border-rose-500/30 p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-rose-500">
              <AlertTriangle className="h-5 w-5" />
              Reset Data Contoh / Mulai Bersih
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Siap memakai website ini untuk liga kantor sungguhan? Gunakan opsi
              berikut untuk membersihkan data contoh tanpa menghapus akun Admin.
            </p>
            <div className="mt-5 space-y-3">
              <button
                onClick={() => handleReset("clear_matches")}
                className="w-full rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-left transition hover:bg-amber-500/20"
              >
                <div className="text-sm font-extrabold text-amber-500">
                  Hapus Semua Matchday &amp; Skor saja
                </div>
                <div className="text-xs text-slate-500">
                  Daftar pemain &amp; musim tetap dipertahankan.
                </div>
              </button>

              <button
                onClick={() => handleReset("clear_all_data")}
                className="w-full rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-left transition hover:bg-rose-500/20"
              >
                <div className="text-sm font-extrabold text-rose-500">
                  Kosongkan Semua Data Contoh (Start Fresh)
                </div>
                <div className="text-xs text-slate-500">
                  Menghapus semua pemain contoh, musim, matchday &amp; pertandingan.
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
