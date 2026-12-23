import type { Attendance, Match, Matchday, Player, Season } from "@prisma/client";
import type { AwardId, PlayerAwardBadge } from "./awards";

export type MatchWithRelations = Match & {
  teamAPlayer1: Player;
  teamAPlayer2: Player;
  teamBPlayer1: Player;
  teamBPlayer2: Player;
  matchday?: Matchday;
};

export type MatchdayWithAttendances = Matchday & {
  attendances: Attendance[];
};

export interface PlayerStanding {
  rank: number;
  player: Player;
  attendances: number;
  attendancePoints: number;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  matchPoints: number;
  totalPoints: number;
  setsWon: number;
  setsLost: number;
  setDiff: number;
  pointsFor: number;
  pointsAgainst: number;
  pointDiff: number;
  winRate: number;
  unbeatenRate: number;
  recentForm: Array<"W" | "D" | "L">;
  currentWinStreak: number;
  longestWinStreak: number;
  currentUnbeatenStreak: number;
  longestUnbeatenStreak: number;
  biggestWinMargin: number;
  badges: string[];
  awardBadges: PlayerAwardBadge[];
}

export interface PairChemistry {
  pairKey: string;
  player1: Player;
  player2: Player;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  setsWon: number;
  setsLost: number;
  pointDiff: number;
  winRate: number;
  unbeatenRate: number;
  pointsEarned: number;
}

export interface SeasonAward {
  id: AwardId;
  title: string;
  subtitle: string;
  metric: string;
  players: Player[];
}

export interface PlayerTrendPoint {
  matchdayId: string;
  label: string;
  date: string;
  attended: boolean;
  attendancePts: number;
  matchPts: number;
  earnedPts: number;
  cumulativePts: number;
  wins: number;
  draws: number;
  losses: number;
  pointDiff: number;
}

export interface HeadToHeadSummary {
  playerA: Player;
  playerB: Player;
  versus: {
    played: number;
    winsA: number;
    draws: number;
    winsB: number;
    setsA: number;
    setsB: number;
    pointsA: number;
    pointsB: number;
    matches: MatchWithRelations[];
  };
  asPartners: {
    played: number;
    wins: number;
    draws: number;
    losses: number;
    setsWon: number;
    setsLost: number;
    pointDiff: number;
    winRate: number;
    matches: MatchWithRelations[];
  };
}

function sortMatchesChronologically<T extends Match & { matchday?: Matchday }>(
  matches: T[]
): T[] {
  return [...matches].sort((a, b) => {
    const dateA = a.matchday
      ? new Date(a.matchday.date).getTime()
      : new Date(a.playedAt ?? a.createdAt).getTime();
    const dateB = b.matchday
      ? new Date(b.matchday.date).getTime()
      : new Date(b.playedAt ?? b.createdAt).getTime();
    if (dateA !== dateB) return dateA - dateB;
    return a.matchOrder - b.matchOrder;
  });
}

