import type { StintRace, TeamStint, TeamStintRole } from "./team-history";
import { raceYear } from "./team-history";

export async function listTeamStints(input: { driverSlug?: string; teamSlug?: string }) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  let query = supabaseAdmin.from("driver_team_stints").select(
    "id,driver_id,team_id,role,start_year,end_year,start_race_id,end_race_id,drivers!inner(slug,name),teams!inner(slug,name),start_race:races!driver_team_stints_start_race_id_fkey(name),end_race:races!driver_team_stints_end_race_id_fkey(name)"
  );
  if (input.driverSlug) query = query.eq("drivers.slug", input.driverSlug);
  if (input.teamSlug) query = query.eq("teams.slug", input.teamSlug);
  const [{ data, error }, { data: raceRows, error: raceError }] = await Promise.all([
    query.order("start_year", { ascending: false }),
    supabaseAdmin.from("races").select("id,name,flag,race_date,round_number"),
  ]);
  if (error) throw error;
  if (raceError) throw raceError;
  const races: StintRace[] = (raceRows ?? []).map((r: any) => ({ ...r, year: raceYear(r) }));
  return {
    stints: (data ?? []).map((row: any) => ({
      id: row.id, driver_id: row.driver_id, driver_slug: row.drivers.slug, driver_name: row.drivers.name,
      team_id: row.team_id, team_slug: row.teams.slug, team_name: row.teams.name, role: row.role as TeamStintRole,
      start_year: row.start_year, end_year: row.end_year, start_race_id: row.start_race_id, end_race_id: row.end_race_id,
      start_race_name: row.start_race?.name ?? null, end_race_name: row.end_race?.name ?? null,
    })) as TeamStint[],
    races,
  };
}

export async function saveTeamStintRecord(input: {
  id?: string; driver_slug: string; team_slug: string; role: TeamStintRole; start_year: number; end_year: number | null;
  start_race_id: string | null; end_race_id: string | null;
}) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const [{ data: driver, error: driverError }, { data: team, error: teamError }, { data: races, error: racesError }] = await Promise.all([
    supabaseAdmin.from("drivers").select("id,slug,current_team_slug,current_team_since,current_team_is_reserve,former_teams").eq("slug", input.driver_slug).single(),
    supabaseAdmin.from("teams").select("id,slug,current_driver_slugs,former_lineups").eq("slug", input.team_slug).single(),
    supabaseAdmin.from("races").select("id,name,flag,race_date,round_number"),
  ]);
  if (driverError) throw driverError;
  if (teamError) throw teamError;
  if (racesError) throw racesError;
  const raceMap = new Map((races ?? []).map((r: any) => [r.id, { ...r, year: raceYear(r) }] as const));
  const start = input.start_race_id ? raceMap.get(input.start_race_id) : null;
  const end = input.end_race_id ? raceMap.get(input.end_race_id) : null;
  if (input.start_race_id && !start) throw new Error("Alkukilpailua ei löytynyt.");
  if (input.end_race_id && !end) throw new Error("Päätekilpailua ei löytynyt.");
  if (start && start.year !== input.start_year) throw new Error("Alkukilpailun vuosi ei vastaa jakson vuotta.");
  if (end && end.year !== input.end_year) throw new Error("Päätekilpailun vuosi ei vastaa jakson päättymisvuotta.");
  if (start && end) {
    const ordered = [...(races ?? [])].sort((a: any, b: any) =>
      (raceYear(a) ?? 9999) - (raceYear(b) ?? 9999)
      || (a.round_number ?? 999) - (b.round_number ?? 999)
      || (a.race_date ?? "").localeCompare(b.race_date ?? "")
      || a.name.localeCompare(b.name, "fi")
    );
    const startIndex = ordered.findIndex((race: any) => race.id === start.id);
    const endIndex = ordered.findIndex((race: any) => race.id === end.id);
    if (startIndex > endIndex) throw new Error("Alkukilpailu ei voi olla päätekilpailun jälkeen.");
  }
  if (input.end_year != null && input.end_year < input.start_year) throw new Error("Päättymisvuosi ei voi olla alkamisvuotta aiempi.");
  if (input.end_year == null && input.role === "race") {
    const { data: currentRaceSeats, error: seatsError } = await supabaseAdmin.from("driver_team_stints")
      .select("id,driver_id").eq("team_id", team.id).eq("role", "race").is("end_year", null);
    if (seatsError) throw seatsError;
    const occupied = (currentRaceSeats ?? []).filter(row => row.driver_id !== driver.id && row.id !== input.id);
    if (occupied.length >= 2) throw new Error("Tiimillä voi olla enintään kaksi aktiivista kilpakuljettajaa.");
  }
  const previous = input.id
    ? await supabaseAdmin.from("driver_team_stints").select("driver_id,team_id").eq("id", input.id).maybeSingle()
    : null;
  if (previous?.error) throw previous.error;
  const payload = {
    driver_id: driver.id, team_id: team.id, role: input.role, start_year: input.start_year, end_year: input.end_year,
    start_race_id: input.start_race_id, end_race_id: input.end_race_id,
  };
  if (input.end_year == null) {
    let previous = supabaseAdmin.from("driver_team_stints").select("id,start_year").eq("driver_id", driver.id).is("end_year", null);
    if (input.id) previous = previous.neq("id", input.id);
    const { data: openRows, error: openError } = await previous;
    if (openError) throw openError;
    for (const old of openRows ?? []) {
      const closeYear = Math.max(old.start_year, input.start_year);
      const { error: closeError } = await supabaseAdmin.from("driver_team_stints").update({
        end_year: closeYear,
        end_race_id: input.start_race_id,
      }).eq("id", old.id);
      if (closeError) throw closeError;
    }
  }
  const write = input.id
    ? await supabaseAdmin.from("driver_team_stints").update(payload).eq("id", input.id).select().single()
    : await supabaseAdmin.from("driver_team_stints").insert(payload).select().single();
  if (write.error) throw write.error;
  await syncLegacyStints(driver, team, input);
  if (previous?.data && (previous.data.driver_id !== driver.id || previous.data.team_id !== team.id)) {
    const [{ data: oldDriver, error: oldDriverError }, { data: oldTeam, error: oldTeamError }] = await Promise.all([
      supabaseAdmin.from("drivers").select("id,slug,current_team_slug,current_team_since,current_team_is_reserve,former_teams").eq("id", previous.data.driver_id).single(),
      supabaseAdmin.from("teams").select("id,slug,current_driver_slugs,former_lineups").eq("id", previous.data.team_id).single(),
    ]);
    if (oldDriverError) throw oldDriverError;
    if (oldTeamError) throw oldTeamError;
    await syncLegacyStints(oldDriver, oldTeam, input);
  }
  return write.data;
}

