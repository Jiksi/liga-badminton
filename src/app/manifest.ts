import type { MetadataRoute } from "next";
import { DEFAULT_THEME_COLOR } from "@/lib/themes";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Liga Badminton",
    short_name: "Liga Badminton",
    description:
      "Platform klasemen liga badminton, statistik musim & head-to-head, serta jadwal dan input skor matchday.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f6f7f9",
    theme_color: DEFAULT_THEME_COLOR,
    lang: "id",
    categories: ["sports", "utilities"],
    icons: [
      {
        src: "/icons/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon-maskable-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
