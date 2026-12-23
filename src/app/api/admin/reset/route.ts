import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleRouteError } from "@/lib/api";

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json().catch(() => ({}));
    const mode = body?.mode === "clear_matches" ? "clear_matches" : "clear_all_data";

    if (mode === "clear_matches") {
      await prisma.$transaction([
        prisma.match.deleteMany(),
        prisma.attendance.deleteMany(),
        prisma.matchday.deleteMany(),
      ]);
      return NextResponse.json({
        success: true,
        message: "Semua Matchday, kehadiran, dan pertandingan berhasil dihapus. Daftar pemain & musim tetap dipertahankan.",
      });
    }

    await prisma.$transaction([
      prisma.match.deleteMany(),
      prisma.attendance.deleteMany(),
      prisma.matchday.deleteMany(),
      prisma.season.deleteMany(),
      prisma.player.deleteMany(),
    ]);

    return NextResponse.json({
      success: true,
      message: "Semua data contoh (musim, pemain, matchday, pertandingan) berhasil dikosongkan. Akun Admin & pengaturan liga tetap tersimpan.",
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