async function syncLegacyStints(driver: any, team: any, _input: { driver_slug: string; team_slug: string; role: TeamStintRole; start_year: number; end_year: number | null }) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: driverRows, error: driverRowsError } = await supabaseAdmin
    .from("driver_team_stints").select("role,start_year,end_year,teams!inner(id,slug)")
    .eq("driver_id", driver.id).order("start_year", { ascending: false });
  if (driverRowsError) throw driverRowsError;
  const rows = (driverRows ?? []) as any[];
  const current = rows.find(row => row.end_year == null);
  const former = rows.filter(row => row.end_year != null).map(row => ({
    slug: row.teams.slug, from: row.start_year, to: row.end_year, is_reserve: row.role === "reserve",
  }));
  const { error: driverUpdateError } = await supabaseAdmin.from("drivers").update({
    current_team_slug: current?.teams?.slug ?? null,
    current_team_since: current?.start_year ?? null,
    current_team_is_reserve: current?.role === "reserve",
    former_teams: former,
  }).eq("id", driver.id);
  if (driverUpdateError) throw driverUpdateError;

  const teamIds = [...new Set([team.id, ...rows.map(row => row.teams?.id).filter(Boolean)])];
  for (const teamId of teamIds) {
    const { data: teamRows, error: teamRowsError } = await supabaseAdmin
      .from("driver_team_stints").select("role,start_year,end_year,drivers!inner(slug)")
      .eq("team_id", teamId).order("start_year", { ascending: false });
    if (teamRowsError) throw teamRowsError;
    const entries = (teamRows ?? []) as any[];
    const currentDrivers = entries.filter(row => row.end_year == null && row.role === "race").map(row => row.drivers.slug).slice(0, 2);
    const groups = new Map<string, { from: number; to: number; slugs: string[] }>();
    for (const row of entries.filter(row => row.end_year != null && row.role === "race")) {
      const key = `${row.start_year}:${row.end_year}`;
      const group: { from: number; to: number; slugs: string[] } = groups.get(key) ?? { from: row.start_year, to: row.end_year, slugs: [] };
      if (!group.slugs.includes(row.drivers.slug)) group.slugs.push(row.drivers.slug);
      groups.set(key, group);
    }
    const formerLineups = [...groups.values()].filter(group => group.slugs.length >= 2).map(group => ({
      from: group.from, to: group.to, driver_slugs: [group.slugs[0], group.slugs[1]],
    }));
    const { error: teamUpdateError } = await supabaseAdmin.from("teams")
      .update({ current_driver_slugs: currentDrivers, former_lineups: formerLineups }).eq("id", teamId);
    if (teamUpdateError) throw teamUpdateError;
  }
}

export async function deleteTeamStintRecord(id: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: stint, error: readError } = await supabaseAdmin.from("driver_team_stints").select("driver_id,team_id").eq("id", id).single();
  if (readError) throw readError;
  const { error } = await supabaseAdmin.from("driver_team_stints").delete().eq("id", id);
  if (error) throw error;
  const [{ data: driver }, { data: team }] = await Promise.all([
    supabaseAdmin.from("drivers").select("id,slug,current_team_slug,current_team_since,current_team_is_reserve,former_teams").eq("id", stint.driver_id).single(),
    supabaseAdmin.from("teams").select("id,slug,current_driver_slugs,former_lineups").eq("id", stint.team_id).single(),
  ]);
  if (driver && team) await syncLegacyStints(driver, team, { driver_slug: driver.slug, team_slug: team.slug, role: "race", start_year: 2025, end_year: null });
  return { ok: true };
}
