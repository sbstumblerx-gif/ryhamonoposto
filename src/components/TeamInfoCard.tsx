import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { updateTeam } from "@/lib/content.functions";
import { EditableText } from "@/components/EditableText";
import { SmartText } from "@/components/SmartText";
import { useEntityIndex } from "@/components/useEntityIndex";
import { toast } from "sonner";
import { Flag } from "@/components/Flag";
import { TeamStintHistory } from "@/components/TeamStintHistory";

type Team = {
  slug: string;
  name: string;
  flag: string;
  info_card: string | null;
};

export function TeamInfoCard({ team, isAdmin }: { team: Team; isAdmin: boolean }) {
  const save = useServerFn(updateTeam);
  const qc = useQueryClient();
  const entities = useEntityIndex();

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

