import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { getStandings } from "@/lib/stats.functions";
import { statRanks } from "@/lib/stats-compute";

const FIELDS = [
  { key: "points", label: "Pisteet" }, { key: "positionChange", label: "Sijoitusmuutos" }, { key: "wins", label: "Voitot" }, { key: "podiums", label: "Podiumit" }, { key: "poles", label: "Paalupaikat" },
  { key: "driverOfTheDay", label: "Päivän kuljettaja" }, { key: "fastestLaps", label: "Nopeimmat kierrokset" }, { key: "starts", label: "Startit" }, { key: "best", label: "Paras sijoitus" },
  { key: "dnf", label: "DNF" }, { key: "dsq", label: "DSQ" }, { key: "dns", label: "DNS" }, { key: "ret", label: "RET" },
  { key: "sprintPoints", label: "Sprinttipisteet" }, { key: "sprintWins", label: "Sprinttivoitot" }, { key: "sprintPodiums", label: "Sprinttipodiumit" }, { key: "sprintPoles", label: "Sprinttipaalut" },
  { key: "sprintFastestLaps", label: "Sprintin nopeimmat kierrokset" }, { key: "sprintStarts", label: "Sprinttistartit" }, { key: "sprintBest", label: "Sprintin paras sijoitus" },
  { key: "sprintDnf", label: "Sprintti-DNF" }, { key: "sprintDsq", label: "Sprintti-DSQ" }, { key: "sprintDns", label: "Sprintti-DNS" }, { key: "sprintRet", label: "Sprintti-RET" },
] as const;

type Period = "current" | "career" | "selected";

function medalClass(rank: number): string {
  if (rank === 1) return "bg-yellow-500/25 border border-yellow-400/60 text-yellow-200";
  if (rank === 2) return "bg-slate-300/20 border border-slate-300/50 text-slate-100";
  if (rank === 3) return "bg-orange-700/25 border border-orange-500/60 text-orange-200";
  return "";
}

export function EntityStats({ kind, slug }: { kind: "drivers" | "teams"; slug: string }) {
  const fn = useServerFn(getStandings);
  const q = useQuery({
    queryKey: ["standings", "all"],
    queryFn: () => fn({ data: { year: null } }),
    retry: 3,
    retryDelay: attempt => Math.min(1000 * 2 ** attempt, 5000),
    staleTime: 60_000,
  });
  const [period, setPeriod] = useState<Period>("current");
  const [selectedYear, setSelectedYear] = useState<number | null>(null);

  const allRows = kind === "drivers" ? q.data?.drivers ?? [] : q.data?.teams ?? [];
  const allSeasonRows = kind === "drivers" ? q.data?.seasonDrivers ?? {} : q.data?.seasonTeams ?? {};
  const years = useMemo(() => Object.keys(allSeasonRows).map(Number).sort((a, b) => b - a), [allSeasonRows]);
  const activeYear = q.data?.activeSeason?.year ?? years[0] ?? null;
  const chosenYear = selectedYear ?? activeYear ?? years[0] ?? null;
  const currentRows = activeYear == null ? [] : allSeasonRows[String(activeYear)] ?? [];
  const chosenRows = chosenYear == null ? [] : allSeasonRows[String(chosenYear)] ?? [];

  const rows = period === "career" ? allRows : period === "current" ? currentRows : chosenRows;
  const row = rows.find(item => item.slug === slug);
  const rank = row ? statRanks(rows, "points").get(row.key) : null;
  const periodLabel = period === "career" ? "Koko ura" : period === "current" ? (q.data?.activeSeason?.name ?? (activeYear ? String(activeYear) : "Nykyinen kausi")) : String(chosenYear ?? "Valittu kausi");

  if (q.isLoading) return <div className="text-sm text-muted-foreground">Lasketaan tilastoja…</div>;
  if (q.isError) return <div className="text-sm text-muted-foreground">Tilastojen lataus epäonnistui. <button onClick={() => void q.refetch()} className="text-primary underline">Yritä uudelleen</button></div>;

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4" role="group" aria-label="Tilastojen aikaväli">
        {([
          { key: "current", label: "Nykyinen kausi" },
          { key: "career", label: "Koko ura" },
          { key: "selected", label: "Valittu kausi" },
        ] as const).map(item => (
          <button key={item.key} onClick={() => setPeriod(item.key)}
            className={`px-4 py-2 text-xs font-display uppercase tracking-widest rounded border transition ${period === item.key ? "bg-primary text-primary-foreground border-primary" : "border-primary/40 hover:border-primary"}`}>
            {item.label}
          </button>
        ))}
      </div>

      {period === "selected" && (
        <div className="card-dark p-3 mb-4 flex flex-wrap items-center gap-3">
          <label htmlFor="driver-stats-season" className="text-xs font-display uppercase tracking-widest text-primary">Valitse kausi</label>
          <select id="driver-stats-season" value={chosenYear ?? ""} onChange={event => setSelectedYear(Number(event.target.value))}
            className="bg-black/70 border border-primary/30 rounded px-3 py-2 text-sm min-w-[180px]">
            {years.map(year => <option key={year} value={year}>{year}</option>)}
          </select>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <p className="text-xs text-muted-foreground uppercase tracking-widest">{periodLabel}</p>
        {row && rank != null && <span className={`text-xs rounded px-2 py-1 ${medalClass(rank)}`}>Sija {rank} pisteissä</span>}
      </div>

      {!row ? (
        <p className="text-sm text-muted-foreground italic">Tältä aikaväliltä ei löydy vielä tuloksia.</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
          {FIELDS.map(field => {
            const fieldRank = statRanks(rows, field.key).get(row.key);
            const value = row[field.key];
            return (
              <div key={field.key} className="card-dark p-3 text-center min-h-[118px] flex flex-col items-center justify-center">
                <div className="font-display text-2xl text-primary">{field.key === "positionChange" && Number(value) > 0 ? `+${value}` : value ?? "–"}</div>
                <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-2">{field.label}</div>
                {fieldRank != null && <div className="text-[10px] text-muted-foreground leading-5"><span className={`inline-flex items-center rounded px-1.5 py-0.5 ${medalClass(fieldRank)}`}>Sija {fieldRank}</span></div>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
