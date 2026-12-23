import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { apiError, handleRouteError } from "@/lib/api";
import {
  computePartnerChemistry,
  computePlayerTrends,
  computeStandings,
} from "@/lib/analytics";

const updatePlayerSchema = z.object({
  name: z.string().min(2).max(60).optional(),
  nickname: z.string().min(1).max(24).optional(),
  department: z.string().min(1).max(40).optional(),
  avatarColor: z.string().min(4).max(20).optional(),
  playStyle: z.string().max(40).optional().nullable(),
  isActive: z.boolean().optional(),
});

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(req.url);
    const requestedSeasonId = searchParams.get("seasonId");

    const [player, allPlayers, seasons] = await Promise.all([
      prisma.player.findUnique({ where: { id } }),
      prisma.player.findMany({ orderBy: { name: "asc" } }),
      prisma.season.findMany({
        orderBy: [{ isActive: "desc" }, { startDate: "desc" }],
      }),
    ]);

    if (!player) {
      return apiError("Pemain tidak ditemukan", 404);
    }

    const activeSeason =
      seasons.find((s) => s.id === requestedSeasonId) ??
      seasons.find((s) => s.isActive) ??
      seasons[0] ??
      null;

    if (!activeSeason) {
      return NextResponse.json({
        player,
        seasons,
        activeSeason: null,
        standing: null,
        trends: [],
        partners: [],
        matches: [],
      });
    }

    const [matchdays, seasonMatches] = await Promise.all([
      prisma.matchday.findMany({
        where: { seasonId: activeSeason.id },
        orderBy: { date: "asc" },
        include: { attendances: true },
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

    const standings = computeStandings(
      activeSeason,
      allPlayers,
      matchdays,
      seasonMatches
    );
    const standing = standings.find((s) => s.player.id === player.id) ?? null;

    const trends = computePlayerTrends(
      player.id,
      activeSeason,
      matchdays,
      seasonMatches
    );

    const allPairs = computePartnerChemistry(
      allPlayers,
      seasonMatches,
      activeSeason.winPoints,
      activeSeason.drawPoints,
      activeSeason.lossPoints
    );

    const partners = allPairs
      .filter(
        (pair) =>
          pair.player1.id === player.id || pair.player2.id === player.id
      )
      .map((pair) => ({
        ...pair,
        partner: pair.player1.id === player.id ? pair.player2 : pair.player1,
      }));

    const playerMatches = seasonMatches.filter(
      (m) =>
        m.teamAPlayer1Id === player.id ||
        m.teamAPlayer2Id === player.id ||
        m.teamBPlayer1Id === player.id ||
        m.teamBPlayer2Id === player.id
    );

    // Opponent breakdown (Nemesis & Favorite Victim)
    const oppMap = new Map<
      string,
      {
        opponent: (typeof allPlayers)[number];
        played: number;
        wins: number;
        draws: number;
        losses: number;
        pointDiff: number;
      }
    >();

    for (const m of playerMatches) {
      if (m.status !== "COMPLETED" || !m.winner || !m.isOfficial) continue;
      const inA =
        m.teamAPlayer1Id === player.id || m.teamAPlayer2Id === player.id;
      const opps = inA
        ? [m.teamBPlayer1, m.teamBPlayer2]
        : [m.teamAPlayer1, m.teamAPlayer2];
      const won = (inA && m.winner === "A") || (!inA && m.winner === "B");
      const draw = m.winner === "DRAW";
      const diff = inA
        ? m.totalPointsA - m.totalPointsB
        : m.totalPointsB - m.totalPointsA;

      for (const opp of opps) {
        const cur = oppMap.get(opp.id) ?? {
          opponent: opp,
          played: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          pointDiff: 0,
        };
        cur.played += 1;
        if (won) cur.wins += 1;
        else if (draw) cur.draws += 1;
        else cur.losses += 1;
        cur.pointDiff += diff;
        oppMap.set(opp.id, cur);
      }
    }

    const opponents = Array.from(oppMap.values()).sort(
      (a, b) => b.played - a.played || b.pointDiff - a.pointDiff
    );

    return NextResponse.json({
      player,
      seasons,
      activeSeason,
      standing,
      totalPlayersInSeason: standings.length,
      trends,
      partners,
      opponents,
      matches: playerMatches,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updatePlayerSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(parsed.error.errors[0]?.message || "Input tidak valid", 400);
    }

    const updated = await prisma.player.update({
      where: { id },
      data: parsed.data,
    });
    return NextResponse.json(updated);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const matchCount = await prisma.match.count({
      where: {
        OR: [
          { teamAPlayer1Id: id },
          { teamAPlayer2Id: id },
          { teamBPlayer1Id: id },
          { teamBPlayer2Id: id },
        ],
      },
    });

    if (matchCount > 0) {
      const archived = await prisma.player.update({
        where: { id },
        data: { isActive: false },
      });
      return NextResponse.json({
        archived: true,
        player: archived,
        message:
          "Pemain memiliki riwayat pertandingan, status diubah menjadi nonaktif agar data klasemen tetap utuh.",
      });
    }

    await prisma.player.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
