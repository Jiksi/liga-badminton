import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { apiError, handleRouteError } from "@/lib/api";
import { computeMatchResult, type ScoringFormat } from "@/lib/scoring";

const createMatchSchema = z.object({
  matchdayId: z.string().min(1),
  court: z.string().max(40).optional().nullable(),
  scoringFormat: z.enum(["TWO_SET_21", "ONE_SET_30", "BO3_21"]).optional(),
  isOfficial: z.boolean().optional().default(true),
  status: z
    .enum(["SCHEDULED", "LIVE", "COMPLETED"])
    .optional()
    .default("SCHEDULED"),
  teamAPlayer1Id: z.string().min(1),
  teamAPlayer2Id: z.string().min(1),
  teamBPlayer1Id: z.string().min(1),
  teamBPlayer2Id: z.string().min(1),
  set1A: z.number().int().min(0).max(50).optional().nullable(),
  set1B: z.number().int().min(0).max(50).optional().nullable(),
  set2A: z.number().int().min(0).max(50).optional().nullable(),
  set2B: z.number().int().min(0).max(50).optional().nullable(),
  set3A: z.number().int().min(0).max(50).optional().nullable(),
  set3B: z.number().int().min(0).max(50).optional().nullable(),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const matchdayId = searchParams.get("matchdayId");
    const seasonId = searchParams.get("seasonId");

    const matches = await prisma.match.findMany({
      where: {
        ...(matchdayId ? { matchdayId } : {}),
        ...(seasonId ? { seasonId } : {}),
      },
      orderBy: [{ matchOrder: "asc" }, { createdAt: "desc" }],
      include: {
        season: true,
        matchday: true,
        teamAPlayer1: true,
        teamAPlayer2: true,
        teamBPlayer1: true,
        teamBPlayer2: true,
      },
    });
    return NextResponse.json(matches);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = createMatchSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(parsed.error.errors[0]?.message || "Input tidak valid", 400);
    }

    const d = parsed.data;
    const fourPlayers = [
      d.teamAPlayer1Id,
      d.teamAPlayer2Id,
      d.teamBPlayer1Id,
      d.teamBPlayer2Id,
    ];
    if (new Set(fourPlayers).size !== 4) {
      return apiError(
        "Keempat pemain dalam pertandingan ganda harus berbeda.",
        400
      );
    }

    const matchday = await prisma.matchday.findUnique({
      where: { id: d.matchdayId },
      include: { season: true, _count: { select: { matches: true } } },
    });
    if (!matchday) return apiError("Matchday tidak ditemukan", 404);

    const scoringFormat = (d.scoringFormat ??
      matchday.season.scoringFormat) as ScoringFormat;

    const computed = computeMatchResult({
      scoringFormat,
      set1A: d.set1A,
      set1B: d.set1B,
      set2A: d.set2A,
      set2B: d.set2B,
      set3A: d.set3A,
      set3B: d.set3B,
    });

    const finalStatus =
      d.status === "COMPLETED" || computed.isComplete ? "COMPLETED" : d.status;

    // Ensure all 4 players are checked in for this matchday automatically!
    for (const playerId of fourPlayers) {
      await prisma.attendance.upsert({
        where: {
          matchdayId_playerId: {
            matchdayId: matchday.id,
            playerId,
          },
        },
        update: {},
        create: {
          matchdayId: matchday.id,
          playerId,
        },
      });
    }

    const created = await prisma.match.create({
      data: {
        seasonId: matchday.seasonId,
        matchdayId: matchday.id,
        court: d.court || "Lapangan 1",
        matchOrder: matchday._count.matches + 1,
        scoringFormat,
        isOfficial: d.isOfficial,
        status: finalStatus,
        teamAPlayer1Id: d.teamAPlayer1Id,
        teamAPlayer2Id: d.teamAPlayer2Id,
        teamBPlayer1Id: d.teamBPlayer1Id,
        teamBPlayer2Id: d.teamBPlayer2Id,
        set1A: d.set1A ?? null,
        set1B: d.set1B ?? null,
        set2A: d.set2A ?? null,
        set2B: d.set2B ?? null,
        set3A: d.set3A ?? null,
        set3B: d.set3B ?? null,
        setsWonA: computed.setsWonA,
        setsWonB: computed.setsWonB,
        totalPointsA: computed.totalPointsA,
        totalPointsB: computed.totalPointsB,
        winner: finalStatus === "COMPLETED" ? computed.winner : null,
        playedAt: finalStatus === "COMPLETED" ? new Date() : null,
      },
      include: {
        teamAPlayer1: true,
        teamAPlayer2: true,
        teamBPlayer1: true,
        teamBPlayer2: true,
        matchday: true,
        season: true,
      },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
