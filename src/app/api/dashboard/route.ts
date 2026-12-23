import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleRouteError } from "@/lib/api";
import {
  computePartnerChemistry,
  computeSeasonAwards,
  computeStandings,
} from "@/lib/analytics";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const requestedSeasonId = searchParams.get("seasonId");

    const [settings, seasons, players] = await Promise.all([
      prisma.leagueSetting.upsert({
        where: { id: 1 },
        update: {},
        create: {
          id: 1,
          leagueName: "Liga Badminton Kantor",
          subtitle: "Rabu Rutin • 2 Set × 21 Poin • Ganda Fleksibel",
          venue: "GOR Badminton Kantor",
          playDay: "Rabu",
          themeColor: "#37003c",
        },
      }),
      prisma.season.findMany({
        orderBy: [{ isActive: "desc" }, { startDate: "desc" }],
        include: {
          _count: { select: { matchdays: true, matches: true } },
        },
      }),
      prisma.player.findMany({
        orderBy: { name: "asc" },
      }),
    ]);

    const activeSeason =
      seasons.find((s) => s.id === requestedSeasonId) ??
      seasons.find((s) => s.isActive) ??
      seasons[0] ??
      null;

    if (!activeSeason) {
      return NextResponse.json({
        settings,
        seasons,
        activeSeason: null,
        players,
        standings: [],
        awards: [],
        topPairs: [],
        matchdays: [],
        recentMatches: [],
        liveMatches: [],
        summary: {
          totalPlayers: players.filter((p) => p.isActive).length,
          totalMatchdays: 0,
          completedMatches: 0,
          liveMatchesCount: 0,
        },
      });
    }

    const [matchdays, matches] = await Promise.all([
      prisma.matchday.findMany({
        where: { seasonId: activeSeason.id },
        orderBy: { date: "desc" },
        include: {
          attendances: {
            include: { player: true },
          },
          _count: { select: { matches: true, attendances: true } },
        },
      }),
      prisma.match.findMany({
        where: { seasonId: activeSeason.id },
        orderBy: [{ playedAt: "desc" }, { createdAt: "desc" }],
        include: {
          teamAPlayer1: true,
          teamAPlayer2: true,
          teamBPlayer1: true,
          teamBPlayer2: true,
          matchday: true,
        },
      }),
    ]);

    const activePlayersForStandings = players.filter(
      (p) =>
        p.isActive ||
        matchdays.some((md) => md.attendances.some((a) => a.playerId === p.id)) ||
        matches.some(
          (m) =>
            m.teamAPlayer1Id === p.id ||
            m.teamAPlayer2Id === p.id ||
            m.teamBPlayer1Id === p.id ||
            m.teamBPlayer2Id === p.id
        )
    );

    const standings = computeStandings(
      activeSeason,
      activePlayersForStandings,
      matchdays,
      matches
    );

    const topPairs = computePartnerChemistry(
      players,
      matches,
      activeSeason.winPoints,
      activeSeason.drawPoints,
      activeSeason.lossPoints
    );

    const completedMatchdaysCount = matchdays.filter(
      (md) => md.status === "COMPLETED" || md.attendances.length > 0
    ).length;

    const awards = computeSeasonAwards(
      standings,
      topPairs,
      completedMatchdaysCount
    );

    const recentMatches = matches
      .filter((m) => m.status === "COMPLETED")
      .slice(0, 8);
    const liveMatches = matches.filter(
      (m) => m.status === "LIVE" || m.status === "SCHEDULED"
    );

    return NextResponse.json({
      settings,
      seasons,
      activeSeason,
      players,
      standings,
      awards,
      topPairs: topPairs.slice(0, 12),
      matchdays,
      recentMatches,
      liveMatches,
      summary: {
        totalPlayers: players.filter((p) => p.isActive).length,
        totalMatchdays: matchdays.length,
        completedMatches: matches.filter((m) => m.status === "COMPLETED").length,
        liveMatchesCount: matches.filter((m) => m.status === "LIVE").length,
      },
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
