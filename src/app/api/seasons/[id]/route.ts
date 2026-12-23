import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { apiError, handleRouteError } from "@/lib/api";

const updateSeasonSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  description: z.string().max(400).optional().nullable(),
  startDate: z.string().optional(),
  endDate: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
  scoringFormat: z.enum(["TWO_SET_21", "ONE_SET_30", "BO3_21"]).optional(),
  pointsPerSet: z.number().int().min(11).max(30).optional(),
  maxPointsPerSet: z.number().int().min(15).max(40).optional(),
  useDeuce: z.boolean().optional(),
  winPoints: z.number().int().min(0).max(10).optional(),
  drawPoints: z.number().int().min(0).max(10).optional(),
  lossPoints: z.number().int().min(0).max(10).optional(),
  attendancePoints: z.number().int().min(0).max(10).optional(),
  targetMatchesPerDay: z.number().int().min(1).max(10).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateSeasonSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(parsed.error.errors[0]?.message || "Input tidak valid", 400);
    }

    if (parsed.data.isActive) {
      await prisma.season.updateMany({
        where: { id: { not: id } },
        data: { isActive: false },
      });
    }

    const updated = await prisma.season.update({
      where: { id },
      data: {
        ...parsed.data,
        startDate: parsed.data.startDate
          ? new Date(parsed.data.startDate)
          : undefined,
        endDate:
          parsed.data.endDate !== undefined
            ? parsed.data.endDate
              ? new Date(parsed.data.endDate)
              : null
            : undefined,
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
    await prisma.season.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
