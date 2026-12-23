import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Outfit, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/components/AuthProvider";
import { Navbar } from "@/components/Navbar";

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
  title: "Liga Badminton Kantor — Klasemen, Matchday & Live Scoreboard",
  description:
    "Platform lengkap pelacakan liga badminton kantor setiap hari Rabu: klasemen individu & poin kehadiran, jadwal matchday, live scoreboard digital, partner chemistry, dan statistik head-to-head.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="dark" suppressHydrationWarning>
      <body
        className={`${jakarta.variable} ${outfit.variable} ${jetbrains.variable} min-h-screen font-sans antialiased`}
      >
        <ThemeProvider>
          <AuthProvider>
            <div className="court-grid-bg min-h-screen pb-20 lg:pb-10">
              <Navbar />
              <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
                {children}
              </main>
            </div>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
