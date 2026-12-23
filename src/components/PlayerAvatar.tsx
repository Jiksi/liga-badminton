"use client";

import React, { useMemo } from "react";
import { createAvatarDataUri, type StyleId } from "inkfolk";
import { cn } from "@/lib/utils";

export type InkfolkStyle = StyleId;

export const INKFOLK_STYLES: Array<{
  id: InkfolkStyle;
  label: string;
  description: string;
}> = [
  { id: "folk", label: "Folk", description: "Ilustrasi karakter hangat" },
  { id: "studio", label: "Studio", description: "Potret editorial modern" },
  { id: "clay", label: "Clay", description: "Gaya 3D lembut" },
  { id: "pop", label: "Pop", description: "Kontras grafis tegas" },
  { id: "doodle", label: "Doodle", description: "Sketsa kasual ekspresif" },
  { id: "ink", label: "Ink", description: "Tinta monokrom klasik" },
];

const VALID_STYLE_SET = new Set<string>(INKFOLK_STYLES.map((s) => s.id));

export interface PlayerAvatarProps {
  name: string;
  seed?: string | null;
  avatarStyle?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PlayerAvatarProps["size"]>, string> = {
  xs: "h-6 w-6",
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-12 w-12",
  xl: "h-16 w-16",
};

const SIZE_PX: Record<NonNullable<PlayerAvatarProps["size"]>, number> = {
  xs: 48,
  sm: 64,
  md: 80,
  lg: 96,
  xl: 128,
};

export function normalizeInkfolkStyle(style?: string | null): InkfolkStyle {
  if (style && VALID_STYLE_SET.has(style)) {
    return style as InkfolkStyle;
  }
  return "folk";
}

export function PlayerAvatar({
  name,
  seed,
  avatarStyle,
  size = "md",
  className,
}: PlayerAvatarProps) {
  const resolvedStyle = normalizeInkfolkStyle(avatarStyle);
  const resolvedSeed = (seed && seed.trim()) || name || "Player";
  const px = SIZE_PX[size];

  const dataUri = useMemo(() => {
    try {
      return createAvatarDataUri({
        style: resolvedStyle,
        seed: resolvedSeed,
        size: px,
        shape: "circle",
        motion: false,
      });
    } catch {
      return createAvatarDataUri({
        style: "folk",
        seed: resolvedSeed,
        size: px,
        shape: "circle",
        motion: false,
      });
    }
  }, [resolvedStyle, resolvedSeed, px]);

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 overflow-hidden rounded-full bg-muted ring-1 ring-border",
        SIZE_CLASSES[size],
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={dataUri}
        alt={name}
        width={px}
        height={px}
        className="h-full w-full object-cover"
        loading="lazy"
        decoding="async"
      />
    </span>
  );
}
