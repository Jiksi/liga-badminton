import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { apiError, handleRouteError } from "@/lib/api";

const createMatchdaySchema = z.object({
  seasonId: z.string().min(1),
  title: z.string().min(2, "Judul matchday minimal 2 karakter").max(100),
  date: z.string().min(1),
  venue: z.string().max(120).optional().nullable(),
  status: z
    .enum(["SCHEDULED", "LIVE", "COMPLETED"])
    .optional()
    .default("SCHEDULED"),
  notes: z.string().max(500).optional().nullable(),
  attendeeIds: z.array(z.string()).optional().default([]),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const seasonId = searchParams.get("seasonId");

    let targetSeasonId = seasonId;
    if (!targetSeasonId) {
      const active = await prisma.season.findFirst({
        orderBy: [{ isActive: "desc" }, { startDate: "desc" }],
      });
      targetSeasonId = active?.id ?? null;
    }

    const matchdays = await prisma.matchday.findMany({
      where: targetSeasonId ? { seasonId: targetSeasonId } : undefined,
      orderBy: { date: "desc" },
      include: {
        season: true,
        attendances: {
          include: { player: true },
          orderBy: { player: { name: "asc" } },
        },
        matches: {
          orderBy: { matchOrder: "asc" },
          include: {
            teamAPlayer1: true,
            teamAPlayer2: true,
            teamBPlayer1: true,
            teamBPlayer2: true,
          },
        },
      },
    });

    return NextResponse.json(matchdays);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = createMatchdaySchema.safeParse(body);
    if (!parsed.success) {
      return apiError(parsed.error.errors[0]?.message || "Input tidak valid", 400);
    }

    const { attendeeIds, ...rest } = parsed.data;

    const created = await prisma.matchday.create({
      data: {
        ...rest,
        date: new Date(rest.date),
        attendances:
          attendeeIds.length > 0
            ? {
                create: Array.from(new Set(attendeeIds)).map((playerId) => ({
                  playerId,
                })),
              }
            : undefined,
      },
      include: {
        season: true,
        attendances: { include: { player: true } },
        matches: {
          include: {
            teamAPlayer1: true,
            teamAPlayer2: true,
            teamBPlayer1: true,
            teamBPlayer2: true,
          },
        },
      },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
