import { Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { listTeams, updateDriver } from "@/lib/content.functions";
import { updateDriverContract, ContractUntil, type ContractUntilValue } from "@/lib/driver-contract.functions";
import { EditableText } from "@/components/EditableText";
import { SmartText } from "@/components/SmartText";
import { useEntityIndex } from "@/components/useEntityIndex";
import { toast } from "sonner";
import { Flag } from "@/components/Flag";
import { TeamStintHistory } from "@/components/TeamStintHistory";

type FormerTeam = { slug: string; from: number; to: number; is_reserve?: boolean };
type Driver = {
  slug: string;
  name: string;
  number: number | null;
  flag: string;
  info_card: string | null;
  current_team_slug: string | null;
  current_team_since: number | null;
  current_team_is_reserve?: boolean | null;
  current_contract_until?: ContractUntilValue | null;
  contract_start_year?: number | null;
  former_teams: FormerTeam[] | null;
};

const YEARS = Array.from({ length: 2100 - 2025 + 1 }, (_, i) => 2025 + i);
const CONTRACT_OPTIONS = ["none", ...Array.from({ length: 2040 - 2026 + 1 }, (_, i) => String(2026 + i)), "unknown"] as ContractUntilValue[];

function contractLabel(value: ContractUntilValue | null | undefined) {
  if (value === "none") return "Ei sopimusta";
  if (value === "unknown") return "Ei tietoa";
  if (value) return value;
  return "Ei asetettu";
}

export function DriverInfoCard({ driver, isAdmin }: { driver: Driver; isAdmin: boolean }) {
  const teamsQ = useQuery({ queryKey: ["teams-list"], queryFn: () => useServerFnListTeams() });
  const teams = teamsQ.data ?? [];
  const teamBySlug = useMemo(() => new Map(teams.map(t => [t.slug, t] as const)), [teams]);
  const save = useServerFn(updateDriver);
  const saveContract = useServerFn(updateDriverContract);
  const qc = useQueryClient();
  const entities = useEntityIndex();
  const former: FormerTeam[] = Array.isArray(driver.former_teams) ? driver.former_teams : [];

  async function patch(p: Partial<Pick<Driver, "info_card" | "current_team_slug" | "current_team_since" | "current_team_is_reserve" | "number" | "flag"> & { former_teams: FormerTeam[] }>) {
    try {
      await save({ data: { slug: driver.slug, ...p } });
      await qc.invalidateQueries({ queryKey: ["driver", driver.slug] });
      toast.success("Tallennettu");
    } catch (e: any) {
      toast.error(e?.message ?? "Tallennus epäonnistui");
    }
  }

  async function patchContract(contractStartYear: number | null, value: ContractUntilValue | null) {
    try {
      await saveContract({ data: { slug: driver.slug, contract_start_year: contractStartYear, current_contract_until: value } });
      await qc.invalidateQueries({ queryKey: ["driver", driver.slug] });
      toast.success("Sopimustieto tallennettu");
    } catch (e: any) {
      toast.error(e?.message ?? "Sopimustiedon tallennus epäonnistui");
    }
  }

  const currentTeam = driver.current_team_slug ? teamBySlug.get(driver.current_team_slug) : null;

  return (
    <div className="space-y-6">
      {/* Header stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label="Numero">
          {isAdmin ? (
            <select value={driver.number ?? ""} onChange={e => patch({ number: Number(e.target.value) })}
              className="w-full bg-black/70 border border-primary/30 rounded p-2 font-display text-lg">
              {Array.from({ length: 99 }, (_, i) => i + 1).map(n => <option key={n} value={n}>#{n}</option>)}
            </select>
          ) : <span className="font-display text-2xl">#{driver.number ?? "—"}</span>}
        </Stat>
        <Stat label="Kansalaisuus">
          {isAdmin ? (
            <input value={driver.flag ?? ""} onChange={e => patch({ flag: e.target.value })}
              placeholder="FIN tai 🇫🇮"
              className="w-full bg-black/70 border border-primary/30 rounded p-2 font-display" />
          ) : <span className="inline-flex items-center"><Flag value={driver.flag} className="h-6 w-auto" />{!driver.flag && "—"}</span>}
        </Stat>
      </div>

      {/* Nykyinen sopimus */}
      <div className="card-dark p-3">
        <div className="text-xs uppercase tracking-widest text-muted-foreground mb-2 font-display">Nykyinen sopimus</div>
        {isAdmin ? (
          <div className="flex flex-wrap gap-2">
            <select
              value={driver.contract_start_year ?? ""}
              onChange={e => patchContract(e.target.value ? Number(e.target.value) : null, driver.current_contract_until ?? null)}
              className="flex-1 min-w-[150px] bg-black/70 border border-primary/30 rounded p-2 font-display"
            >
              <option value="">— Alkamisaika —</option>
              {YEARS.map(year => <option key={year} value={year}>{year}</option>)}
            </select>
            <select
              value={driver.current_contract_until ?? ""}
              onChange={e => patchContract(driver.contract_start_year ?? null, (e.target.value || null) as ContractUntilValue | null)}
              className="flex-1 min-w-[150px] bg-black/70 border border-primary/30 rounded p-2 font-display"
            >
              <option value="">— Päättymisaika —</option>
              {CONTRACT_OPTIONS.map(value => (
                <option key={value} value={value}>{contractLabel(value)}</option>
              ))}
            </select>
          </div>
        ) : (
          <div className="font-display text-lg">
            {driver.contract_start_year ? `Alkoi ${driver.contract_start_year} · ` : ""}
            {contractLabel(driver.current_contract_until)}
          </div>
        )}
      </div>

      <TeamStintHistory driverSlug={driver.slug} isAdmin={isAdmin} />

      {/* Vapaa teksti */}
      <div>
        <div className="text-xs uppercase tracking-widest text-muted-foreground mb-2 font-display">Tietoja</div>
        {isAdmin ? (
          <EditableText value={driver.info_card ?? ""} multiline placeholder="Kirjoita tietoja kuljettajasta…"
            onSave={(v) => patch({ info_card: v })} />
        ) : (
          <SmartText text={driver.info_card || "Ei kuvausta."} entities={entities} className="font-display text-sm leading-6" />
        )}
      </div>
    </div>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="card-dark p-3">
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1 font-display">{label}</div>
      {children}
    </div>
  );
}

function useServerFnListTeams() {
  return listTeams();
}
