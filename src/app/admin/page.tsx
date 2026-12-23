"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Dices,
  Edit3,
  ImagePlus,
  KeyRound,
  Lock,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/AuthProvider";
import { useTheme } from "@/components/ThemeProvider";
import { DefaultLeagueLogo } from "@/components/Navbar";
import {
  INKFOLK_STYLES,
  normalizeInkfolkStyle,
  PlayerAvatar,
  type InkfolkStyle,
} from "@/components/PlayerAvatar";
import { formatScoringLabel } from "@/lib/scoring";
import {
  DEFAULT_THEME_COLOR,
  normalizeHexColor,
  THEME_PRESETS,
} from "@/lib/themes";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

interface LeagueSettingsForm {
  leagueName: string;
  subtitle: string;
  venue: string;
  playDay: string;
  logoUrl: string | null;
  themeColor: string;
}

interface ConfirmDialogState {
  title: string;
  description: string;
  actionLabel: string;
  onConfirm: () => Promise<void>;
}

const IS_DEV = process.env.NODE_ENV !== "production";

async function resizeImageFileToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Pilih file gambar yang valid (PNG, JPG, SVG, atau WebP).");
  }
  if (file.size > 4 * 1024 * 1024) {
    throw new Error("Ukuran file gambar maksimal 4 MB.");
  }

  // Keep clean SVGs directly as vector data URI
  if (file.type === "image/svg+xml") {
    if (file.size > 350 * 1024) {
      throw new Error("Ukuran file SVG maksimal 350 KB.");
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Gagal membaca file SVG."));
      reader.readAsDataURL(file);
    });
  }

  // Downscale raster images to max 512x512 PNG so navbar & PWA 512px icons stay crisp
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("File gambar rusak atau tidak didukung."));
      img.onload = () => {
        const maxDim = 512;
        const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
        const targetW = Math.max(1, Math.round(img.width * ratio));
        const targetH = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.clearRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const out = canvas.toDataURL("image/png");
        resolve(out);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function AdminPage() {
  const { isAdmin, admin, loading: authLoading, refreshAuth } = useAuth();
  const {
    leagueSettings,
    setLeagueSettingsState,
    setPreviewColor,
  } = useTheme();

  const [tab, setTab] = useState<string>("players");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(
    null
  );

  // Inline Login form (when unauthenticated)
  const [loginUser, setLoginUser] = useState("admin");
  const [loginPass, setLoginPass] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Data
  const [players, setPlayers] = useState<Player[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [settingsForm, setSettingsForm] = useState<LeagueSettingsForm>({
    leagueName: leagueSettings.leagueName,
    subtitle: leagueSettings.subtitle,
    venue: leagueSettings.venue,
    playDay: leagueSettings.playDay,
    logoUrl: leagueSettings.logoUrl,
    themeColor: leagueSettings.themeColor,
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // Player form (clean: Name + Inkfolk avatarStyle & avatarSeed)
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [pName, setPName] = useState("");
  const [pAvatarStyle, setPAvatarStyle] = useState<InkfolkStyle>("folk");
  const [pAvatarSeed, setPAvatarSeed] = useState("");
  const [savingPlayer, setSavingPlayer] = useState(false);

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

  // Clear preview color when leaving Admin page
  useEffect(() => {
    return () => {
      setPreviewColor(null);
    };
  }, [setPreviewColor]);

  const loadAdminData = useCallback(async () => {
    const [pRes, sRes, setRes] = await Promise.all([
      fetch("/api/players", { cache: "no-store" }),
      fetch("/api/seasons", { cache: "no-store" }),
      fetch("/api/settings", { cache: "no-store" }),
    ]);
    if (pRes.ok) setPlayers(await pRes.json());
    if (sRes.ok) setSeasons(await sRes.json());
    if (setRes.ok) {
      const s = await setRes.json();
      setSettingsForm({
        leagueName: s.leagueName || "Liga Badminton Kantor",
        subtitle: s.subtitle || "",
        venue: s.venue || "",
        playDay: s.playDay || "Rabu",
        logoUrl: s.logoUrl || null,
        themeColor: normalizeHexColor(s.themeColor),
      });
    }
  }, []);

  useEffect(() => {
    if (isAdmin) {
      loadAdminData();
    }
  }, [isAdmin, loadAdminData]);

  const handleInlineLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: loginUser, password: loginPass }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Login gagal");
        return;
      }
      setLoginPass("");
      await refreshAuth();
      toast.success("Berhasil masuk ke Panel Admin");
    } finally {
      setLoginLoading(false);
    }
  };

  // Player CRUD
  const handleSavePlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPlayer(true);
    try {
      const trimmedName = pName.trim();
      const payload = {
        name: trimmedName,
        avatarStyle: pAvatarStyle,
        avatarSeed: pAvatarSeed.trim() || trimmedName,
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
        toast.error(json.error || "Gagal menyimpan pemain");
        return;
      }

      setEditingPlayerId(null);
      setPName("");
      setPAvatarSeed("");
      setPAvatarStyle("folk");
      await loadAdminData();
      toast.success(
        editingPlayerId ? "Data pemain diperbarui" : "Pemain baru ditambahkan"
      );
    } finally {
      setSavingPlayer(false);
    }
  };

  const startEditPlayer = (p: Player) => {
    setEditingPlayerId(p.id);
    setPName(p.name);
    setPAvatarStyle(normalizeInkfolkStyle(p.avatarStyle));
    setPAvatarSeed(p.avatarSeed || p.name);
  };

  const randomizeAvatarSeed = () => {
    const suffix = Math.random().toString(36).slice(2, 7);
    setPAvatarSeed(`${pName.trim() || "player"}-${suffix}`);
  };

  const togglePlayerActive = async (p: Player) => {
    const res = await fetch(`/api/players/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !p.isActive }),
    });
    if (res.ok) {
      await loadAdminData();
      toast.success(
        `${p.name} sekarang ${!p.isActive ? "Aktif" : "Nonaktif"}`
      );
    }
  };

  const promptDeletePlayer = (p: Player) => {
    setConfirmState({
      title: `Hapus / Arsipkan "${p.name}"?`,
      description:
        "Jika pemain sudah memiliki riwayat pertandingan, statusnya akan dinonaktifkan agar rekor klasemen tetap terjaga.",
      actionLabel: "Ya, Lanjutkan",
      onConfirm: async () => {
        const res = await fetch(`/api/players/${p.id}`, { method: "DELETE" });
        const json = await res.json();
        if (res.ok) {
          await loadAdminData();
          toast.success(json.message || "Pemain berhasil dihapus");
        } else {
          toast.error(json.error || "Gagal menghapus pemain");
        }
      },
    });
  };

  // Season CRUD
  const handleCreateSeason = async (e: React.FormEvent) => {
    e.preventDefault();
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
      toast.error(json.error || "Gagal membuat musim");
      return;
    }
    setSName("");
    setSDesc("");
    await loadAdminData();
    toast.success(`Musim "${json.name}" dibuat dan diaktifkan`);
  };

  const activateSeason = async (id: string) => {
    const res = await fetch(`/api/seasons/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: true }),
    });
    if (res.ok) {
      await loadAdminData();
      toast.success("Musim aktif berhasil diganti");
    }
  };

  const promptDeleteSeason = (s: Season) => {
    setConfirmState({
      title: `Hapus Musim "${s.name}"?`,
      description:
        "Seluruh matchday, kehadiran, dan hasil pertandingan di musim ini akan ikut terhapus secara permanen.",
      actionLabel: "Hapus Musim",
      onConfirm: async () => {
        const res = await fetch(`/api/seasons/${s.id}`, { method: "DELETE" });
        if (res.ok) {
          await loadAdminData();
          toast.success("Musim dihapus");
        } else {
          toast.error("Gagal menghapus musim");
        }
      },
    });
  };

  // Logo upload & theme color handlers
  const handleLogoFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file);
      setSettingsForm((prev) => ({ ...prev, logoUrl: dataUrl }));
      toast.info("Preview logo siap — klik Simpan untuk menerapkan.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal memproses gambar logo"
      );
    }
  };

  const handleThemeColorSelect = (hex: string) => {
    const normalized = normalizeHexColor(hex);
    setSettingsForm((prev) => ({ ...prev, themeColor: normalized }));
    setPreviewColor(normalized);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...settingsForm,
          themeColor: normalizeHexColor(settingsForm.themeColor),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Gagal menyimpan pengaturan liga");
        return;
      }
      setPreviewColor(null);
      setLeagueSettingsState({
        leagueName: json.leagueName,
        subtitle: json.subtitle || "",
        venue: json.venue || "",
        playDay: json.playDay || "Rabu",
        logoUrl: json.logoUrl || null,
        themeColor: normalizeHexColor(json.themeColor),
        updatedAt: json.updatedAt ? Date.parse(json.updatedAt) : Date.now(),
      });
      toast.success("Identitas, logo & warna tema liga berhasil disimpan!");
    } finally {
      setSavingSettings(false);
    }
  };

  // Password
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/password", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: curPass, newPassword: newPass }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Gagal mengganti password");
      return;
    }
    setCurPass("");
    setNewPass("");
    toast.success("Password admin berhasil diperbarui");
  };

  // Reset DB
  const promptResetData = (mode: "clear_matches" | "clear_all_data") => {
    setConfirmState({
      title:
        mode === "clear_matches"
          ? "Hapus Semua Matchday & Skor?"
          : "Kosongkan Seluruh Data Liga?",
      description:
        mode === "clear_matches"
          ? "Seluruh sesi matchday, kehadiran, dan pertandingan akan dihapus. Daftar pemain & musim tetap dipertahankan."
          : "Seluruh pemain, musim, matchday, dan pertandingan akan dikosongkan. Akun Admin & pengaturan branding tetap aman.",
      actionLabel:
        mode === "clear_matches" ? "Hapus Matchday & Skor" : "Kosongkan Semua",
      onConfirm: async () => {
        const res = await fetch("/api/admin/reset", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode }),
        });
        const json = await res.json();
        if (res.ok) {
          await loadAdminData();
          toast.success(json.message);
        } else {
          toast.error(json.error || "Gagal mereset data");
        }
      },
    });
  };

  if (authLoading) {
    return <Skeleton className="h-64 w-full rounded-xl" />;
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md py-10">
        <Card className="py-6 shadow-sm">
          <CardHeader className="px-6 pb-2">
            <div className="mb-2 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="font-display text-xl font-black">
                  Panel Admin Panitia
                </CardTitle>
                <CardDescription className="text-xs">
                  Masuk untuk mengelola pemain, musim, logo, dan tema website.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-6">
            <form onSubmit={handleInlineLogin} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="inline-admin-user">Username</Label>
                <Input
                  id="inline-admin-user"
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inline-admin-pass">Password</Label>
                <Input
                  id="inline-admin-pass"
                  type="password"
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  placeholder="Masukkan password admin"
                  required
                />
              </div>
              <Button
                type="submit"
                disabled={loginLoading}
                className="w-full font-bold"
              >
                <Lock className="mr-1.5 h-4 w-4" />
                {loginLoading ? "Memverifikasi..." : "Masuk ke Panel Admin"}
              </Button>
              {IS_DEV && (
                <p className="text-center text-xs text-muted-foreground">
                  Mode pengembangan:{" "}
                  <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">
                    admin
                  </code>{" "}
                  /{" "}
                  <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">
                    admin123
                  </code>
                </p>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  const previewSeed = pAvatarSeed.trim() || pName.trim() || "Pemain Baru";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-4 shadow-2xs sm:flex-row sm:items-center sm:p-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <Settings className="h-3.5 w-3.5 text-primary" />
            <span>
              Login sebagai <strong className="text-foreground">{admin?.name}</strong> (@
              {admin?.username})
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-black tracking-tight sm:text-3xl">
            Panel Admin &amp; Branding Liga
          </h1>
        </div>
      </div>

      {/* Main Admin Tabs */}
      <Tabs value={tab} onValueChange={setTab} className="space-y-5">
        <TabsList className="flex h-auto flex-wrap justify-start gap-1">
          <TabsTrigger value="players" className="gap-1.5 text-xs font-bold">
            <Users className="h-3.5 w-3.5" />
            <span>Pemain ({players.length})</span>
          </TabsTrigger>
          <TabsTrigger value="branding" className="gap-1.5 text-xs font-bold">
            <Palette className="h-3.5 w-3.5" />
            <span>Logo &amp; Warna Tema</span>
          </TabsTrigger>
          <TabsTrigger value="seasons" className="gap-1.5 text-xs font-bold">
            <Trophy className="h-3.5 w-3.5" />
            <span>Musim &amp; Aturan ({seasons.length})</span>
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-1.5 text-xs font-bold">
            <KeyRound className="h-3.5 w-3.5" />
            <span>Keamanan &amp; Reset</span>
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: PLAYERS (Clean Name + Inkfolk Avatar) */}
        <TabsContent value="players">
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="py-5 shadow-2xs lg:col-span-5">
              <CardHeader className="px-5 pb-2">
                <CardTitle className="font-display text-base font-extrabold">
                  {editingPlayerId ? "Edit Pemain" : "Tambah Pemain Baru"}
                </CardTitle>
                <CardDescription className="text-xs">
                  Data pemain kini ringkas dengan avatar ilustrasi dari Inkfolk.
                </CardDescription>
              </CardHeader>

              <CardContent className="px-5">
                <form onSubmit={handleSavePlayer} className="space-y-4">
                  {/* Live Inkfolk Avatar Preview Box */}
                  <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-muted/40 p-3.5">
                    <div className="flex items-center gap-3.5">
                      <PlayerAvatar
                        name={pName || "Pemain"}
                        seed={previewSeed}
                        avatarStyle={pAvatarStyle}
                        size="xl"
                      />
                      <div>
                        <div className="text-sm font-bold">
                          {pName.trim() || "Preview Avatar"}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          Gaya:{" "}
                          <span className="font-semibold capitalize text-foreground">
                            {pAvatarStyle}
                          </span>{" "}
                          (Inkfolk)
                        </div>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={randomizeAvatarSeed}
                      className="shrink-0 text-xs font-bold"
                    >
                      <Dices className="mr-1.5 h-3.5 w-3.5" />
                      Acak Pose
                    </Button>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="player-name">Nama Pemain</Label>
                    <Input
                      id="player-name"
                      value={pName}
                      onChange={(e) => setPName(e.target.value)}
                      placeholder="Contoh: Hendra Setiawan"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Gaya Avatar (Inkfolk)</Label>
                    <div className="grid grid-cols-3 gap-2">
                      {INKFOLK_STYLES.map((st) => {
                        const selected = pAvatarStyle === st.id;
                        return (
                          <button
                            type="button"
                            key={st.id}
                            onClick={() => setPAvatarStyle(st.id)}
                            className={cn(
                              "flex flex-col items-center gap-1.5 rounded-lg border p-2 text-center transition",
                              selected
                                ? "border-primary bg-primary/8 ring-1 ring-primary/30"
                                : "border-border hover:bg-muted/50"
                            )}
                          >
                            <PlayerAvatar
                              name={pName || st.label}
                              seed={previewSeed}
                              avatarStyle={st.id}
                              size="sm"
                            />
                            <span className="text-[11px] font-bold">
                              {st.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex gap-2 pt-1">
                    <Button
                      type="submit"
                      disabled={savingPlayer}
                      className="flex-1 font-bold"
                    >
                      <Plus className="mr-1.5 h-4 w-4" />
                      {editingPlayerId ? "Simpan Perubahan" : "Tambah Pemain"}
                    </Button>
                    {editingPlayerId && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setEditingPlayerId(null);
                          setPName("");
                          setPAvatarSeed("");
                          setPAvatarStyle("folk");
                        }}
                      >
                        Batal
                      </Button>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card className="overflow-hidden py-0 shadow-2xs lg:col-span-7">
              <CardHeader className="border-b border-border px-5 py-4">
                <CardTitle className="font-display text-base font-extrabold">
                  Daftar Semua Pemain ({players.length})
                </CardTitle>
              </CardHeader>
              <div className="divide-y divide-border">
                {players.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <PlayerAvatar
                        name={p.name}
                        seed={p.avatarSeed}
                        avatarStyle={p.avatarStyle}
                        size="md"
                      />
                      <div>
                        <div className="flex items-center gap-2 text-sm font-bold">
                          <span>{p.name}</span>
                          {!p.isActive && (
                            <Badge variant="secondary" className="text-[10px]">
                              Nonaktif
                            </Badge>
                          )}
                        </div>
                        <div className="text-[11px] capitalize text-muted-foreground">
                          Avatar Inkfolk • {p.avatarStyle || "folk"}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs font-semibold"
                        onClick={() => startEditPlayer(p)}
                      >
                        <Edit3 className="mr-1 h-3 w-3" /> Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs font-semibold"
                        onClick={() => togglePlayerActive(p)}
                      >
                        {p.isActive ? "Nonaktifkan" : "Aktifkan"}
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => promptDeletePlayer(p)}
                        title="Hapus Pemain"
                        aria-label={`Hapus ${p.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}

                {players.length === 0 && (
                  <div className="py-10 text-center text-xs text-muted-foreground">
                    Belum ada pemain terdaftar.
                  </div>
                )}
              </div>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 2: BRANDING, LOGO & THEME COLOR (Issue #3) */}
        <TabsContent value="branding">
          <form onSubmit={handleSaveSettings} className="grid gap-6 lg:grid-cols-12">
            {/* Left: Logo & League Identity */}
            <Card className="py-5 shadow-2xs lg:col-span-6">
              <CardHeader className="px-5 pb-2">
                <CardTitle className="font-display text-base font-extrabold">
                  Logo &amp; Identitas Website
                </CardTitle>
                <CardDescription className="text-xs">
                  Pilih gambar logo liga sendiri dan sesuaikan nama serta jadwal
                  rutin yang tampil di header.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4 px-5">
                {/* Logo Uploader & Preview */}
                <div className="space-y-2">
                  <Label>Logo Website</Label>
                  <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-muted/35 p-4">
                    {settingsForm.logoUrl ? (
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-background p-1 shadow-2xs">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={settingsForm.logoUrl}
                          alt="Preview Logo Liga"
                          className="h-full w-full object-contain"
                        />
                      </div>
                    ) : (
                      <DefaultLeagueLogo className="h-16 w-16 rounded-xl" />
                    )}

                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap gap-2">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/svg+xml,image/webp"
                          onChange={handleLogoFileChange}
                          className="hidden"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => fileInputRef.current?.click()}
                          className="text-xs font-bold"
                        >
                          <ImagePlus className="mr-1.5 h-3.5 w-3.5" />
                          Pilih Gambar Logo
                        </Button>

                        {settingsForm.logoUrl && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              setSettingsForm((prev) => ({
                                ...prev,
                                logoUrl: null,
                              }))
                            }
                            className="text-xs font-semibold text-muted-foreground hover:text-destructive"
                          >
                            <RotateCcw className="mr-1 h-3.5 w-3.5" />
                            Pakai Logo Default
                          </Button>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Mendukung PNG, JPG, SVG, atau WebP (otomatis dioptimalkan
                        agar tajam di header).
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="league-name">Nama Liga</Label>
                  <Input
                    id="league-name"
                    value={settingsForm.leagueName}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        leagueName: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="league-subtitle">Subtitle / Tagline</Label>
                  <Input
                    id="league-subtitle"
                    value={settingsForm.subtitle}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        subtitle: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="league-day">Hari Main Rutin</Label>
                    <Input
                      id="league-day"
                      value={settingsForm.playDay}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          playDay: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="league-venue">Lokasi GOR</Label>
                    <Input
                      id="league-venue"
                      value={settingsForm.venue}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          venue: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Right: Theme Color Picker */}
            <Card className="flex flex-col justify-between py-5 shadow-2xs lg:col-span-6">
              <div>
                <CardHeader className="px-5 pb-2">
                  <CardTitle className="font-display text-base font-extrabold">
                    Warna Tema Website
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Pilih preset palet warna olahraga atau tentukan warna hex
                    kustom. Klik salah satu untuk melihat preview langsung.
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-5 px-5">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {THEME_PRESETS.map((preset) => {
                      const isSelected =
                        normalizeHexColor(settingsForm.themeColor) ===
                        normalizeHexColor(preset.color);
                      return (
                        <button
                          type="button"
                          key={preset.id}
                          onClick={() => handleThemeColorSelect(preset.color)}
                          className={cn(
                            "flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition",
                            isSelected
                              ? "border-primary bg-primary/8 ring-1 ring-primary/30"
                              : "border-border hover:bg-muted/50"
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className="h-8 w-8 shrink-0 rounded-lg border border-black/10 shadow-2xs"
                              style={{ backgroundColor: preset.color }}
                            />
                            <div className="min-w-0">
                              <div className="truncate text-xs font-extrabold">
                                {preset.name}
                              </div>
                              <div className="truncate text-[11px] text-muted-foreground">
                                {preset.description}
                              </div>
                            </div>
                          </div>
                          {isSelected && (
                            <Check className="h-4 w-4 shrink-0 text-primary" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Hex Color Picker */}
                  <div className="space-y-2 rounded-xl border border-border bg-muted/35 p-3.5">
                    <Label htmlFor="custom-theme-hex" className="text-xs font-bold">
                      Warna Kustom (Hex)
                    </Label>
                    <div className="flex items-center gap-3">
                      <input
                        id="custom-theme-picker"
                        type="color"
                        aria-label="Pemilih warna tema kustom"
                        value={normalizeHexColor(settingsForm.themeColor)}
                        onChange={(e) => handleThemeColorSelect(e.target.value)}
                        className="h-10 w-12 cursor-pointer rounded-md border border-border bg-background p-1"
                      />
                      <Input
                        id="custom-theme-hex"
                        value={settingsForm.themeColor}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSettingsForm((prev) => ({
                            ...prev,
                            themeColor: val,
                          }));
                          if (/^#[0-9a-fA-F]{6}$/.test(val.trim())) {
                            setPreviewColor(val.trim());
                          }
                        }}
                        placeholder="#37003c"
                        className="font-mono text-xs font-bold uppercase"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleThemeColorSelect(DEFAULT_THEME_COLOR)
                        }
                        className="shrink-0 text-xs"
                      >
                        Default
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </div>

              <div className="px-5 pt-4">
                <Button
                  type="submit"
                  disabled={savingSettings}
                  className="w-full font-bold"
                >
                  <Save className="mr-1.5 h-4 w-4" />
                  {savingSettings
                    ? "Menyimpan..."
                    : "Simpan Logo, Identitas & Tema"}
                </Button>
              </div>
            </Card>
          </form>
        </TabsContent>

        {/* TAB 3: SEASONS */}
        <TabsContent value="seasons">
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="py-5 shadow-2xs lg:col-span-5">
              <CardHeader className="px-5 pb-2">
                <CardTitle className="font-display text-base font-extrabold">
                  Buat Musim Baru
                </CardTitle>
                <CardDescription className="text-xs">
                  Atur format set, bobot poin menang/seri/kalah, poin kehadiran,
                  dan kuota laga per sesi.
                </CardDescription>
              </CardHeader>

              <CardContent className="px-5">
                <form onSubmit={handleCreateSeason} className="space-y-3.5">
                  <div className="space-y-1.5">
                    <Label htmlFor="season-name">Nama Musim</Label>
                    <Input
                      id="season-name"
                      value={sName}
                      onChange={(e) => setSName(e.target.value)}
                      placeholder="Contoh: Musim 2 — Q1 2027"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="season-start">Tanggal Mulai</Label>
                      <Input
                        id="season-start"
                        type="date"
                        value={sStart}
                        onChange={(e) => setSStart(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Format Skor</Label>
                      <Select
                        value={sFormat}
                        onValueChange={(val) =>
                          setSFormat(val as typeof sFormat)
                        }
                      >
                        <SelectTrigger className="w-full text-xs font-semibold">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="TWO_SET_21">
                            2 Set × 21 (Default)
                          </SelectItem>
                          <SelectItem value="ONE_SET_30">1 Set × 30</SelectItem>
                          <SelectItem value="BO3_21">
                            Best of 3 × 21 (BWF)
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <Label className="text-[11px]">Target Poin/Set</Label>
                      <Input
                        type="number"
                        value={sPointsPerSet}
                        onChange={(e) =>
                          setSPointsPerSet(Number(e.target.value))
                        }
                        className="font-mono font-bold"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">Maks Deuce</Label>
                      <Input
                        type="number"
                        value={sMaxPoints}
                        onChange={(e) => setSMaxPoints(Number(e.target.value))}
                        className="font-mono font-bold"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">Kuota Laga/Sesi</Label>
                      <Input
                        type="number"
                        value={sTargetMatches}
                        onChange={(e) =>
                          setSTargetMatches(Number(e.target.value))
                        }
                        className="font-mono font-bold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    <div className="space-y-1">
                      <Label className="text-[11px] text-emerald-700 dark:text-emerald-400">
                        Menang
                      </Label>
                      <Input
                        type="number"
                        value={sWinPts}
                        onChange={(e) => setSWinPts(Number(e.target.value))}
                        className="font-mono font-bold"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">Imbang</Label>
                      <Input
                        type="number"
                        value={sDrawPts}
                        onChange={(e) => setSDrawPts(Number(e.target.value))}
                        className="font-mono font-bold"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] text-rose-700 dark:text-rose-400">
                        Kalah
                      </Label>
                      <Input
                        type="number"
                        value={sLossPts}
                        onChange={(e) => setSLossPts(Number(e.target.value))}
                        className="font-mono font-bold"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] text-sky-700 dark:text-sky-400">
                        Hadir
                      </Label>
                      <Input
                        type="number"
                        value={sAttPts}
                        onChange={(e) => setSAttPts(Number(e.target.value))}
                        className="font-mono font-bold"
                      />
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs font-semibold">
                    <Switch
                      checked={sUseDeuce}
                      onCheckedChange={setSUseDeuce}
                    />
                    <span>Gunakan aturan Deuce (selisih 2 poin)</span>
                  </label>

                  <div className="space-y-1.5">
                    <Label htmlFor="season-desc">Deskripsi (Opsional)</Label>
                    <Textarea
                      id="season-desc"
                      rows={2}
                      value={sDesc}
                      onChange={(e) => setSDesc(e.target.value)}
                    />
                  </div>

                  <Button type="submit" className="w-full font-bold">
                    <Plus className="mr-1.5 h-4 w-4" />
                    Buat &amp; Aktifkan Musim Baru
                  </Button>
                </form>
              </CardContent>
            </Card>

            <div className="space-y-3 lg:col-span-7">
              {seasons.map((s) => (
                <Card
                  key={s.id}
                  className={cn(
                    "py-4 shadow-2xs",
                    s.isActive && "border-primary/50"
                  )}
                >
                  <CardContent className="flex flex-wrap items-start justify-between gap-3 px-5">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-base font-extrabold">
                          {s.name}
                        </h3>
                        {s.isActive && (
                          <Badge className="text-[10px] font-bold uppercase">
                            Musim Aktif
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatScoringLabel(s.scoringFormat, s.pointsPerSet)} •
                        Menang +{s.winPoints}, Seri +{s.drawPoints}, Kalah{" "}
                        {s.lossPoints}, Hadir +{s.attendancePoints} • Kuota{" "}
                        {s.targetMatchesPerDay} laga/sesi
                      </p>
                      <p className="mt-1 font-mono text-xs text-muted-foreground">
                        {s._count?.matchdays ?? 0} Matchday •{" "}
                        {s._count?.matches ?? 0} Pertandingan
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {!s.isActive && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => activateSeason(s.id)}
                          className="text-xs font-bold"
                        >
                          Jadikan Aktif
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => promptDeleteSeason(s)}
                        title="Hapus Musim"
                        aria-label={`Hapus ${s.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* TAB 4: SECURITY & RESET */}
        <TabsContent value="security">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="py-5 shadow-2xs">
              <CardHeader className="px-5 pb-2">
                <CardTitle className="flex items-center gap-2 font-display text-base font-extrabold">
                  <KeyRound className="h-4 w-4 text-primary" />
                  Ganti Password Admin
                </CardTitle>
              </CardHeader>
              <CardContent className="px-5">
                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="cur-pass">Password Saat Ini</Label>
                    <Input
                      id="cur-pass"
                      type="password"
                      value={curPass}
                      onChange={(e) => setCurPass(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="new-pass">
                      Password Baru (minimal 6 karakter)
                    </Label>
                    <Input
                      id="new-pass"
                      type="password"
                      minLength={6}
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" className="font-bold">
                    Perbarui Password
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="border-destructive/30 py-5 shadow-2xs">
              <CardHeader className="px-5 pb-2">
                <CardTitle className="flex items-center gap-2 font-display text-base font-extrabold text-destructive">
                  <AlertTriangle className="h-4 w-4" />
                  Reset Data Contoh / Mulai Bersih
                </CardTitle>
                <CardDescription className="text-xs">
                  Bersihkan data contoh untuk mulai memakai sistem pada liga
                  sesungguhnya tanpa menghapus akun Admin maupun logo/tema.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 px-5">
                <button
                  type="button"
                  onClick={() => promptResetData("clear_matches")}
                  className="w-full rounded-xl border border-amber-500/40 bg-amber-500/8 px-4 py-3 text-left transition hover:bg-amber-500/15"
                >
                  <div className="text-sm font-extrabold text-amber-800 dark:text-amber-300">
                    Hapus Semua Matchday &amp; Skor Saja
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Daftar pemain &amp; pengaturan musim tetap dipertahankan.
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => promptResetData("clear_all_data")}
                  className="w-full rounded-xl border border-destructive/40 bg-destructive/8 px-4 py-3 text-left transition hover:bg-destructive/15"
                >
                  <div className="text-sm font-extrabold text-destructive">
                    Kosongkan Semua Data (Start Fresh)
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Menghapus semua pemain, musim, matchday &amp; pertandingan.
                  </div>
                </button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Reusable Destructive Confirmation AlertDialog */}
      <AlertDialog
        open={Boolean(confirmState)}
        onOpenChange={(open) => {
          if (!open) setConfirmState(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmState?.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmState?.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                const fn = confirmState?.onConfirm;
                setConfirmState(null);
                if (fn) await fn();
              }}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {confirmState?.actionLabel || "Konfirmasi"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
