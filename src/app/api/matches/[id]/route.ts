import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { apiError, handleRouteError } from "@/lib/api";
import { computeMatchResult, type ScoringFormat } from "@/lib/scoring";

const updateMatchSchema = z.object({
  court: z.string().max(40).optional().nullable(),
  scoringFormat: z.enum(["TWO_SET_21", "ONE_SET_30", "BO3_21"]).optional(),
  isOfficial: z.boolean().optional(),
  status: z.enum(["SCHEDULED", "LIVE", "COMPLETED"]).optional(),
  teamAPlayer1Id: z.string().optional(),
  teamAPlayer2Id: z.string().optional(),
  teamBPlayer1Id: z.string().optional(),
  teamBPlayer2Id: z.string().optional(),
  set1A: z.number().int().min(0).max(50).optional().nullable(),
  set1B: z.number().int().min(0).max(50).optional().nullable(),
  set2A: z.number().int().min(0).max(50).optional().nullable(),
  set2B: z.number().int().min(0).max(50).optional().nullable(),
  set3A: z.number().int().min(0).max(50).optional().nullable(),
  set3B: z.number().int().min(0).max(50).optional().nullable(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const match = await prisma.match.findUnique({
      where: { id },
      include: {
        season: true,
        matchday: true,
        teamAPlayer1: true,
        teamAPlayer2: true,
        teamBPlayer1: true,
        teamBPlayer2: true,
      },
    });
    if (!match) return apiError("Pertandingan tidak ditemukan", 404);
    return NextResponse.json(match);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const existing = await prisma.match.findUnique({ where: { id } });
    if (!existing) return apiError("Pertandingan tidak ditemukan", 404);

    const body = await req.json();
    const parsed = updateMatchSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(parsed.error.errors[0]?.message || "Input tidak valid", 400);
    }

    const d = parsed.data;
    const teamA1 = d.teamAPlayer1Id ?? existing.teamAPlayer1Id;
    const teamA2 = d.teamAPlayer2Id ?? existing.teamAPlayer2Id;
    const teamB1 = d.teamBPlayer1Id ?? existing.teamBPlayer1Id;
    const teamB2 = d.teamBPlayer2Id ?? existing.teamBPlayer2Id;
    if (new Set([teamA1, teamA2, teamB1, teamB2]).size !== 4) {
      return apiError("Keempat pemain dalam pertandingan ganda harus berbeda.", 400);
    }

    const scoringFormat = (d.scoringFormat ??
      existing.scoringFormat) as ScoringFormat;

    const set1A = d.set1A !== undefined ? d.set1A : existing.set1A;
    const set1B = d.set1B !== undefined ? d.set1B : existing.set1B;
    const set2A = d.set2A !== undefined ? d.set2A : existing.set2A;
    const set2B = d.set2B !== undefined ? d.set2B : existing.set2B;
    const set3A = d.set3A !== undefined ? d.set3A : existing.set3A;
    const set3B = d.set3B !== undefined ? d.set3B : existing.set3B;

    const computed = computeMatchResult({
      scoringFormat,
      set1A,
      set1B,
      set2A,
      set2B,
      set3A,
      set3B,
    });

    const nextStatus =
      d.status ?? (computed.isComplete ? "COMPLETED" : existing.status);

    const updated = await prisma.match.update({
      where: { id },
      data: {
        court: d.court !== undefined ? d.court : undefined,
        scoringFormat,
        isOfficial: d.isOfficial,
        status: nextStatus,
        teamAPlayer1Id: teamA1,
        teamAPlayer2Id: teamA2,
        teamBPlayer1Id: teamB1,
        teamBPlayer2Id: teamB2,
        set1A,
        set1B,
        set2A,
        set2B,
        set3A,
        set3B,
        setsWonA: computed.setsWonA,
        setsWonB: computed.setsWonB,
        totalPointsA: computed.totalPointsA,
        totalPointsB: computed.totalPointsB,
        winner: nextStatus === "COMPLETED" ? computed.winner : null,
        playedAt:
          nextStatus === "COMPLETED"
            ? existing.playedAt ?? new Date()
            : existing.playedAt,
      },
      include: {
        season: true,
        matchday: true,
        teamAPlayer1: true,
        teamAPlayer2: true,
        teamBPlayer1: true,
        teamBPlayer2: true,
      },
    });

    return NextResponse.json(updated);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    await prisma.match.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