export function computeStandings(
  season: Season,
  players: Player[],
  matchdays: MatchdayWithAttendances[],
  matches: Array<Match & { matchday?: Matchday }>
): PlayerStanding[] {
  const attendanceCount = new Map<string, number>();
  for (const md of matchdays) {
    for (const att of md.attendances) {
      attendanceCount.set(
        att.playerId,
        (attendanceCount.get(att.playerId) ?? 0) + 1
      );
    }
  }

  const officialCompleted = sortMatchesChronologically(
    matches.filter((m) => m.status === "COMPLETED" && m.isOfficial && m.winner)
  );

  const statsMap = new Map<
    string,
    {
      player: Player;
      played: number;
      wins: number;
      draws: number;
      losses: number;
      setsWon: number;
      setsLost: number;
      pointsFor: number;
      pointsAgainst: number;
      form: Array<"W" | "D" | "L">;
      curWin: number;
      maxWin: number;
      curUnbeaten: number;
      maxUnbeaten: number;
      biggestWinMargin: number;
    }
  >();

  for (const player of players) {
    statsMap.set(player.id, {
      player,
      played: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      setsWon: 0,
      setsLost: 0,
      pointsFor: 0,
      pointsAgainst: 0,
      form: [],
      curWin: 0,
      maxWin: 0,
      curUnbeaten: 0,
      maxUnbeaten: 0,
      biggestWinMargin: 0,
    });
  }

  const recordForPlayer = (
    playerId: string,
    outcome: "W" | "D" | "L",
    setsWon: number,
    setsLost: number,
    ptsFor: number,
    ptsAgainst: number
  ) => {
    const s = statsMap.get(playerId);
    if (!s) return;
    s.played += 1;
    s.setsWon += setsWon;
    s.setsLost += setsLost;
    s.pointsFor += ptsFor;
    s.pointsAgainst += ptsAgainst;
    s.form.push(outcome);

    if (outcome === "W") {
      s.wins += 1;
      s.curWin += 1;
      s.maxWin = Math.max(s.maxWin, s.curWin);
      s.curUnbeaten += 1;
      s.maxUnbeaten = Math.max(s.maxUnbeaten, s.curUnbeaten);
      const margin = ptsFor - ptsAgainst;
      if (margin > s.biggestWinMargin) s.biggestWinMargin = margin;
    } else if (outcome === "D") {
      s.draws += 1;
      s.curWin = 0;
      s.curUnbeaten += 1;
      s.maxUnbeaten = Math.max(s.maxUnbeaten, s.curUnbeaten);
    } else {
      s.losses += 1;
      s.curWin = 0;
      s.curUnbeaten = 0;
    }
  };

  const dailyMatchCount = new Map<string, number>();
  const maxMatchesPerDay =
    season.targetMatchesPerDay > 0 ? season.targetMatchesPerDay : Infinity;

  for (const m of officialCompleted) {
    const teamAOutcome: "W" | "D" | "L" =
      m.winner === "A" ? "W" : m.winner === "DRAW" ? "D" : "L";
    const teamBOutcome: "W" | "D" | "L" =
      m.winner === "B" ? "W" : m.winner === "DRAW" ? "D" : "L";

    for (const pid of [m.teamAPlayer1Id, m.teamAPlayer2Id]) {
      const dailyKey = `${pid}__${m.matchdayId}`;
      const playedToday = dailyMatchCount.get(dailyKey) ?? 0;
      if (playedToday >= maxMatchesPerDay) continue;
      dailyMatchCount.set(dailyKey, playedToday + 1);

      recordForPlayer(
        pid,
        teamAOutcome,
        m.setsWonA,
        m.setsWonB,
        m.totalPointsA,
        m.totalPointsB
      );
    }
    for (const pid of [m.teamBPlayer1Id, m.teamBPlayer2Id]) {
      const dailyKey = `${pid}__${m.matchdayId}`;
      const playedToday = dailyMatchCount.get(dailyKey) ?? 0;
      if (playedToday >= maxMatchesPerDay) continue;
      dailyMatchCount.set(dailyKey, playedToday + 1);

      recordForPlayer(
        pid,
        teamBOutcome,
        m.setsWonB,
        m.setsWonA,
        m.totalPointsB,
        m.totalPointsA
      );
    }
  }

  const rows: PlayerStanding[] = [];
  for (const s of statsMap.values()) {
    const attendances = attendanceCount.get(s.player.id) ?? 0;
    const attendancePoints = attendances * season.attendancePoints;
    const matchPoints =
      s.wins * season.winPoints +
      s.draws * season.drawPoints +
      s.losses * season.lossPoints;
    const totalPoints = attendancePoints + matchPoints;
    const winRate = s.played > 0 ? (s.wins / s.played) * 100 : 0;
    const unbeatenRate =
      s.played > 0 ? ((s.wins + s.draws) / s.played) * 100 : 0;

    rows.push({
      rank: 0,
      player: s.player,
      attendances,
      attendancePoints,
      played: s.played,
      wins: s.wins,
      draws: s.draws,
      losses: s.losses,
      matchPoints,
      totalPoints,
      setsWon: s.setsWon,
      setsLost: s.setsLost,
      setDiff: s.setsWon - s.setsLost,
      pointsFor: s.pointsFor,
      pointsAgainst: s.pointsAgainst,
      pointDiff: s.pointsFor - s.pointsAgainst,
      winRate: Number(winRate.toFixed(1)),
      unbeatenRate: Number(unbeatenRate.toFixed(1)),
      recentForm: s.form.slice(-5),
      currentWinStreak: s.curWin,
      longestWinStreak: s.maxWin,
      currentUnbeatenStreak: s.curUnbeaten,
      longestUnbeatenStreak: s.maxUnbeaten,
      biggestWinMargin: s.biggestWinMargin,
      badges: [],
      awardBadges: [],
    });
  }

  rows.sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    if (b.setDiff !== a.setDiff) return b.setDiff - a.setDiff;
    if (b.pointDiff !== a.pointDiff) return b.pointDiff - a.pointDiff;
    if (b.winRate !== a.winRate) return b.winRate - a.winRate;
    if (b.pointsFor !== a.pointsFor) return b.pointsFor - a.pointsFor;
    if (b.played !== a.played) return b.played - a.played;
    return a.player.name.localeCompare(b.player.name);
  });

  rows.forEach((r, idx) => {
    r.rank = idx + 1;
  });

  // Compute top duo so both duo members also receive the Duet Maut badge icon
  const pairs = computePartnerChemistry(
    players,
    matches,
    season.winPoints,
    season.drawPoints,
    season.lossPoints
  );
  const qualifiedPairs = pairs.filter((p) => p.played >= 2);
  const topPair = qualifiedPairs[0] ?? pairs[0];
  const topDuoIds =
    topPair && topPair.wins > 0
      ? new Set([topPair.player1.id, topPair.player2.id])
      : new Set<string>();

  const maxAtt = Math.max(0, ...rows.map((r) => r.attendances));
  const maxWinStreak = Math.max(0, ...rows.map((r) => r.longestWinStreak));
  const maxPointDiff = Math.max(0, ...rows.map((r) => r.pointDiff));
  const maxDraws = Math.max(0, ...rows.map((r) => r.draws));

  for (const r of rows) {
    const pushAward = (id: AwardId, label: string, metric: string) => {
      r.badges.push(label);
      r.awardBadges.push({ id, label, metric });
    };

    if (r.rank === 1 && r.totalPoints > 0) {
      pushAward("mvp", "MVP Pemuncak", `${r.totalPoints} poin klasemen`);
    }
    if (maxAtt > 0 && r.attendances === maxAtt) {
      pushAward("attendance", "Paling Rajin", `${r.attendances}× hadir sesi`);
    }
    if (maxWinStreak >= 2 && r.longestWinStreak === maxWinStreak) {
      pushAward(
        "streak",
        "On Fire",
        `${r.longestWinStreak}× menang beruntun`
      );
    }
    if (maxPointDiff > 0 && r.pointDiff === maxPointDiff) {
      pushAward("point-machine", "Mesin Poin", `Selisih +${r.pointDiff} skor`);
    }
    if (topDuoIds.has(r.player.id) && topPair) {
      const partnerName =
        topPair.player1.id === r.player.id
          ? topPair.player2.name
          : topPair.player1.name;
      pushAward(
        "best-duo",
        "Duet Maut",
        `Bersama ${partnerName} (${topPair.winRate}% WR)`
      );
    }
    if (r.played >= 3 && r.losses === 0) {
      pushAward(
        "unbeaten",
        "Tak Terkalahkan",
        `${r.played} laga tanpa kekalahan`
      );
    }
    if (maxDraws >= 2 && r.draws === maxDraws) {
      pushAward("draw-specialist", "Spesialis Seri", `${r.draws}× imbang 1-1`);
    }
  }

  return rows;
}

