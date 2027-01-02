import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateDriver } from "@/lib/content.functions";
import { boxboxtoolsDriverId } from "@/lib/mm-standings";
import { toast } from "sonner";

export function BoxboxtoolsDriverLink({ slug, driverId, linkedId }: { slug: string; driverId: string; linkedId: string | null }) {
  const [value, setValue] = useState(linkedId ?? "");
  useEffect(() => { setValue(linkedId ?? ""); }, [linkedId]);
  const save = useServerFn(updateDriver);
  const qc = useQueryClient();
  const mutation = useMutation({ mutationFn: save, onSuccess: async () => {
    await Promise.all([qc.invalidateQueries({ queryKey: ["driver", slug] }), qc.invalidateQueries({ queryKey: ["drivers"] }), qc.invalidateQueries({ queryKey: ["mm-standings"] })]);
    toast.success("Box Box Tools -linkitys tallennettu");
  }, onError: () => toast.error("Tallennus epäonnistui. Tarkista, ettei tunniste ole jo toisella kuljettajalla.") });
  async function copy(id: string) {
    try { await navigator.clipboard.writeText(id); toast.success("Tunniste kopioitu"); }
    catch { toast.error("Kopiointi ei onnistunut. Voit valita ja kopioida tunnisteen käsin."); }
  }
  return <form className="card-dark space-y-3 p-4" onSubmit={e => {
    e.preventDefault();
    const parsed = boxboxtoolsDriverId.safeParse(value.trim() || null);
    if (!parsed.success) { toast.error("Tunnisteessa voi olla kirjaimia, numeroita, alaviivoja ja yhdysviivoja (enintään 128 merkkiä)."); return; }
    mutation.mutate({ data: { slug, boxboxtools_driver_id: parsed.data } });
  }}>
    <h3 className="font-display text-primary">Box Box Tools -linkitys</h3>
    <label className="block space-y-2 text-sm"><span>Box Box Tools Driver ID</span><input value={value} onChange={e => setValue(e.target.value)} maxLength={128} className="min-h-11 w-full rounded border border-primary/30 bg-background px-3" /></label>
    <p className="text-xs text-muted-foreground">Liitä julkisen Box Box Tools -kuljettajan tunniste. Tyhjä kenttä poistaa linkityksen.</p>
    <div className="flex flex-wrap gap-2"><button type="submit" disabled={mutation.isPending} className="min-h-11 rounded border border-primary/40 px-3 text-sm text-primary">{mutation.isPending ? "Tallennetaan…" : "Tallenna linkitys"}</button>{linkedId && <button type="button" onClick={() => copy(linkedId)} className="min-h-11 rounded border border-primary/30 px-3 text-sm">Kopioi Box Box Tools ID</button>}</div>
    <div className="space-y-2 border-t border-primary/20 pt-3"><p className="text-xs text-muted-foreground">RyhäMonoposto Driver ID</p><code className="block break-all text-xs">{driverId}</code><button type="button" onClick={() => copy(driverId)} className="min-h-11 rounded border border-primary/30 px-3 text-sm">Kopioi RyhäMonoposto ID</button></div>
  </form>;
}
