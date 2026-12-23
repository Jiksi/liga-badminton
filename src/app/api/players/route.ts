import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { apiError, handleRouteError } from "@/lib/api";

const createPlayerSchema = z.object({
  name: z.string().min(2, "Nama pemain minimal 2 karakter").max(60),
  nickname: z.string().min(1, "Nama panggilan wajib diisi").max(24),
  department: z.string().min(1, "Divisi wajib diisi").max(40),
  avatarColor: z.string().min(4).max(20).optional().default("#10b981"),
  playStyle: z.string().max(40).optional().nullable(),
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
      data: parsed.data,
    });
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
