import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Outfit, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/components/AuthProvider";
import { Navbar } from "@/components/Navbar";
import { PwaInstallPrompt } from "@/components/PwaInstallPrompt";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { DEFAULT_THEME_COLOR } from "@/lib/themes";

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

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: DEFAULT_THEME_COLOR },
    { media: "(prefers-color-scheme: dark)", color: "#090d16" },
  ],
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "Liga Badminton — Klasemen, Statistik & Matchday",
  description:
    "Platform klasemen liga badminton, statistik musim & head-to-head, serta jadwal dan input skor matchday.",
  applicationName: "Liga Badminton",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Liga Badminton",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body
        className={`${jakarta.variable} ${outfit.variable} ${jetbrains.variable} min-h-screen font-sans antialiased`}
      >
        <ThemeProvider>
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
