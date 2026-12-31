import { Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { listDrivers, updateTeam } from "@/lib/content.functions";
import { EditableText } from "@/components/EditableText";
import { SmartText } from "@/components/SmartText";
import { useEntityIndex } from "@/components/useEntityIndex";
import { toast } from "sonner";
import { Flag } from "@/components/Flag";
import { TeamStintHistory } from "@/components/TeamStintHistory";

type TeamLineup = { from: number; to: number; driver_slugs: [string, string] };
type Team = {
  slug: string;
  name: string;
  flag: string;
  info_card: string | null;
  current_driver_slugs: unknown;
  former_lineups: unknown;
};

const YEARS = Array.from({ length: 2100 - 2025 + 1 }, (_, i) => 2025 + i);

export function TeamInfoCard({ team, isAdmin }: { team: Team; isAdmin: boolean }) {
  const list = useServerFn(listDrivers);
  const save = useServerFn(updateTeam);
  const qc = useQueryClient();
  const entities = useEntityIndex();
  const driversQ = useQuery({ queryKey: ["drivers"], queryFn: () => list() });
  const drivers = driversQ.data ?? [];
  const driverBySlug = useMemo(() => new Map(drivers.map((driver) => [driver.slug, driver] as const)), [drivers]);
  const current = asDriverPair(team.current_driver_slugs);
  const lineups = asLineups(team.former_lineups);

  async function patch(p: Partial<Pick<Team, "flag" | "info_card"> & { color_key: string; current_driver_slugs: string[]; former_lineups: TeamLineup[] }>) {
    await save({ data: { slug: team.slug, ...p } });
    await qc.invalidateQueries({ queryKey: ["team", team.slug] });
    await qc.invalidateQueries({ queryKey: ["teams"] });
    toast.success("Tallennettu");
  }

  function driverSelect(value: string, onChange: (slug: string) => void) {
    return (
      <select value={value} onChange={(event) => onChange(event.target.value)} className="bg-black/70 border border-primary/30 rounded p-2 font-display flex-1 min-w-[160px]">
        <option value="">Ei aktiivinen</option>
        {drivers.map((driver) => <option key={driver.slug} value={driver.slug}>{driver.name}</option>)}
      </select>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="card-dark p-3">
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1 font-display">Kansalaisuus</div>
          {isAdmin ? (
            <input value={team.flag ?? ""} onChange={(event) => patch({ flag: event.target.value })} placeholder="FIN tai 🇫🇮" className="w-full bg-black/70 border border-primary/30 rounded p-2 font-display" />
          ) : <span className="inline-flex items-center"><Flag value={team.flag} className="h-6 w-auto" />{!team.flag && "—"}</span>}
        </div>
        {isAdmin && (
          <div className="card-dark p-3">
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1 font-display">Tiimin väri</div>
            <input type="color"
              value={(team as any).color_key?.startsWith?.("#") ? (team as any).color_key : "#ef2929"}
              onChange={(e) => patch({ color_key: e.target.value } as any)}
              className="h-10 w-full bg-black border border-primary/30 rounded cursor-pointer" />
          </div>
        )}
      </div>

      <TeamStintHistory teamSlug={team.slug} isAdmin={isAdmin} />

      <section>
        <div className="text-xs uppercase tracking-widest text-muted-foreground mb-2 font-display">Pikatietokortti</div>
        {isAdmin ? (
          <EditableText value={team.info_card ?? ""} multiline placeholder="Kirjoita tiimin pikatiedot… nimet linkittyvät automaattisesti." onSave={(value) => patch({ info_card: value })} />
        ) : (
          <SmartText text={team.info_card || "Ei pikatietoja."} entities={entities} className="font-display text-sm leading-6" />
        )}
      </section>
    </div>
  );
}

function asDriverPair(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").slice(0, 2) : [];
}

function asLineups(value: unknown): TeamLineup[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as { from?: unknown; to?: unknown; driver_slugs?: unknown };
    if (typeof row.from !== "number" || typeof row.to !== "number" || !Array.isArray(row.driver_slugs)) return [];
    const pair = row.driver_slugs.filter((driver): driver is string => typeof driver === "string").slice(0, 2);
    if (pair.length < 2) return [];
    return [{ from: row.from, to: row.to, driver_slugs: [pair[0], pair[1]] as [string, string] }];
  });
}