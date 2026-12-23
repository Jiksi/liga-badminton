export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  color: string;
  accentHint: string;
}

export const DEFAULT_THEME_COLOR = "#37003c";

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "premier-purple",
    name: "Premier Purple",
    description: "Ungu ikonik ala Premier League Inggris",
    color: "#37003c",
    accentHint: "#00ff85",
  },
  {
    id: "court-emerald",
    name: "Court Emerald",
    description: "Hijau lapangan badminton klasik & segar",
    color: "#047857",
    accentHint: "#34d399",
  },
  {
    id: "royal-blue",
    name: "Royal Championship",
    description: "Biru turnamen olahraga bersih & tegas",
    color: "#1d4ed8",
    accentHint: "#60a5fa",
  },
  {
    id: "crimson-arena",
    name: "Crimson Arena",
    description: "Merah kompetitif berenergi tinggi",
    color: "#be123c",
    accentHint: "#fb7185",
  },
  {
    id: "slate-editorial",
    name: "Slate Editorial",
    description: "Monokrom modern minimalis",
    color: "#0f172a",
    accentHint: "#38bdf8",
  },
  {
    id: "amber-gold",
    name: "Trophy Amber",
    description: "Nuansa medali emas hangat",
    color: "#b45309",
    accentHint: "#fbbf24",
  },
];

export function normalizeHexColor(input?: string | null): string {
  if (!input) return DEFAULT_THEME_COLOR;
  const trimmed = input.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return DEFAULT_THEME_COLOR;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = normalizeHexColor(hex).slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

function rgbToHsl(
  r: number,
  g: number,
  b: number
): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return { h: h * 360, s: s * 100, l: l * 100 };
}

function hslToHex(h: number, s: number, l: number): string {
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getReadableForeground(bgHex: string): string {
  return relativeLuminance(bgHex) > 0.36 ? "#09090b" : "#ffffff";
}

export interface ComputedThemeTokens {
  brandHex: string;
  brandForeground: string;
  primaryHex: string;
  primaryForeground: string;
  softBg: string;
  softBorder: string;
  accentText: string;
  chartStroke: string;
}

export function computeThemeTokens(
  rawHex: string,
  mode: "light" | "dark"
): ComputedThemeTokens {
  const brandHex = normalizeHexColor(rawHex);
  const { r, g, b } = hexToRgb(brandHex);
  const { h, s, l } = rgbToHsl(r, g, b);

  if (mode === "light") {
    // Ensure light-mode primary isn't too washed out on white backgrounds
    const lightPrimary = l > 62 ? hslToHex(h, Math.max(s, 65), 42) : brandHex;
    const accentText = l > 52 ? hslToHex(h, Math.max(s, 70), 34) : brandHex;
    const prgb = hexToRgb(lightPrimary);

    return {
      brandHex,
      brandForeground: getReadableForeground(brandHex),
      primaryHex: lightPrimary,
      primaryForeground: getReadableForeground(lightPrimary),
      softBg: `rgba(${prgb.r}, ${prgb.g}, ${prgb.b}, 0.08)`,
      softBorder: `rgba(${prgb.r}, ${prgb.g}, ${prgb.b}, 0.22)`,
      accentText,
      chartStroke: l < 25 ? hslToHex(h, Math.max(s, 68), 42) : lightPrimary,
    };
  }

  // Dark mode: lift dark brand colors so buttons, active indicators & text remain crisp
  const darkS = s < 12 ? 20 : Math.min(90, Math.max(s, 65));
  const darkL = l < 48 ? 64 : Math.min(76, l);
  const darkPrimary = hslToHex(h, darkS, darkL);
  const drgb = hexToRgb(darkPrimary);
  const darkHeaderBg = l < 32 ? brandHex : hslToHex(h, Math.min(s, 65), 22);

  return {
    brandHex: darkHeaderBg,
    brandForeground: "#ffffff",
    primaryHex: darkPrimary,
    primaryForeground: getReadableForeground(darkPrimary),
    softBg: `rgba(${drgb.r}, ${drgb.g}, ${drgb.b}, 0.14)`,
    softBorder: `rgba(${drgb.r}, ${drgb.g}, ${drgb.b}, 0.30)`,
    accentText: darkPrimary,
    chartStroke: darkPrimary,
  };
}
