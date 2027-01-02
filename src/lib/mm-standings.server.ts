import { readStandings } from "./stats.server";
import { createPublicDataClient } from "./public-data.server";
import { championshipRows, splitDriverName, teamGradient } from "./mm-standings";
import logo from "@/assets/ryhamonoposto-2027.png.asset.json";

const SITE = "https://ryhamonoposto.lovable.app";
export async function readPublicStandings() {
  const sb = createPublicDataClient();
  const standings = await readStandings({});
  const { data: drivers, error } = await sb.from("drivers")
    .select("id,slug,name,number,hero_media_url,current_team_slug,team_slug,boxboxtools_driver_id").order("id");
  if (error) throw error;
  const { data: teams, error: teamError } = await sb.from("teams")
    .select("id,slug,logo_url,color_key,boxboxtools_team_id" as any).order("id");
  if (teamError) throw teamError;
  const bySlug = new Map((drivers ?? []).map(d => [d.slug, d]));
  const teamBySlug = new Map((teams ?? []).map(t => [t.slug, t]));
  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    season: standings.activeSeason,
    brand: { name: "RyhäMonoposto", logoUrl: `${SITE}${logo.url}`, logoWidth: 1860, logoHeight: 591 },
    drivers: championshipRows(standings.activeSeason ? standings.drivers : [], standings.previousDrivers).map(row => {
      const driver = row.slug ? bySlug.get(row.slug) : undefined;
      const teamSlug = driver?.current_team_slug ?? driver?.team_slug ?? null;
      const team = teamSlug ? teamBySlug.get(teamSlug) : undefined;
      const { firstName, lastName } = splitDriverName(row.name);
      return { ...row, id: driver?.id ?? null, boxboxtoolsDriverId: driver?.boxboxtools_driver_id ?? null,
        firstName, lastName, headshotUrl: driver?.hero_media_url ?? null,
        number: driver?.number ?? null, teamSlug,
        teamLogoUrl: team?.logo_url ?? null, teamGradient: teamGradient(team?.color_key),
        profileUrl: row.slug ? `${SITE}/kuljettajat/${encodeURIComponent(row.slug)}` : null };
    }),
    teams: championshipRows(standings.activeSeason ? standings.teams : [], standings.previousTeams).map(row => {
      const team = row.slug ? teamBySlug.get(row.slug) : undefined;
      return {
        ...row, id: team?.id ?? null, boxboxtoolsTeamId: team?.boxboxtools_team_id ?? null,
        logoUrl: team?.logo_url ?? null, gradient: teamGradient(team?.color_key),
        profileUrl: row.slug ? `${SITE}/tiimit/${encodeURIComponent(row.slug)}` : null,
      };
    }),
  };
}
