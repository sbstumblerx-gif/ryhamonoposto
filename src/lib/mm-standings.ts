import { z } from "zod";
import { rankingChanges, sortStandings, type StatLine } from "./stats-compute";

export const boxboxtoolsDriverId = z.string().trim().min(1).max(128).regex(/^[A-Za-z0-9_-]+$/).nullable();

export function championshipRows(current: StatLine[], previous: StatLine[]) {
  const changes = rankingChanges(current, previous, null);
  return sortStandings(current).map((row, index) => ({
    key: row.key, slug: row.slug, name: row.name, position: index + 1,
    points: row.points, positionChange: changes.get(row.key) ?? null,
    wins: row.wins, podiums: row.podiums,
  }));
}
