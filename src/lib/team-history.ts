export type TeamStintRole = "race" | "reserve";

export type TeamStint = {
  id: string;
  driver_id: string;
  driver_slug: string;
  driver_name: string;
  team_id: string;
  team_slug: string;
  team_name: string;
  role: TeamStintRole;
  start_year: number;
  end_year: number | null;
  start_race_id: string | null;
  end_race_id: string | null;
  start_race_name?: string | null;
  end_race_name?: string | null;
};

export type StintRace = {
  id: string;
  name: string;
  flag: string | null;
  year: number | null;
  race_date: string | null;
  round_number: number | null;
};

export function stintPeriodLabel(stint: Pick<TeamStint, "start_year" | "end_year" | "start_race_id" | "end_race_id">, races: StintRace[] = []): string {
  const start = races.find(r => r.id === stint.start_race_id);
  const end = races.find(r => r.id === stint.end_race_id);
  if (start || end) {
    const from = start?.name ?? String(stint.start_year);
    const to = end?.name ?? (stint.end_year == null ? "Nykyinen" : String(stint.end_year));
    return from === to ? from : `${from} – ${to}`;
  }
  return stint.end_year == null ? `${stint.start_year}–` : stint.start_year === stint.end_year ? String(stint.start_year) : `${stint.start_year}–${stint.end_year}`;
}

export function compareStintsNewestFirst(a: Pick<TeamStint, "start_year" | "end_year">, b: Pick<TeamStint, "start_year" | "end_year">): number {
  return b.start_year - a.start_year || (b.end_year ?? 9999) - (a.end_year ?? 9999);
}

export function racesForYear(races: StintRace[], year: number): StintRace[] {
  return races.filter(r => r.year === year).sort((a, b) => (a.round_number ?? 999) - (b.round_number ?? 999) || (a.race_date ?? "").localeCompare(b.race_date ?? "") || a.name.localeCompare(b.name, "fi"));
}

export function raceYear(race: { race_date?: string | null; name?: string | null }): number | null {
  const fromDate = race.race_date ? new Date(race.race_date).getUTCFullYear() : NaN;
  if (Number.isInteger(fromDate) && fromDate >= 1900) return fromDate;
  const match = (race.name ?? "").match(/\b(20\d{2})\b/);
  return match ? Number(match[1]) : null;
}
