import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { computeMatchResult } from "../src/lib/scoring";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database Liga Badminton Kantor...");

  // 1. League Settings
  await prisma.leagueSetting.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      leagueName: "Liga Badminton Kantor",
      subtitle: "Rabu Rutin • 2 Set × 21 Poin • Ganda Fleksibel",
      venue: "GOR Tepok Bulu Sentral, Lapangan 1 & 2",
      playDay: "Rabu",
    },
  });

  // 2. Default Admin User (admin / admin123)
  const passwordHash = await bcrypt.hash("admin123", 10);
  await prisma.adminUser.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      name: "Panitia Liga",
      passwordHash,
    },
  });

  // Skip seeding sample data if seasons already exist
  const existingSeasons = await prisma.season.count();
  if (existingSeasons > 0) {
    console.log("Database sudah memiliki data musim, melewati seed contoh.");
    return;
  }

  // 3. Create 12 Realistic Office Players across departments
  const playersSeed = [
    {
      name: "Dimas Pratama",
      nickname: "Dimas",
      department: "Engineering",
      avatarColor: "#10b981",
      playStyle: "Smash Power",
    },
    {
      name: "Raka Mahendra",
      nickname: "Raka",
      department: "Product",
      avatarColor: "#0ea5e9",
      playStyle: "Playmaker Depan",
    },
    {
      name: "Nadia Kusuma",
      nickname: "Nadia",
      department: "Design",
      avatarColor: "#f59e0b",
      playStyle: "Netting Tajam",
    },
    {
      name: "Bima Sakti",
      nickname: "Bima",
      department: "Engineering",
      avatarColor: "#8b5cf6",
      playStyle: "Defense Tembok",
    },
    {
      name: "Fajar Nugroho",
      nickname: "Fajar",
      department: "Marketing",
      avatarColor: "#ef4444",
      playStyle: "All-Rounder",
    },
    {
      name: "Siti Rahmawati",
      nickname: "Siti",
      department: "Finance",
      avatarColor: "#ec4899",
      playStyle: "Penempatan Akurat",
    },
    {
      name: "Andi Wijaya",
      nickname: "Andi",
      department: "Operations",
      avatarColor: "#14b8a6",
      playStyle: "Drive Cepat",
    },
    {
      name: "Tania Putri",
      nickname: "Tania",
      department: "HR & People",
      avatarColor: "#f97316",
      playStyle: "Playmaker Depan",
    },
    {
      name: "Reza Pahlevi",
      nickname: "Reza",
      department: "Engineering",
      avatarColor: "#6366f1",
      playStyle: "Smash Jumping",
    },
    {
      name: "Kevin Santoso",
      nickname: "Kevin",
      department: "Data & BI",
      avatarColor: "#22c55e",
      playStyle: "Counter Attack",
    },
    {
      name: "Ayu Lestari",
      nickname: "Ayu",
      department: "Product",
      avatarColor: "#eab308",
      playStyle: "Lob & Drop Shot",
    },
    {
      name: "Bagas Permana",
      nickname: "Bagas",
      department: "Marketing",
      avatarColor: "#06b6d4",
      playStyle: "All-Rounder",
    },
  ];

  const players = [];
  for (const p of playersSeed) {
    const created = await prisma.player.create({ data: p });
    players.push(created);
  }
  const byNick = new Map(players.map((p) => [p.nickname, p]));
  const P = (nick: string) => {
    const found = byNick.get(nick);
    if (!found) throw new Error(`Missing seed player ${nick}`);
    return found.id;
  };

  // 4. Create Season 1
  const season = await prisma.season.create({
    data: {
      name: "Musim 1 — 2026",
      description:
        "Liga badminton rutin setiap hari Rabu. Format 2 set × 21 poin (deuce max 30). Menang 2-0 = 2 poin, Imbang 1-1 = 1 poin, Kalah 0-2 = 0 poin, plus +1 poin kehadiran. Jatah 2 match per pemain per Rabu.",
      startDate: new Date("2026-11-04T19:00:00+08:00"),
      isActive: true,
      scoringFormat: "TWO_SET_21",
      pointsPerSet: 21,
      maxPointsPerSet: 30,
      useDeuce: true,
      winPoints: 2,
      drawPoints: 1,
      lossPoints: 0,
      attendancePoints: 1,
      targetMatchesPerDay: 2,
    },
  });

  // Helper to create a matchday with attendance and matches
  interface SeedMatch {
    court: string;
    a1: string;
    a2: string;
    b1: string;
    b2: string;
    s1A?: number;
    s1B?: number;
    s2A?: number;
    s2B?: number;
    status?: "SCHEDULED" | "LIVE" | "COMPLETED";
    isOfficial?: boolean;
  }

  async function seedMatchday(params: {
    title: string;
    date: string;
    venue: string;
    status: "SCHEDULED" | "LIVE" | "COMPLETED";
    notes?: string;
    attendees: string[];
    matches: SeedMatch[];
  }) {
    const md = await prisma.matchday.create({
      data: {
        seasonId: season.id,
        title: params.title,
        date: new Date(params.date),
        venue: params.venue,
        status: params.status,
        notes: params.notes,
      },
    });

    for (const nick of params.attendees) {
      await prisma.attendance.create({
        data: {
          matchdayId: md.id,
          playerId: P(nick),
        },
      });
    }

    for (let i = 0; i < params.matches.length; i++) {
      const m = params.matches[i];
      const st = m.status ?? "COMPLETED";
      const computed =
        st === "COMPLETED" && m.s1A != null && m.s1B != null
          ? computeMatchResult({
              scoringFormat: "TWO_SET_21",
              set1A: m.s1A,
              set1B: m.s1B,
              set2A: m.s2A,
              set2B: m.s2B,
            })
          : {
              setsWonA: 0,
              setsWonB: 0,
              totalPointsA: 0,
              totalPointsB: 0,
              winner: null,
            };

      await prisma.match.create({
        data: {
          seasonId: season.id,
          matchdayId: md.id,
          court: m.court,
          matchOrder: i + 1,
          scoringFormat: "TWO_SET_21",
          isOfficial: m.isOfficial ?? true,
          status: st,
          teamAPlayer1Id: P(m.a1),
          teamAPlayer2Id: P(m.a2),
          teamBPlayer1Id: P(m.b1),
          teamBPlayer2Id: P(m.b2),
          set1A: m.s1A ?? null,
          set1B: m.s1B ?? null,
          set2A: m.s2A ?? null,
          set2B: m.s2B ?? null,
          setsWonA: computed.setsWonA,
          setsWonB: computed.setsWonB,
          totalPointsA: computed.totalPointsA,
          totalPointsB: computed.totalPointsB,
          winner: computed.winner,
          playedAt: st === "COMPLETED" ? new Date(params.date) : null,
        },
      });
    }
  }

  // Matchday #1 — Rabu, 2 Des 2026 (8 hadir, 4 match -> setiap pemain tepat 2 match!)
  await seedMatchday({
    title: "Matchday #1 — Pembukaan Musim",
    date: "2026-12-02T19:00:00+08:00",
    venue: "GOR Tepok Bulu Sentral, Lapangan 1 & 2",
    status: "COMPLETED",
    notes: "Pembukaan musim seru! Laga pembuka langsung deuce 23-21.",
    attendees: ["Dimas", "Raka", "Nadia", "Bima", "Fajar", "Siti", "Andi", "Tania"],
    matches: [
      {
        court: "Lapangan 1",
        a1: "Dimas",
        a2: "Nadia",
        b1: "Raka",
        b2: "Bima",
        s1A: 23,
        s1B: 21,
        s2A: 21,
        s2B: 17,
      },
      {
        court: "Lapangan 2",
        a1: "Fajar",
        a2: "Siti",
        b1: "Andi",
        b2: "Tania",
        s1A: 21,
        s1B: 18,
        s2A: 16,
        s2B: 21,
      },
      {
        court: "Lapangan 1",
        a1: "Dimas",
        a2: "Bima",
        b1: "Fajar",
        b2: "Andi",
        s1A: 21,
        s1B: 14,
        s2A: 21,
        s2B: 16,
      },
      {
        court: "Lapangan 2",
        a1: "Raka",
        a2: "Siti",
        b1: "Nadia",
        b2: "Tania",
        s1A: 21,
        s1B: 19,
        s2A: 18,
        s2B: 21,
      },
    ],
  });

  // Matchday #2 — Rabu, 9 Des 2026 (10 hadir, 5 match -> setiap pemain tepat 2 match!)
  await seedMatchday({
    title: "Matchday #2 — Rabu Panas",
    date: "2026-12-09T19:00:00+08:00",
    venue: "GOR Tepok Bulu Sentral, Lapangan 1 & 2",
    status: "COMPLETED",
    notes: "Reza & Kevin debut musim ini dengan performa impresif.",
    attendees: [
      "Dimas",
      "Raka",
      "Nadia",
      "Bima",
      "Fajar",
      "Andi",
      "Reza",
      "Kevin",
      "Ayu",
      "Bagas",
    ],
    matches: [
      {
        court: "Lapangan 1",
        a1: "Dimas",
        a2: "Nadia",
        b1: "Reza",
        b2: "Kevin",
        s1A: 21,
        s1B: 16,
        s2A: 19,
        s2B: 21,
      },
      {
        court: "Lapangan 2",
        a1: "Raka",
        a2: "Ayu",
        b1: "Fajar",
        b2: "Bagas",
        s1A: 21,
        s1B: 15,
        s2A: 21,
        s2B: 18,
      },
      {
        court: "Lapangan 1",
        a1: "Bima",
        a2: "Andi",
        b1: "Reza",
        b2: "Ayu",
        s1A: 18,
        s1B: 21,
        s2A: 21,
        s2B: 17,
      },
      {
        court: "Lapangan 2",
        a1: "Dimas",
        a2: "Kevin",
        b1: "Raka",
        b2: "Fajar",
        s1A: 21,
        s1B: 13,
        s2A: 21,
        s2B: 15,
      },
      {
        court: "Lapangan 1",
        a1: "Nadia",
        a2: "Bima",
        b1: "Andi",
        b2: "Bagas",
        s1A: 21,
        s1B: 14,
        s2A: 21,
        s2B: 19,
      },
    ],
  });

  // Matchday #3 — Rabu, 16 Des 2026 (12 hadir semua, 6 match -> semua 2 match!)
  await seedMatchday({
    title: "Matchday #3 — Full Squad Rabu",
    date: "2026-12-16T19:00:00+08:00",
    venue: "GOR Tepok Bulu Sentral, Lapangan 1 & 2",
    status: "COMPLETED",
    notes: "Rekor kehadiran penuh 12 pemain! Duet Dimas-Nadia makin solid.",
    attendees: [
      "Dimas",
      "Raka",
      "Nadia",
      "Bima",
      "Fajar",
      "Siti",
      "Andi",
      "Tania",
      "Reza",
      "Kevin",
      "Ayu",
      "Bagas",
    ],
    matches: [
      {
        court: "Lapangan 1",
        a1: "Dimas",
        a2: "Nadia",
        b1: "Reza",
        b2: "Siti",
        s1A: 21,
        s1B: 12,
        s2A: 21,
        s2B: 15,
      },
      {
        court: "Lapangan 2",
        a1: "Raka",
        a2: "Kevin",
        b1: "Bima",
        b2: "Tania",
        s1A: 22,
        s1B: 20,
        s2A: 21,
        s2B: 16,
      },
      {
        court: "Lapangan 1",
        a1: "Fajar",
        a2: "Andi",
        b1: "Ayu",
        b2: "Bagas",
        s1A: 21,
        s1B: 17,
        s2A: 19,
        s2B: 21,
      },
      {
        court: "Lapangan 2",
        a1: "Dimas",
        a2: "Siti",
        b1: "Raka",
        b2: "Tania",
        s1A: 18,
        s1B: 21,
        s2A: 21,
        s2B: 16,
      },
      {
        court: "Lapangan 1",
        a1: "Reza",
        a2: "Kevin",
        b1: "Bima",
        b2: "Fajar",
        s1A: 21,
        s1B: 19,
        s2A: 21,
        s2B: 14,
      },
      {
        court: "Lapangan 2",
        a1: "Nadia",
        a2: "Andi",
        b1: "Ayu",
        b2: "Bagas",
        s1A: 21,
        s1B: 15,
        s2A: 21,
        s2B: 18,
      },
    ],
  });

  // Matchday #4 — Rabu, 23 Des 2026 (HARI INI — LIVE! Ada match selesai & match siap dimainkan di Live Scoreboard)
  await seedMatchday({
    title: "Matchday #4 — Rabu Spesial Akhir Tahun",
    date: "2026-12-23T19:00:00+08:00",
    venue: "GOR Tepok Bulu Sentral, Lapangan 1 & 2",
    status: "LIVE",
    notes: "Sesi berlangsung malam ini! Match #3 & #4 siap dijalankan di Live Scoreboard.",
    attendees: ["Dimas", "Raka", "Nadia", "Bima", "Reza", "Kevin", "Siti", "Andi"],
    matches: [
      {
        court: "Lapangan 1",
        a1: "Reza",
        a2: "Kevin",
        b1: "Dimas",
        b2: "Bima",
        s1A: 21,
        s1B: 18,
        s2A: 19,
        s2B: 21,
        status: "COMPLETED",
      },
      {
        court: "Lapangan 2",
        a1: "Raka",
        a2: "Nadia",
        b1: "Siti",
        b2: "Andi",
        s1A: 21,
        s1B: 14,
        s2A: 21,
        s2B: 16,
        status: "COMPLETED",
      },
      {
        court: "Lapangan 1",
        a1: "Dimas",
        a2: "Nadia",
        b1: "Raka",
        b2: "Kevin",
        status: "LIVE",
      },
      {
        court: "Lapangan 2",
        a1: "Reza",
        a2: "Siti",
        b1: "Bima",
        b2: "Andi",
        status: "SCHEDULED",
      },
    ],
  });

  console.log("Seed selesai! Admin default: username=admin, password=admin123");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
