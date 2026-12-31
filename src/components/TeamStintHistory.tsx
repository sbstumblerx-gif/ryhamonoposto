import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { listTeams, listDrivers } from "@/lib/content.functions";
import { listTeamStints, saveTeamStint, deleteTeamStint } from "@/lib/team-history.functions";
import { compareStintsNewestFirst, racesForYear, stintPeriodLabel, type TeamStint } from "@/lib/team-history";

type Props = { driverSlug?: string; teamSlug?: string; isAdmin: boolean };

export function TeamStintHistory({ driverSlug, teamSlug, isAdmin }: Props) {
  const list = useServerFn(listTeamStints);
  const save = useServerFn(saveTeamStint);
  const remove = useServerFn(deleteTeamStint);
  const teamsFn = useServerFn(listTeams);
  const driversFn = useServerFn(listDrivers);
  const qc = useQueryClient();
  const key = driverSlug ? ["driver-team-stints", driverSlug] : ["team-driver-stints", teamSlug];
  const q = useQuery({ queryKey: key, queryFn: () => list({ data: { driverSlug, teamSlug } }) });
  const teamsQ = useQuery({ queryKey: ["teams"], queryFn: () => teamsFn() });
  const driversQ = useQuery({ queryKey: ["drivers"], queryFn: () => driversFn() });
  const data = q.data;
  const [editing, setEditing] = useState<TeamStint | null>(null);
  const [selectedDriver, setSelectedDriver] = useState("");
  const [selectedTeam, setSelectedTeam] = useState("");
  const [role, setRole] = useState<"race" | "reserve">("race");
  const [startYear, setStartYear] = useState(2026);
  const [endYear, setEndYear] = useState("");
  const [precise, setPrecise] = useState(false);
  const [startRace, setStartRace] = useState("");
  const [endRace, setEndRace] = useState("");

  const teams = teamsQ.data ?? [];
  const drivers = driversQ.data ?? [];
  const races = data?.races ?? [];
  const stints = useMemo(() => [...(data?.stints ?? [])].sort(compareStintsNewestFirst), [data?.stints]);
  const startOptions = racesForYear(races, startYear);
  const endOptions = endYear ? racesForYear(races, Number(endYear)) : [];

  function beginEdit(stint?: TeamStint) {
    setEditing(stint ?? null);
    setSelectedDriver(stint?.driver_slug ?? driverSlug ?? "");
    setSelectedTeam(stint?.team_slug ?? teamSlug ?? "");
    setRole(stint?.role ?? "race");
    setStartYear(stint?.start_year ?? 2026);
    setEndYear(stint?.end_year == null ? "" : String(stint.end_year));
    setPrecise(!!(stint?.start_race_id || stint?.end_race_id));
    setStartRace(stint?.start_race_id ?? "");
    setEndRace(stint?.end_race_id ?? "");
  }

  async function submit() {
    try {
      await save({ data: {
        ...(editing ? { id: editing.id } : {}),
        driver_slug: selectedDriver,
        team_slug: selectedTeam,
        role,
        start_year: startYear,
        end_year: endYear ? Number(endYear) : null,
        start_race_id: precise ? startRace || null : null,
        end_race_id: precise ? endRace || null : null,
      } });
      await qc.invalidateQueries({ queryKey: key });
      await qc.invalidateQueries({ queryKey: ["driver", selectedDriver] });
      await qc.invalidateQueries({ queryKey: ["team", selectedTeam] });
      await qc.invalidateQueries({ queryKey: ["team-stints-all"] });
      await qc.invalidateQueries({ queryKey: ["drivers"] });
      await qc.invalidateQueries({ queryKey: ["teams"] });
      setEditing(null);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Tallennus epäonnistui.");
    }
  }

  async function deleteRow(id: string) {
    if (!window.confirm("Poistetaanko tämä tiimijakso?")) return;
    try {
      await remove({ data: { id } });
      await qc.invalidateQueries({ queryKey: key });
      await qc.invalidateQueries({ queryKey: ["team-stints-all"] });
      if (driverSlug) await qc.invalidateQueries({ queryKey: ["driver", driverSlug] });
      if (teamSlug) await qc.invalidateQueries({ queryKey: ["team", teamSlug] });
      await qc.invalidateQueries({ queryKey: ["drivers"] });
      await qc.invalidateQueries({ queryKey: ["teams"] });
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Poisto epäonnistui.");
    }
  }

  const grouped = useMemo(() => {
    const groups = new Map<string, TeamStint[]>();
    for (const stint of stints) {
      const key = `${stint.start_year}:${stint.end_year ?? "current"}:${stint.start_race_id ?? ""}:${stint.end_race_id ?? ""}`;
      const group = groups.get(key) ?? [];
      group.push(stint);
      groups.set(key, group);
    }
    return [...groups.entries()].sort((a, b) => compareStintsNewestFirst(a[1][0], b[1][0]));
  }, [stints]);

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display uppercase tracking-widest text-sm text-primary">{driverSlug ? "Tiimihistoria" : "Kuljettajahistoria"}</h3>
        {isAdmin && <button onClick={() => beginEdit()} className="rounded bg-primary px-3 py-2 text-xs font-display uppercase tracking-widest text-primary-foreground">+ Lisää jakso</button>}
      </div>
      {q.isLoading ? <p className="text-sm text-muted-foreground">Ladataan historiaa…</p> : stints.length === 0 ? <p className="text-sm italic text-muted-foreground">Ei kirjattuja tiimijaksoja.</p> : driverSlug ? (
        <div className="space-y-2">
          {stints.map(stint => <article key={stint.id} className="card-dark flex flex-wrap items-center justify-between gap-3 p-3">
            <div className="min-w-0">
              <Link to="/tiimit/$slug" params={{ slug: stint.team_slug }} className="font-display uppercase tracking-widest text-primary hover:underline">{stint.team_name}</Link>
              <div className="text-xs text-muted-foreground">{stintPeriodLabel(stint, races)} · {stint.role === "reserve" ? "Varakuljettaja" : "Kilpakuljettaja"}</div>
            </div>
            {isAdmin && <div className="flex gap-2"><button onClick={() => beginEdit(stint)} className="text-xs underline">Muokkaa</button><button onClick={() => deleteRow(stint.id)} className="text-xs text-red-400 underline">Poista</button></div>}
          </article>)}
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([periodKey, rows]) => <section key={periodKey}>
            <h4 className="mb-2 font-display uppercase tracking-widest text-xs">{stintPeriodLabel(rows[0], races)}</h4>
            <div className="space-y-2">{rows.map(stint => <article key={stint.id} className="card-dark flex flex-wrap items-center justify-between gap-3 p-3">
              <div className="text-sm">
                <Link to="/kuljettajat/$slug" params={{ slug: stint.driver_slug }} className="font-display uppercase tracking-widest text-primary hover:underline">{stint.driver_name}</Link>
                <span className="mx-2 text-muted-foreground">·</span>{stint.role === "reserve" ? "Varakuljettaja" : "Kilpakuljettaja"}
              </div>
              {isAdmin && <div className="flex gap-2"><button onClick={() => beginEdit(stint)} className="text-xs underline">Muokkaa</button><button onClick={() => deleteRow(stint.id)} className="text-xs text-red-400 underline">Poista</button></div>}
            </article>)}</div>
          </section>)}
        </div>
      )}
      {isAdmin && (
        <div className="card-dark space-y-3 p-3">
          <div className="font-display text-xs uppercase tracking-widest">{editing ? "Muokkaa tiimijaksoa" : "Uusi tiimijakso"}</div>
          {!driverSlug && <label className="block text-xs text-muted-foreground">Kuljettaja<select value={selectedDriver} onChange={e => setSelectedDriver(e.target.value)} className="mt-1 w-full rounded border border-primary/30 bg-black p-2 text-sm">{drivers.map(d => <option key={d.slug} value={d.slug}>{d.name}</option>)}</select></label>}
          {!teamSlug && <label className="block text-xs text-muted-foreground">Tiimi<select value={selectedTeam} onChange={e => setSelectedTeam(e.target.value)} className="mt-1 w-full rounded border border-primary/30 bg-black p-2 text-sm">{teams.map(t => <option key={t.slug} value={t.slug}>{t.name}</option>)}</select></label>}
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs text-muted-foreground">Rooli<select value={role} onChange={e => setRole(e.target.value as "race" | "reserve")} className="mt-1 w-full rounded border border-primary/30 bg-black p-2"><option value="race">Kilpakuljettaja</option><option value="reserve">Varakuljettaja</option></select></label>
            <label className="text-xs text-muted-foreground">Alkuvuosi<select value={startYear} onChange={e => { setStartYear(Number(e.target.value)); setStartRace(""); }} className="mt-1 w-full rounded border border-primary/30 bg-black p-2">{Array.from({length:76},(_,i)=>2025+i).map(y=><option key={y} value={y}>{y}</option>)}</select></label>
            <label className="text-xs text-muted-foreground">Päättymisvuosi<select value={endYear} onChange={e => { setEndYear(e.target.value); setEndRace(""); }} className="mt-1 w-full rounded border border-primary/30 bg-black p-2"><option value="">Nykyinen</option>{Array.from({length:76},(_,i)=>2025+i).map(y=><option key={y} value={y}>{y}</option>)}</select></label>
          </div>
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={precise} onChange={e => setPrecise(e.target.checked)} />Määritä tarkemmin kilpailuvälillä</label>
          {precise && <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <label className="text-xs text-muted-foreground">Alkukilpailu<select value={startRace} onChange={e => setStartRace(e.target.value)} className="mt-1 w-full rounded border border-primary/30 bg-black p-2"><option value="">Ei määritetty</option>{startOptions.map(r=><option key={r.id} value={r.id}>{r.round_number ? `R${r.round_number} · ` : ""}{r.name}</option>)}</select></label>
            <label className="text-xs text-muted-foreground">Päätekilpailu<select value={endRace} onChange={e => setEndRace(e.target.value)} className="mt-1 w-full rounded border border-primary/30 bg-black p-2"><option value="">Ei määritetty</option>{endOptions.map(r=><option key={r.id} value={r.id}>{r.round_number ? `R${r.round_number} · ` : ""}{r.name}</option>)}</select></label>
          </div>}
          <div className="flex gap-2"><button onClick={submit} disabled={!selectedDriver || !selectedTeam} className="rounded bg-primary px-3 py-2 text-xs font-display uppercase text-primary-foreground disabled:opacity-50">Tallenna</button><button onClick={() => setEditing(null)} className="rounded border border-primary/40 px-3 py-2 text-xs">Peruuta</button></div>
        </div>
      )}
    </section>
  );
}
