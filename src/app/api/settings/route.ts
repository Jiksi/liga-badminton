import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { apiError, handleRouteError } from "@/lib/api";

const settingsSchema = z.object({
  leagueName: z.string().min(2, "Nama liga minimal 2 karakter").max(80),
  subtitle: z.string().max(120).optional().default(""),
  venue: z.string().max(120).optional().default(""),
  playDay: z.string().min(2).max(30).optional().default("Rabu"),
});

export async function GET() {
  try {
    const settings = await prisma.leagueSetting.upsert({
      where: { id: 1 },
      update: {},
      create: {
        id: 1,
        leagueName: "Liga Badminton Kantor",
        subtitle: "Rabu Rutin • 2 Set × 21 Poin • Ganda Fleksibel",
        venue: "GOR Badminton Kantor",
        playDay: "Rabu",
      },
    });
    return NextResponse.json(settings);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PUT(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(parsed.error.errors[0]?.message || "Input tidak valid", 400);
    }

    const updated = await prisma.leagueSetting.upsert({
      where: { id: 1 },
      update: parsed.data,
      create: { id: 1, ...parsed.data },
    });
    return NextResponse.json(updated);
  } catch (err) {
    return handleRouteError(err);
  }
}
