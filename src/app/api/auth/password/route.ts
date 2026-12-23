import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireAdmin } from "@/lib/auth";
import { apiError, handleRouteError } from "@/lib/api";

const passwordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6, "Password baru minimal 6 karakter"),
});

export async function PUT(req: Request) {
  try {
    const session = await requireAdmin();
    const body = await req.json();
    const parsed = passwordSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(parsed.error.errors[0]?.message || "Input tidak valid", 400);
    }

    const user = await prisma.adminUser.findUnique({
      where: { id: session.userId },
    });
    if (!user) return apiError("Akun admin tidak ditemukan", 404);

    const valid = await bcrypt.compare(
      parsed.data.currentPassword,
      user.passwordHash
    );
    if (!valid) {
      return apiError("Password saat ini tidak sesuai", 400);
    }

    const passwordHash = await hashPassword(parsed.data.newPassword);
    await prisma.adminUser.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
