export type AwardId =
  | "mvp"
  | "attendance"
  | "streak"
  | "point-machine"
  | "best-duo"
  | "draw-specialist"
  | "unbeaten";

export interface AwardMeta {
  id: AwardId;
  shortLabel: string;
  fullTitle: string;
  description: string;
  /** Tailwind classes for compact icon chip & full card accents */
  iconClass: string;
  chipClass: string;
  cardBorderClass: string;
}

export const AWARD_META: Record<AwardId, AwardMeta> = {
  mvp: {
    id: "mvp",
    shortLabel: "MVP Pemuncak",
    fullTitle: "MVP Pemuncak Musim",
    description: "Total poin klasemen tertinggi (kehadiran + pertandingan)",
    iconClass: "text-amber-600 dark:text-amber-400",
    chipClass:
      "bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300",
    cardBorderClass: "border-t-4 border-t-amber-500",
  },
  attendance: {
    id: "attendance",
    shortLabel: "Paling Rajin",
    fullTitle: "Paling Rajin Hadir",
    description: "Jumlah kehadiran matchday tertinggi sepanjang musim",
    iconClass: "text-emerald-600 dark:text-emerald-400",
    chipClass:
      "bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300",
    cardBorderClass: "border-t-4 border-t-emerald-500",
  },
  streak: {
    id: "streak",
    shortLabel: "On Fire",
    fullTitle: "Win Streak Terpanjang",
    description: "Rekor kemenangan beruntun terbanyak musim ini",
    iconClass: "text-orange-600 dark:text-orange-400",
    chipClass:
      "bg-orange-500/15 text-orange-700 border-orange-500/30 dark:text-orange-300",
    cardBorderClass: "border-t-4 border-t-orange-500",
  },
  "point-machine": {
    id: "point-machine",
    shortLabel: "Mesin Poin",
    fullTitle: "Mesin Poin",
    description: "Selisih skor bersih (+/-) paling dominan",
    iconClass: "text-sky-600 dark:text-sky-400",
    chipClass:
      "bg-sky-500/15 text-sky-700 border-sky-500/30 dark:text-sky-300",
    cardBorderClass: "border-t-4 border-t-sky-500",
  },
  "best-duo": {
    id: "best-duo",
    shortLabel: "Duet Maut",
    fullTitle: "Duet Maut",
    description: "Pasangan ganda dengan perolehan poin & chemistry terbaik",
    iconClass: "text-violet-600 dark:text-violet-400",
    chipClass:
      "bg-violet-500/15 text-violet-700 border-violet-500/30 dark:text-violet-300",
    cardBorderClass: "border-t-4 border-t-violet-500",
  },
  "draw-specialist": {
    id: "draw-specialist",
    shortLabel: "Spesialis Seri",
    fullTitle: "Spesialis Imbang 1-1",
    description: "Paling sering menjalani laga sengit berakhir imbang",
    iconClass: "text-rose-600 dark:text-rose-400",
    chipClass:
      "bg-rose-500/15 text-rose-700 border-rose-500/30 dark:text-rose-300",
    cardBorderClass: "border-t-4 border-t-rose-500",
  },
  unbeaten: {
    id: "unbeaten",
    shortLabel: "Tak Terkalahkan",
    fullTitle: "Tak Terkalahkan",
    description: "Belum pernah kalah (minimal 3 pertandingan resmi)",
    iconClass: "text-indigo-600 dark:text-indigo-400",
    chipClass:
      "bg-indigo-500/15 text-indigo-700 border-indigo-500/30 dark:text-indigo-300",
    cardBorderClass: "border-t-4 border-t-indigo-500",
  },
};

export const AWARD_LEGEND_ORDER: AwardId[] = [
  "mvp",
  "attendance",
  "streak",
  "point-machine",
  "best-duo",
  "unbeaten",
  "draw-specialist",
];

export interface PlayerAwardBadge {
  id: AwardId;
  label: string;
  metric: string;
}
