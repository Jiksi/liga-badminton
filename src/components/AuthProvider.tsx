"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface AdminUserInfo {
  userId: string;
  username: string;
  name: string;
}

interface AuthContextValue {
  admin: AdminUserInfo | null;
  isAdmin: boolean;
  loading: boolean;
  refreshAuth: () => Promise<void>;
  openLoginModal: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  admin: null,
  isAdmin: false,
  loading: true,
  refreshAuth: async () => {},
  openLoginModal: () => {},
  logout: async () => {},
});

const IS_DEV = process.env.NODE_ENV !== "production";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<AdminUserInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) {
        setAdmin(null);
        return;
      }
      const data = await res.json();
      setAdmin(data.authenticated ? data.admin : null);
    } catch {
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setAdmin(null);
    toast.info("Keluar dari mode Admin");
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Username atau password salah");
        return;
      }
      setAdmin(data.admin);
      setPassword("");
      setModalOpen(false);
      toast.success(`Selamat datang, ${data.admin.name}`);
    } catch {
      setError("Koneksi ke server gagal");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        admin,
        isAdmin: Boolean(admin),
        loading,
        refreshAuth,
        openLoginModal: () => {
          setError("");
          setModalOpen(true);
        },
        logout,
      }}
    >
      {children}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mb-1 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="font-display text-lg font-extrabold">
                  Login Admin Panitia
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Masuk untuk kelola matchday, skor, pemain, dan identitas liga.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={handleLogin} className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <Label htmlFor="admin-username">Username</Label>
              <Input
                id="admin-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-password">Password</Label>
              <Input
                id="admin-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password admin"
                required
                autoFocus
              />
            </div>

            {error && (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full font-bold" disabled={submitting}>
              <Lock className="mr-1.5 h-4 w-4" />
              {submitting ? "Memverifikasi..." : "Masuk sebagai Admin"}
            </Button>

            {IS_DEV && (
              <p className="text-center text-xs text-muted-foreground">
                Mode pengembangan: <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">admin</code> /{" "}
                <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">admin123</code>
              </p>
            )}
          </form>
        </DialogContent>
      </Dialog>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
