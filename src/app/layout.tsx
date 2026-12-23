import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Outfit, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/components/AuthProvider";
import { Navbar } from "@/components/Navbar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";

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

export const metadata: Metadata = {
  title: "Liga Badminton — Klasemen, Statistik, Matchday & Live Scoreboard",
  description:
    "Platform klasemen liga badminton, statistik musim & head-to-head, jadwal matchday, dan live scoreboard digital.",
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
              <Toaster richColors position="top-right" />
            </AuthProvider>
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
