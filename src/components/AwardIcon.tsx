"use client";

import React, { useState } from "react";
import {
  CalendarCheck2,
  Crown,
  Flame,
  HeartHandshake,
  Scale,
  ShieldCheck,
  Zap,
} from "lucide-react";
import {
  AWARD_LEGEND_ORDER,
  AWARD_META,
  type AwardId,
  type PlayerAwardBadge,
} from "@/lib/awards";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export function AwardGlyph({
  id,
  className,
}: {
  id: AwardId;
  className?: string;
}) {
  switch (id) {
    case "mvp":
      return <Crown className={className} />;
    case "attendance":
      return <CalendarCheck2 className={className} />;
    case "streak":
      return <Flame className={className} />;
    case "point-machine":
      return <Zap className={className} />;
    case "best-duo":
      return <HeartHandshake className={className} />;
    case "draw-specialist":
      return <Scale className={className} />;
    case "unbeaten":
      return <ShieldCheck className={className} />;
  }
}

export function PlayerAwardIcon({
  badge,
  compactMobile = false,
}: {
  badge: PlayerAwardBadge;
  compactMobile?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const meta = AWARD_META[badge.id];

  const handleMouseEnter = () => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(hover: hover)").matches
    ) {
      setOpen(true);
    }
  };

  const handleMouseLeave = () => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(hover: hover)").matches
    ) {
      setOpen(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
          }}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          aria-label={`${meta.shortLabel}: ${badge.metric}`}
          className={cn(
            "inline-flex shrink-0 items-center justify-center rounded-full border transition hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            compactMobile ? "h-4 w-4 sm:h-5 sm:w-5" : "h-5 w-5",
            meta.chipClass
          )}
        >
          <AwardGlyph
            id={badge.id}
            className={compactMobile ? "h-2.5 w-2.5 sm:h-3 sm:w-3" : "h-3 w-3"}
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="center"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="w-60 p-3 text-xs shadow-md"
      >
        <div className="flex items-start gap-2.5">
          <span
            className={cn(
              "mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border",
              meta.chipClass
            )}
          >
            <AwardGlyph id={badge.id} className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0 space-y-0.5">
            <div className="font-display text-xs font-bold text-foreground">
              {meta.fullTitle}
            </div>
            <div className="font-mono text-[11px] font-semibold text-primary">
              {badge.metric}
            </div>
            <p className="text-[11px] leading-snug text-muted-foreground">
              {meta.description}
            </p>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function PlayerAwardIcons({
  badges,
  compactMobile = false,
  className,
}: {
  badges?: PlayerAwardBadge[];
  compactMobile?: boolean;
  className?: string;
}) {
  if (!badges || badges.length === 0) return null;
  return (
    <span
      className={cn(
        "inline-flex flex-wrap items-center",
        compactMobile ? "gap-0.5 sm:gap-1" : "gap-1",
        className
      )}
    >
      {badges.map((b) => (
        <PlayerAwardIcon
          key={b.id}
          badge={b}
          compactMobile={compactMobile}
        />
      ))}
    </span>
  );
}

export function AwardLegend({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground",
        className
      )}
    >
      <span className="font-semibold text-foreground">Ikon Award:</span>
      {AWARD_LEGEND_ORDER.map((id) => {
        const meta = AWARD_META[id];
        return (
          <span key={id} className="inline-flex items-center gap-1.5">
            <span
              className={cn(
                "inline-flex h-5 w-5 items-center justify-center rounded-full border",
                meta.chipClass
              )}
            >
              <AwardGlyph id={id} className="h-3 w-3" />
            </span>
            <span>{meta.shortLabel}</span>
          </span>
        );
      })}
    </div>
  );
}