export function computePartnerChemistry(
  players: Player[],
  matches: Match[],
  winPoints = 2,
  drawPoints = 1,
  lossPoints = 0
): PairChemistry[] {
  const playerMap = new Map(players.map((p) => [p.id, p]));
  const pairMap = new Map<
    string,
    {
      p1: Player;
      p2: Player;
      played: number;
      wins: number;
      draws: number;
      losses: number;
      setsWon: number;
      setsLost: number;
      pointDiff: number;
    }
  >();

  const completed = matches.filter(
    (m) => m.status === "COMPLETED" && m.isOfficial && m.winner
  );

  const addPair = (
    id1: string,
    id2: string,
    outcome: "W" | "D" | "L",
    setsWon: number,
    setsLost: number,
    ptDiff: number
  ) => {
    const [a, b] = id1 < id2 ? [id1, id2] : [id2, id1];
    const p1 = playerMap.get(a);
    const p2 = playerMap.get(b);
    if (!p1 || !p2) return;
    const key = `${a}__${b}`;
    const existing = pairMap.get(key) ?? {
      p1,
      p2,
      played: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      setsWon: 0,
      setsLost: 0,
      pointDiff: 0,
    };
    existing.played += 1;
    if (outcome === "W") existing.wins += 1;
    else if (outcome === "D") existing.draws += 1;
    else existing.losses += 1;
    existing.setsWon += setsWon;
    existing.setsLost += setsLost;
    existing.pointDiff += ptDiff;
    pairMap.set(key, existing);
  };

  for (const m of completed) {
    const resA: "W" | "D" | "L" =
      m.winner === "A" ? "W" : m.winner === "DRAW" ? "D" : "L";
    const resB: "W" | "D" | "L" =
      m.winner === "B" ? "W" : m.winner === "DRAW" ? "D" : "L";

    addPair(
      m.teamAPlayer1Id,
      m.teamAPlayer2Id,
      resA,
      m.setsWonA,
      m.setsWonB,
      m.totalPointsA - m.totalPointsB
    );
    addPair(
      m.teamBPlayer1Id,
      m.teamBPlayer2Id,
      resB,
      m.setsWonB,
      m.setsWonA,
      m.totalPointsB - m.totalPointsA
    );
  }

  return Array.from(pairMap.entries())
    .map(([pairKey, v]) => ({
      pairKey,
      player1: v.p1,
      player2: v.p2,
      played: v.played,
      wins: v.wins,
      draws: v.draws,
      losses: v.losses,
      setsWon: v.setsWon,
      setsLost: v.setsLost,
      pointDiff: v.pointDiff,
      winRate: Number(((v.wins / v.played) * 100).toFixed(1)),
      unbeatenRate: Number((((v.wins + v.draws) / v.played) * 100).toFixed(1)),
      pointsEarned:
        v.wins * winPoints + v.draws * drawPoints + v.losses * lossPoints,
    }))
    .sort((a, b) => {
      if (b.pointsEarned !== a.pointsEarned)
        return b.pointsEarned - a.pointsEarned;
      if (b.winRate !== a.winRate) return b.winRate - a.winRate;
      if (b.pointDiff !== a.pointDiff) return b.pointDiff - a.pointDiff;
      return b.played - a.played;
    });
}

