import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { apiError, handleRouteError } from "@/lib/api";

const attendanceSchema = z.object({
  playerIds: z.array(z.string()),
});

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id: matchdayId } = await context.params;
    const body = await req.json();
    const parsed = attendanceSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("Daftar pemain tidak valid", 400);
    }

    const uniqueIds = Array.from(new Set(parsed.data.playerIds));

    await prisma.$transaction(async (tx) => {
      await tx.attendance.deleteMany({
        where: {
          matchdayId,
          playerId: { notIn: uniqueIds },
        },
      });

      const existing = await tx.attendance.findMany({
        where: { matchdayId },
        select: { playerId: true },
      });
      const existingSet = new Set(existing.map((e) => e.playerId));
      const toCreate = uniqueIds.filter((pid) => !existingSet.has(pid));

      for (const playerId of toCreate) {
        await tx.attendance.create({
          data: { matchdayId, playerId },
        });
      }
    });

    const updated = await prisma.attendance.findMany({
      where: { matchdayId },
      include: { player: true },
      orderBy: { player: { name: "asc" } },
    });

    return NextResponse.json(updated);
  } catch (err) {
    return handleRouteError(err);
  }
}
