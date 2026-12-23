import { redirect } from "next/navigation";

export default async function LegacyH2HRedirectPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolved = await searchParams;
  const params = new URLSearchParams();
  params.set("tab", "h2h");

  if (typeof resolved.playerA === "string" && resolved.playerA) {
    params.set("playerA", resolved.playerA);
  }
  if (typeof resolved.playerB === "string" && resolved.playerB) {
    params.set("playerB", resolved.playerB);
  }
  if (typeof resolved.seasonId === "string" && resolved.seasonId) {
    params.set("h2hSeason", resolved.seasonId);
  }

  redirect(`/stats?${params.toString()}`);
}
