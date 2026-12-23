import { NextResponse } from "next/server";
import {
  getLeagueSettings,
  getSettingsVersion,
  getShortLeagueName,
} from "@/lib/league-settings";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const settings = await getLeagueSettings();
  const version = getSettingsVersion(settings);
  const vQuery = encodeURIComponent(version);
  const appName = settings.leagueName || "Liga Badminton";
  const shortName = getShortLeagueName(appName);

  const manifest = {
    id: "/",
    name: appName,
    short_name: shortName,
    description:
      settings.subtitle ||
      "Platform klasemen liga badminton, statistik musim & head-to-head, serta jadwal dan input skor matchday.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f6f7f9",
    theme_color: settings.themeColor,
    lang: "id",
    categories: ["sports", "utilities"],
    icons: [
      {
        src: `/api/pwa-icon?size=192&purpose=any&v=${vQuery}`,
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: `/api/pwa-icon?size=512&purpose=any&v=${vQuery}`,
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: `/api/pwa-icon?size=192&purpose=maskable&v=${vQuery}`,
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: `/api/pwa-icon?size=512&purpose=maskable&v=${vQuery}`,
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };

  return NextResponse.json(manifest, {
    status: 200,
    headers: {
      "Content-Type": "application/manifest+json; charset=utf-8",
      "Cache-Control": "no-cache, no-store, must-revalidate",
    },
  });
}
