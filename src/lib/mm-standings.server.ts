import { readStandings } from "./stats.server";
import { createPublicDataClient } from "./public-data.server";
import { championshipRows } from "./mm-standings";
import logo from "@/assets/ryhamonoposto-2027.png.asset.json";

const SITE = "https://ryhamonoposto.lovable.app";
export async function readPublicStandings() {
  const sb = createPublicDataClient();
  const standings = await readStandings({});
  const { data: drivers, error } = await sb.from("drivers")
    .select("id,slug,number,current_team_slug,team_slug,boxboxtools_driver_id").order("id");
  if (error) throw error;
  const bySlug = new Map((drivers ?? []).map(d => [d.slug, d]));
  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    season: standings.activeSeason,
    brand: { name: "RyhäMonoposto", logoUrl: `${SITE}${logo.url}`, logoWidth: 1860, logoHeight: 591 },
    drivers: championshipRows(standings.activeSeason ? standings.drivers : [], standings.previousDrivers).map(row => {
      const driver = row.slug ? bySlug.get(row.slug) : undefined;
      return { ...row, id: driver?.id ?? null, boxboxtoolsDriverId: driver?.boxboxtools_driver_id ?? null,
        number: driver?.number ?? null, teamSlug: driver?.current_team_slug ?? driver?.team_slug ?? null,
        profileUrl: row.slug ? `${SITE}/kuljettajat/${encodeURIComponent(row.slug)}` : null };
    }),
    teams: championshipRows(standings.activeSeason ? standings.teams : [], standings.previousTeams).map(row => ({
      ...row, profileUrl: row.slug ? `${SITE}/tiimit/${encodeURIComponent(row.slug)}` : null,
    })),
  };
}
