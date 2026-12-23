import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { apiError, handleRouteError } from "@/lib/api";

const createSeasonSchema = z.object({
  name: z.string().min(2, "Nama musim minimal 2 karakter").max(80),
  description: z.string().max(400).optional().nullable(),
  startDate: z.string().min(1),
  endDate: z.string().optional().nullable(),
  isActive: z.boolean().optional().default(true),
  scoringFormat: z
    .enum(["TWO_SET_21", "ONE_SET_30", "BO3_21"])
    .optional()
    .default("TWO_SET_21"),
  pointsPerSet: z.number().int().min(11).max(30).optional().default(21),
  maxPointsPerSet: z.number().int().min(15).max(40).optional().default(30),
  useDeuce: z.boolean().optional().default(true),
  winPoints: z.number().int().min(0).max(10).optional().default(2),
  drawPoints: z.number().int().min(0).max(10).optional().default(1),
  lossPoints: z.number().int().min(0).max(10).optional().default(0),
  attendancePoints: z.number().int().min(0).max(10).optional().default(1),
  targetMatchesPerDay: z.number().int().min(1).max(10).optional().default(2),
});

export async function GET() {
  try {
    const seasons = await prisma.season.findMany({
      orderBy: [{ isActive: "desc" }, { startDate: "desc" }],
      include: {
        _count: { select: { matchdays: true, matches: true } },
      },
    });
    return NextResponse.json(seasons);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = createSeasonSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(parsed.error.errors[0]?.message || "Input tidak valid", 400);
    }

    if (parsed.data.isActive) {
      await prisma.season.updateMany({ data: { isActive: false } });
    }

    const created = await prisma.season.create({
      data: {
        ...parsed.data,
        startDate: new Date(parsed.data.startDate),
        endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : null,
      },
    });
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
