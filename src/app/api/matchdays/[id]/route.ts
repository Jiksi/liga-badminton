import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { apiError, handleRouteError } from "@/lib/api";

const updateMatchdaySchema = z.object({
  title: z.string().min(2).max(100).optional(),
  date: z.string().optional(),
  venue: z.string().max(120).optional().nullable(),
  status: z.enum(["SCHEDULED", "LIVE", "COMPLETED"]).optional(),
  notes: z.string().max(500).optional().nullable(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const matchday = await prisma.matchday.findUnique({
      where: { id },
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

    if (!matchday) {
      return apiError("Matchday tidak ditemukan", 404);
    }

    return NextResponse.json(matchday);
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
    const body = await req.json();
    const parsed = updateMatchdaySchema.safeParse(body);
    if (!parsed.success) {
      return apiError(parsed.error.errors[0]?.message || "Input tidak valid", 400);
    }

    const updated = await prisma.matchday.update({
      where: { id },
      data: {
        ...parsed.data,
        date: parsed.data.date ? new Date(parsed.data.date) : undefined,
      },
      include: {
        season: true,
        attendances: { include: { player: true } },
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
    await prisma.matchday.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