export function computeSeasonAwards(
  standings: PlayerStanding[],
  pairs: PairChemistry[],
  totalCompletedMatchdays: number
): SeasonAward[] {
  const awards: SeasonAward[] = [];
  const active = standings.filter((s) => s.played > 0 || s.attendances > 0);
  if (active.length === 0) return awards;

  // 1. MVP Pemuncak Klasemen
  const mvp = active[0];
  if (mvp && mvp.totalPoints > 0) {
    awards.push({
      id: "mvp",
      title: "MVP Pemuncak Musim",
      subtitle: "Total poin tertinggi (kehadiran + pertandingan)",
      metric: `${mvp.totalPoints} Poin`,
      players: [mvp.player],
    });
  }

  // 2. Paling Rajin Hadir
  const maxAtt = Math.max(...active.map((s) => s.attendances));
  if (maxAtt > 0) {
    const diligent = active.filter((s) => s.attendances === maxAtt);
    awards.push({
      id: "attendance",
      title: "Paling Rajin Hadir",
      subtitle:
        totalCompletedMatchdays > 0
          ? `Hadir ${maxAtt} dari ${totalCompletedMatchdays} sesi`
          : `Total ${maxAtt} kehadiran`,
      metric: `${maxAtt}× Hadir`,
      players: diligent.slice(0, 3).map((d) => d.player),
    });
  }

  // 3. Win Streak Terpanjang
  const maxStreak = Math.max(...active.map((s) => s.longestWinStreak));
  if (maxStreak >= 2) {
    const streakers = active.filter((s) => s.longestWinStreak === maxStreak);
    awards.push({
      id: "streak",
      title: "Win Streak Terpanjang",
      subtitle: "Kemenangan 2-0 beruntun terbanyak",
      metric: `${maxStreak}× Beruntun`,
      players: streakers.slice(0, 2).map((d) => d.player),
    });
  }

  // 4. Mesin Poin (Selisih Skor Terbaik)
  const bestDiff = [...active].sort((a, b) => b.pointDiff - a.pointDiff)[0];
  if (bestDiff && bestDiff.pointDiff > 0) {
    awards.push({
      id: "point-machine",
      title: "Mesin Poin",
      subtitle: "Selisih skor bersih paling dominan",
      metric: `+${bestDiff.pointDiff} Skor`,
      players: [bestDiff.player],
    });
  }

  // 5. Duet Maut
  const qualifiedPairs = pairs.filter((p) => p.played >= 2);
  const topPair = qualifiedPairs[0] ?? pairs[0];
  if (topPair && topPair.wins > 0) {
    awards.push({
      id: "best-duo",
      title: "Duet Maut",
      subtitle: `${topPair.wins}M-${topPair.draws}S-${topPair.losses}K bersama (${topPair.winRate}% WR)`,
      metric: `${topPair.pointDiff >= 0 ? "+" : ""}${topPair.pointDiff} Skor`,
      players: [topPair.player1, topPair.player2],
    });
  }

  // 6. Tak Terkalahkan
  const unbeatens = active.filter((s) => s.played >= 3 && s.losses === 0);
  if (unbeatens.length > 0) {
    awards.push({
      id: "unbeaten",
      title: "Tak Terkalahkan",
      subtitle: "Belum pernah kalah dalam minimal 3 pertandingan resmi",
      metric: `${unbeatens[0].played} Laga`,
      players: unbeatens.slice(0, 3).map((u) => u.player),
    });
  }

  // 7. Spesialis Seri
  const maxDraws = Math.max(...active.map((s) => s.draws));
  if (maxDraws >= 2) {
    const drawKings = active.filter((s) => s.draws === maxDraws);
    awards.push({
      id: "draw-specialist",
      title: "Spesialis Imbang 1-1",
      subtitle: "Jago bikin laga selalu sengit sampai set kedua",
      metric: `${maxDraws}× Seri`,
      players: drawKings.slice(0, 2).map((d) => d.player),
    });
  }

  return awards;
}

