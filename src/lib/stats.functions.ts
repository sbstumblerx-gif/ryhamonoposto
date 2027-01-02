import type { StatLine } from "./stats-compute";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
export type StandingsResult = {
  drivers: StatLine[];
  teams: StatLine[];
  seasonDrivers: Record<string, StatLine[]>;
  seasonTeams: Record<string, StatLine[]>;
  previousDrivers: StatLine[];
  previousTeams: StatLine[];
  previousSeasonDrivers: Record<string, StatLine[]>;
  previousSeasonTeams: Record<string, StatLine[]>;
  seasons: number[];
  sessionCount: number;
  activeSeason: { slug: string; name: string; year: number } | null;
};

export const getStandings = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ year: z.number().int().nullable().optional() }).parse(d ?? {}))
  .handler(async ({ data }): Promise<StandingsResult> => {
    const { readStandings } = await import("./stats.server");
    return readStandings(data);
  });
