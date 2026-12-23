import React from "react";
import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import fs from "fs/promises";
import path from "path";
import { getLeagueSettings, getSettingsVersion } from "@/lib/league-settings";
import { getReadableForeground, normalizeHexColor } from "@/lib/themes";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ALLOWED_SIZES = new Set([64, 180, 192, 512]);
type IconPurpose = "any" | "maskable" | "apple";

function parseSize(raw: string | null): number {
  const parsed = Number(raw);
  if (Number.isInteger(parsed) && ALLOWED_SIZES.has(parsed)) {
    return parsed;
  }
  return 192;
}

function parsePurpose(raw: string | null): IconPurpose {
  if (raw === "maskable" || raw === "apple") return raw;
  return "any";
}

function darkenHex(hex: string, factor = 0.72): string {
  const clean = normalizeHexColor(hex).slice(1);
  const r = Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor));
  const g = Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor));
  const b = Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor));
  return `#${[r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}

async function resolveLogoDataUri(logoUrl: string): Promise<string | null> {
  const trimmed = logoUrl.trim();
  if (!trimmed) return null;

  // 1. Inline data URI
  if (trimmed.startsWith("data:image/")) {
    const commaIdx = trimmed.indexOf(",");
    if (commaIdx === -1) return null;
    const header = trimmed.slice(0, commaIdx).toLowerCase();
    const payload = trimmed.slice(commaIdx + 1);

    if (header.startsWith("data:image/svg+xml")) {
      if (header.includes(";base64")) {
        return trimmed;
      }
      try {
        const decoded = decodeURIComponent(payload);
        return `data:image/svg+xml;base64,${Buffer.from(decoded, "utf8").toString("base64")}`;
      } catch {
        return `data:image/svg+xml;base64,${Buffer.from(payload, "utf8").toString("base64")}`;
      }
    }

    if (
      header.startsWith("data:image/png") ||
      header.startsWith("data:image/jpeg") ||
      header.startsWith("data:image/jpg") ||
      header.startsWith("data:image/gif")
    ) {
      return trimmed;
    }
    return null;
  }

  // 2. Local public file path (e.g. /custom-logo.png)
  if (trimmed.startsWith("/")) {
    try {
      const publicDir = path.resolve(process.cwd(), "public");
      const cleanRel = trimmed.split("?")[0].replace(/^\/+/, "");
      const resolved = path.resolve(publicDir, cleanRel);
      if (!resolved.startsWith(publicDir + path.sep)) return null;
      const buf = await fs.readFile(resolved);
      const ext = path.extname(resolved).toLowerCase();
      const mimeMap: Record<string, string> = {
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".gif": "image/gif",
        ".svg": "image/svg+xml",
      };
      const mime = mimeMap[ext];
      if (!mime) return null;
      return `data:${mime};base64,${buf.toString("base64")}`;
    } catch {
      return null;
    }
  }

  // 3. Remote HTTPS logo URL
  if (trimmed.startsWith("https://")) {
    try {
      const res = await fetch(trimmed, {
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) return null;
      const contentType = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
      if (!contentType.startsWith("image/") || contentType === "image/webp") {
        return null;
      }
      const arrayBuf = await res.arrayBuffer();
      if (arrayBuf.byteLength > 2 * 1024 * 1024) return null;
      const buf = Buffer.from(arrayBuf);
      return `data:${contentType};base64,${buf.toString("base64")}`;
    } catch {
      return null;
    }
  }

  return null;
}

async function renderCustomLogoPng(
  logoDataUri: string,
  size: number,
  purpose: IconPurpose
): Promise<ArrayBuffer> {
  const isFullBleed = purpose === "maskable" || purpose === "apple";
  const padding =
    purpose === "maskable"
      ? Math.round(size * 0.16)
      : purpose === "apple"
        ? Math.round(size * 0.1)
        : Math.round(size * 0.08);
  const borderRadius = isFullBleed ? 0 : Math.round(size * 0.22);

  const imgRes = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#ffffff",
          borderRadius,
          padding,
          overflow: "hidden",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoDataUri}
          alt="Logo Liga"
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
          }}
        />
      </div>
    ),
    { width: size, height: size }
  );

  return imgRes.arrayBuffer();
}

async function renderDefaultThemedPng(
  themeColor: string,
  size: number,
  purpose: IconPurpose
): Promise<ArrayBuffer> {
  const baseColor = normalizeHexColor(themeColor);
  const darkColor = darkenHex(baseColor, 0.72);
  const fgColor = getReadableForeground(baseColor);
  const ringColor =
    fgColor === "#ffffff"
      ? "rgba(255, 255, 255, 0.18)"
      : "rgba(9, 9, 11, 0.16)";
  const isFullBleed = purpose === "maskable" || purpose === "apple";
  const borderRadius = isFullBleed ? 0 : Math.round(size * 0.22);
  const ringSize = Math.round(size * (purpose === "maskable" ? 0.68 : 0.76));
  const svgSize = Math.round(size * (purpose === "maskable" ? 0.44 : 0.52));

  const imgRes = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: `linear-gradient(145deg, ${baseColor} 0%, ${darkColor} 100%)`,
          borderRadius,
        }}
      >
        <div
          style={{
            width: ringSize,
            height: ringSize,
            borderRadius: "50%",
            border: `${Math.max(2, Math.round(size * 0.014))}px solid ${ringColor}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg
            width={svgSize}
            height={svgSize}
            viewBox="0 0 24 24"
            fill="none"
            stroke={fgColor}
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 19c2.2 0 4-1.8 4-4v-1H8v1c0 2.2 1.8 4 4 4Z" />
            <path d="M8 14 5 5l4.5 2L12 3l2.5 4L19 5l-3 9" />
            <path d="M10 14 9 7" />
            <path d="M14 14l1-7" />
          </svg>
        </div>
      </div>
    ),
    { width: size, height: size }
  );

  return imgRes.arrayBuffer();
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const size = parseSize(searchParams.get("size"));
  const purpose = parsePurpose(searchParams.get("purpose"));
  const requestedVersion = searchParams.get("v");

  const settings = await getLeagueSettings();
  const currentVersion = getSettingsVersion(settings);

  let pngBytes: ArrayBuffer | null = null;

  if (settings.logoUrl) {
    const resolvedLogo = await resolveLogoDataUri(settings.logoUrl);
    if (resolvedLogo) {
      try {
        pngBytes = await renderCustomLogoPng(resolvedLogo, size, purpose);
      } catch {
        pngBytes = null;
      }
    }
  }

  if (!pngBytes) {
    pngBytes = await renderDefaultThemedPng(settings.themeColor, size, purpose);
  }

  const isVersionedMatch =
    Boolean(requestedVersion) && requestedVersion === currentVersion;

  return new Response(pngBytes, {
    status: 200,
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": isVersionedMatch
        ? "public, max-age=604800, stale-while-revalidate=86400"
        : "no-cache, no-store, must-revalidate",
    },
  });
}
