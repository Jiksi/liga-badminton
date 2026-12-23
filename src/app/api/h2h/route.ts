import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError, handleRouteError } from "@/lib/api";
import { computeHeadToHead, computePartnerChemistry } from "@/lib/analytics";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const playerAId = searchParams.get("playerA");
    const playerBId = searchParams.get("playerB");
    const seasonId = searchParams.get("seasonId");

    const [players, seasons] = await Promise.all([
      prisma.player.findMany({ orderBy: { name: "asc" } }),
      prisma.season.findMany({
        orderBy: [{ isActive: "desc" }, { startDate: "desc" }],
      }),
    ]);

    const matchWhere =
      seasonId && seasonId !== "all" ? { seasonId } : undefined;

    const matches = await prisma.match.findMany({
      where: matchWhere,
      orderBy: [{ playedAt: "desc" }, { createdAt: "desc" }],
      include: {
        teamAPlayer1: true,
        teamAPlayer2: true,
        teamBPlayer1: true,
        teamBPlayer2: true,
        matchday: true,
      },
    });

    const selectedSeason = seasons.find((s) => s.id === seasonId) ?? seasons[0];
    const allPairs = computePartnerChemistry(
      players,
      matches,
      selectedSeason?.winPoints ?? 2,
      selectedSeason?.drawPoints ?? 1,
      selectedSeason?.lossPoints ?? 0
    );

    if (!playerAId || !playerBId) {
      return NextResponse.json({
        players,
        seasons,
        h2h: null,
        allPairs,
      });
    }

    if (playerAId === playerBId) {
      return apiError("Pilih dua pemain yang berbeda untuk Head-to-Head", 400);
    }

    const playerA = players.find((p) => p.id === playerAId);
    const playerB = players.find((p) => p.id === playerBId);
    if (!playerA || !playerB) {
      return apiError("Pemain tidak ditemukan", 404);
    }

    const h2h = computeHeadToHead(playerA, playerB, matches);

    return NextResponse.json({
      players,
      seasons,
      h2h,
      allPairs,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
