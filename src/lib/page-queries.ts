import { getPublicStandings } from "./mm-standings.functions";
import { queryOptions } from "@tanstack/react-query";
import {
  getDriver, getNews, getRace, getTeam, listDrivers, listNews, listRaces, listTeams,
} from "@/lib/content.functions";
import { listSeasons } from "@/lib/seasons.functions";
import { listTeamStints } from "@/lib/team-history.functions";

// Shared by route loaders (server render) and page components, so the keys stay identical.
export const newsListQuery = () => queryOptions({ queryKey: ["news"], queryFn: () => listNews() });
export const newsQuery = (slug: string) => queryOptions({ queryKey: ["news", slug], queryFn: () => getNews({ data: { slug } }) });
export const driversQuery = () => queryOptions({ queryKey: ["drivers"], queryFn: () => listDrivers() });
export const driverQuery = (slug: string) => queryOptions({ queryKey: ["driver", slug], queryFn: () => getDriver({ data: { slug } }) });
export const teamsQuery = () => queryOptions({ queryKey: ["teams"], queryFn: () => listTeams() });
export const teamQuery = (slug: string) => queryOptions({ queryKey: ["team", slug], queryFn: () => getTeam({ data: { slug } }) });
export const racesQuery = () => queryOptions({ queryKey: ["races"], queryFn: () => listRaces() });
export const raceQuery = (slug: string) => queryOptions({ queryKey: ["race", slug], queryFn: () => getRace({ data: { slug } }) });
export const seasonsQuery = () => queryOptions({ queryKey: ["seasons"], queryFn: () => listSeasons() });

export const SITE_URL = "https://ryhamonoposto.lovable.app";

/** Plain-text summary for meta descriptions: strips markdown images/links/markup. */
export function plainSummary(text: string | null | undefined, max = 160): string {
  const s = (text ?? "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/[#*_`>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s;
}

export function absoluteImage(url: string | null | undefined): string | null {
  return url && /^https:\/\//.test(url) ? url : null;
}

export const driverTeamStintsQuery = (driverSlug: string) => queryOptions({ queryKey: ["driver-team-stints", driverSlug], queryFn: () => listTeamStints({ data: { driverSlug } }) });
export const teamDriverStintsQuery = (teamSlug: string) => queryOptions({ queryKey: ["team-driver-stints", teamSlug], queryFn: () => listTeamStints({ data: { teamSlug } }) });

export const mmStandingsQuery = () => queryOptions({ queryKey: ["mm-standings"], queryFn: () => getPublicStandings(), staleTime: 30_000, refetchInterval: 30_000 });
