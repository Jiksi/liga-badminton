import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { apiError, handleRouteError } from "@/lib/api";

const INK_STYLES = ["folk", "studio", "clay", "doodle", "pop", "ink"] as const;

const createPlayerSchema = z.object({
  name: z.string().trim().min(2, "Nama pemain minimal 2 karakter").max(60),
  avatarSeed: z.string().trim().max(120).optional().default(""),
  avatarStyle: z.enum(INK_STYLES).optional().default("folk"),
  isActive: z.boolean().optional().default(true),
});

export async function GET() {
  try {
    const players = await prisma.player.findMany({
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    });
    return NextResponse.json(players);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = createPlayerSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(parsed.error.errors[0]?.message || "Input tidak valid", 400);
    }

    const created = await prisma.player.create({
      data: {
        name: parsed.data.name,
        avatarSeed: parsed.data.avatarSeed || parsed.data.name,
        avatarStyle: parsed.data.avatarStyle,
        isActive: parsed.data.isActive,
      },
    });
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