export function computePlayerTrends(
  playerId: string,
  season: Season,
  matchdays: MatchdayWithAttendances[],
  matches: Match[]
): PlayerTrendPoint[] {
  const sortedMatchdays = [...matchdays].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  let cumulative = 0;
  return sortedMatchdays.map((md, idx) => {
    const attended = md.attendances.some((a) => a.playerId === playerId);
    const attendancePts = attended ? season.attendancePoints : 0;

    const maxMatchesPerDay =
      season.targetMatchesPerDay > 0 ? season.targetMatchesPerDay : Infinity;

    const mdMatches = sortMatchesChronologically(
      matches.filter(
        (m) =>
          m.matchdayId === md.id &&
          m.status === "COMPLETED" &&
          m.isOfficial &&
          m.winner &&
          (m.teamAPlayer1Id === playerId ||
            m.teamAPlayer2Id === playerId ||
            m.teamBPlayer1Id === playerId ||
            m.teamBPlayer2Id === playerId)
      )
    ).slice(0, maxMatchesPerDay);

    let wins = 0;
    let draws = 0;
    let losses = 0;
    let pointDiff = 0;

    for (const m of mdMatches) {
      const inA =
        m.teamAPlayer1Id === playerId || m.teamAPlayer2Id === playerId;
      if (m.winner === "DRAW") {
        draws += 1;
      } else if ((inA && m.winner === "A") || (!inA && m.winner === "B")) {
        wins += 1;
      } else {
        losses += 1;
      }
      pointDiff += inA
        ? m.totalPointsA - m.totalPointsB
        : m.totalPointsB - m.totalPointsA;
    }

    const matchPts =
      wins * season.winPoints +
      draws * season.drawPoints +
      losses * season.lossPoints;
    const earnedPts = attendancePts + matchPts;
    cumulative += earnedPts;

    const d = new Date(md.date);
    const shortDate = new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
    }).format(d);

    return {
      matchdayId: md.id,
      label: `Sesi #${idx + 1}`,
      date: shortDate,
      attended,
      attendancePts,
      matchPts,
      earnedPts,
      cumulativePts: cumulative,
      wins,
      draws,
      losses,
      pointDiff,
    };
  });
}

