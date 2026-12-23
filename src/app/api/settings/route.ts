import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { apiError, handleRouteError } from "@/lib/api";
import { DEFAULT_THEME_COLOR, normalizeHexColor } from "@/lib/themes";

const settingsSchema = z.object({
  leagueName: z.string().trim().min(2, "Nama liga minimal 2 karakter").max(80),
  subtitle: z.string().trim().max(120).optional().default(""),
  venue: z.string().trim().max(120).optional().default(""),
  playDay: z.string().trim().min(2).max(30).optional().default("Rabu"),
  logoUrl: z
    .string()
    .max(1_500_000, "Ukuran gambar logo terlalu besar (maks ~1 MB)")
    .refine(
      (val) =>
        val === "" ||
        val.startsWith("data:image/") ||
        val.startsWith("https://") ||
        val.startsWith("/"),
      "Format sumber gambar logo tidak valid"
    )
    .nullable()
    .optional(),
  themeColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Format warna harus hex #RRGGBB")
    .optional()
    .default(DEFAULT_THEME_COLOR),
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
        themeColor: DEFAULT_THEME_COLOR,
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

    const payload = {
      leagueName: parsed.data.leagueName,
      subtitle: parsed.data.subtitle,
      venue: parsed.data.venue,
      playDay: parsed.data.playDay,
      logoUrl:
        parsed.data.logoUrl === undefined
          ? undefined
          : parsed.data.logoUrl?.trim() || null,
      themeColor: normalizeHexColor(parsed.data.themeColor),
    };

    const updated = await prisma.leagueSetting.upsert({
      where: { id: 1 },
      update: payload,
      create: {
        id: 1,
        leagueName: payload.leagueName,
        subtitle: payload.subtitle,
        venue: payload.venue,
        playDay: payload.playDay,
        logoUrl: payload.logoUrl ?? null,
        themeColor: payload.themeColor,
      },
    });
    return NextResponse.json(updated);
  } catch (err) {
    return handleRouteError(err);
  }
}
