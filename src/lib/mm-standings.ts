import { z } from "zod";
import { rankingChanges, sortStandings, type StatLine } from "./stats-compute";
import { colorFor } from "./team-colors";

export const boxboxtoolsDriverId = z.string().trim().min(1).max(128).regex(/^[A-Za-z0-9_-]+$/).nullable();
export const boxboxtoolsTeamId = boxboxtoolsDriverId;

export function championshipRows(current: StatLine[], previous: StatLine[]) {
  const changes = rankingChanges(current, previous, null);
  return sortStandings(current).map((row, index) => ({
    key: row.key, slug: row.slug, name: row.name, position: index + 1,
    points: row.points, positionChange: changes.get(row.key) ?? null,
    wins: row.wins, podiums: row.podiums,
  }));
}

export function splitDriverName(name: string) {
  const normalized = name.trim();
  const parts = normalized.split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return { firstName: null, lastName: normalized };
  const [firstName = "", ...lastNameParts] = parts;
  return { firstName, lastName: lastNameParts.join(" ") };
}

export function teamGradient(colorKey: string | null | undefined) {
  return { from: "#000000", to: colorFor(colorKey) };
}