export function computeHeadToHead(
  playerA: Player,
  playerB: Player,
  matches: MatchWithRelations[]
): HeadToHeadSummary {
  const completed = sortMatchesChronologically(
    matches.filter((m) => m.status === "COMPLETED" && m.winner)
  ).reverse();

  const versus = {
    played: 0,
    winsA: 0,
    draws: 0,
    winsB: 0,
    setsA: 0,
    setsB: 0,
    pointsA: 0,
    pointsB: 0,
    matches: [] as MatchWithRelations[],
  };

  const asPartners = {
    played: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    setsWon: 0,
    setsLost: 0,
    pointDiff: 0,
    winRate: 0,
    matches: [] as MatchWithRelations[],
  };

  for (const m of completed) {
    const teamA = [m.teamAPlayer1Id, m.teamAPlayer2Id];
    const teamB = [m.teamBPlayer1Id, m.teamBPlayer2Id];
    const aInA = teamA.includes(playerA.id);
    const aInB = teamB.includes(playerA.id);
    const bInA = teamA.includes(playerB.id);
    const bInB = teamB.includes(playerB.id);

    if ((aInA && bInB) || (aInB && bInA)) {
      versus.played += 1;
      versus.matches.push(m);
      if (aInA) {
        versus.setsA += m.setsWonA;
        versus.setsB += m.setsWonB;
        versus.pointsA += m.totalPointsA;
        versus.pointsB += m.totalPointsB;
        if (m.winner === "A") versus.winsA += 1;
        else if (m.winner === "B") versus.winsB += 1;
        else versus.draws += 1;
      } else {
        versus.setsA += m.setsWonB;
        versus.setsB += m.setsWonA;
        versus.pointsA += m.totalPointsB;
        versus.pointsB += m.totalPointsA;
        if (m.winner === "B") versus.winsA += 1;
        else if (m.winner === "A") versus.winsB += 1;
        else versus.draws += 1;
      }
    } else if ((aInA && bInA) || (aInB && bInB)) {
      asPartners.played += 1;
      asPartners.matches.push(m);
      const inA = aInA;
      const won = (inA && m.winner === "A") || (!inA && m.winner === "B");
      const draw = m.winner === "DRAW";
      if (won) asPartners.wins += 1;
      else if (draw) asPartners.draws += 1;
      else asPartners.losses += 1;

      asPartners.setsWon += inA ? m.setsWonA : m.setsWonB;
      asPartners.setsLost += inA ? m.setsWonB : m.setsWonA;
      asPartners.pointDiff += inA
        ? m.totalPointsA - m.totalPointsB
        : m.totalPointsB - m.totalPointsA;
    }
  }

  asPartners.winRate =
    asPartners.played > 0
      ? Number(((asPartners.wins / asPartners.played) * 100).toFixed(1))
      : 0;

  return {
    playerA,
    playerB,
    versus,
    asPartners,
  };
}
