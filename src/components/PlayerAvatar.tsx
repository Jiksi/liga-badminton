"use client";

import React from "react";

interface PlayerAvatarProps {
  name: string;
  color?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZE_MAP = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
  xl: "h-16 w-16 text-xl",
};

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function PlayerAvatar({
  name,
  color = "#10b981",
  size = "md",
  className = "",
}: PlayerAvatarProps) {
  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold text-white shadow-inner ring-2 ring-white/15 ${SIZE_MAP[size]} ${className}`}
      style={{
        background: `linear-gradient(135deg, ${color}, ${color}cc)`,
      }}
      title={name}
    >
      {getInitials(name)}
    </div>
  );
}
