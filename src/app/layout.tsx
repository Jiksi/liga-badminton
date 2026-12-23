import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Outfit, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/components/AuthProvider";
import { Navbar } from "@/components/Navbar";
import { PwaInstallPrompt } from "@/components/PwaInstallPrompt";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { computeThemeTokens } from "@/lib/themes";
import { getLeagueSettings, getSettingsVersion } from "@/lib/league-settings";

export const dynamic = "force-dynamic";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  weight: ["600", "700", "800", "900"],
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  weight: ["500", "700", "800"],
});

export async function generateViewport(): Promise<Viewport> {
  const settings = await getLeagueSettings();
  return {
    themeColor: [
      { media: "(prefers-color-scheme: light)", color: settings.themeColor },
      { media: "(prefers-color-scheme: dark)", color: "#090d16" },
    ],
    width: "device-width",
    initialScale: 1,
  };
}

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getLeagueSettings();
  const version = encodeURIComponent(getSettingsVersion(settings));
  const appName = settings.leagueName || "Liga Badminton";
  const description =
    settings.subtitle ||
    "Platform klasemen liga badminton, statistik musim & head-to-head, serta jadwal dan input skor matchday.";

  return {
    title: `${appName} — Klasemen, Statistik & Matchday`,
    description,
    applicationName: appName,
    manifest: `/manifest.webmanifest?v=${version}`,
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: appName,
    },
    formatDetection: {
      telephone: false,
    },
    icons: {
      icon: [
        {
          url: `/api/pwa-icon?size=192&purpose=any&v=${version}`,
          sizes: "192x192",
          type: "image/png",
        },
        {
          url: `/api/pwa-icon?size=512&purpose=any&v=${version}`,
          sizes: "512x512",
          type: "image/png",
        },
      ],
      apple: [
        {
          url: `/api/pwa-icon?size=180&purpose=apple&v=${version}`,
          sizes: "180x180",
          type: "image/png",
        },
      ],
    },
  };
}

function buildSsrThemeCss(themeColor: string): string {
  const light = computeThemeTokens(themeColor, "light");
  const dark = computeThemeTokens(themeColor, "dark");
  return `:root{--primary:${light.primaryHex};--primary-foreground:${light.primaryForeground};--ring:${light.primaryHex};--league-brand:${light.brandHex};--league-brand-fg:${light.brandForeground};--league-soft-bg:${light.softBg};--league-soft-border:${light.softBorder};--league-accent:${light.accentText};--league-chart:${light.chartStroke};}.dark{--primary:${dark.primaryHex};--primary-foreground:${dark.primaryForeground};--ring:${dark.primaryHex};--league-brand:${dark.brandHex};--league-brand-fg:${dark.brandForeground};--league-soft-bg:${dark.softBg};--league-soft-border:${dark.softBorder};--league-accent:${dark.accentText};--league-chart:${dark.chartStroke};}`;
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getLeagueSettings();
  const ssrThemeCss = buildSsrThemeCss(settings.themeColor);

  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <style
          id="league-ssr-theme"
          dangerouslySetInnerHTML={{ __html: ssrThemeCss }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("liga-theme")==="dark"){document.documentElement.classList.add("dark");}}catch(e){}`,
          }}
        />
      </head>
      <body
        className={`${jakarta.variable} ${outfit.variable} ${jetbrains.variable} min-h-screen font-sans antialiased`}
      >
        <ThemeProvider initialSettings={settings}>
          <TooltipProvider delayDuration={150}>
            <AuthProvider>
              <div className="min-h-screen bg-background pb-20 lg:pb-12">
                <Navbar />
                <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
                  {children}
                </main>
              </div>
              <PwaInstallPrompt />
              <Toaster richColors position="top-right" />
            </AuthProvider>
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
