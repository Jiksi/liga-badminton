import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

export const AUTH_COOKIE_NAME = "liga_admin_session";

function getSecretKey() {
  const secret =
    process.env.AUTH_SECRET || "liga-badminton-kantor-fallback-secret-2026";
  return new TextEncoder().encode(secret);
}

export interface AdminSessionPayload {
  userId: string;
  username: string;
  name: string;
}

export async function createAdminToken(payload: AdminSessionPayload) {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifyAdminToken(
  token: string
): Promise<AdminSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.userId === "string" &&
      typeof payload.username === "string" &&
      typeof payload.name === "string"
    ) {
      return {
        userId: payload.userId,
        username: payload.username,
        name: payload.name,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}

export async function requireAdmin(): Promise<AdminSessionPayload> {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}

export async function authenticateAdmin(username: string, password: string) {
  const admin = await prisma.adminUser.findUnique({
    where: { username: username.trim().toLowerCase() },
  });
  if (!admin) return null;
  const valid = await bcrypt.compare(password, admin.passwordHash);
  if (!valid) return null;
  return {
    userId: admin.id,
    username: admin.username,
    name: admin.name,
  };
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}
