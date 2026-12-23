import { NextResponse } from "next/server";

export function apiError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function handleRouteError(err: unknown) {
  if (err instanceof Error && err.message === "UNAUTHORIZED") {
    return apiError("Akses ditolak. Silakan login sebagai Admin.", 401);
  }
  console.error("API Error:", err);
  return apiError(
    err instanceof Error ? err.message : "Terjadi kesalahan pada server.",
    500
  );
}
