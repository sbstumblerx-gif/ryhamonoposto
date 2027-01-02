import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { mmStandingsQuery, SITE_URL } from "@/lib/page-queries";

export const Route = createFileRoute("/mm-tilanteet")({
  loader: async ({ context }) => { await context.queryClient.ensureQueryData(mmStandingsQuery()); },
  head: () => ({ meta: [
    { title: "MM-tilanteet | RyhäMonoposto" },
    { name: "description", content: "Aktiivisen kauden kuljettajien ja tiimien MM-pisteet ja sijoitusmuutokset." },
    { property: "og:title", content: "MM-tilanteet | RyhäMonoposto" },
    { property: "og:description", content: "Kuljettajien ja tiimien ajantasainen mestaruustilanne." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ], links: [{ rel: "canonical", href: `${SITE_URL}/mm-tilanteet` }] }),
  errorComponent: () => <div className="mx-auto max-w-6xl p-6">MM-tilannetta ei voitu hakea. <Link to="/mm-tilanteet" reloadDocument className="text-primary underline">Yritä uudelleen</Link></div>,
  notFoundComponent: () => <div className="p-6">MM-tilannetta ei löytynyt.</div>,
  component: ChampionshipPage,
});
function ChampionshipPage() {
  const { data, isRefetchError } = useSuspenseQuery(mmStandingsQuery());
  return <section className="mx-auto max-w-6xl space-y-6 px-4 py-6">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <div className="min-w-0"><p className="font-display text-xs uppercase tracking-widest text-primary">{data.season?.name ?? "Ei aktiivista kautta"}</p><h1 className="font-display text-3xl">MM-tilanteet</h1></div>
      <Link to="/tilastot" className="rounded-lg border border-primary/40 px-3 py-3 text-sm text-primary hover:bg-primary/10">Koko tilastot →</Link>
    </div>
    <p className="text-sm text-muted-foreground">Pisteet sisältävät sprintit. Nuolet vertaavat MM-sijoitusta viimeisintä valmistunutta kilpailuviikonloppua edeltäneeseen tilanteeseen. Tiedot päivittyvät automaattisesti.</p>
    {isRefetchError && <p role="status" className="text-sm text-primary">Päivitys epäonnistui. Näytetään viimeisin haettu tilanne.</p>}
    <div className="card-dark border border-primary/20 p-4 text-sm text-muted-foreground">Box Box Toolsin grafiikka liitetään tähän, kun sen julkinen upoteosoite on valmis. MM-tilanne on jo luettavissa alla.</div>
    <div className="grid gap-6 lg:grid-cols-2">
      <ChampionshipTable title="Kuljettajien MM" rows={data.drivers} kind="drivers" />
      <ChampionshipTable title="Tiimien MM" rows={data.teams} kind="teams" />
    </div>
  </section>;
}
type Row = { key: string; slug: string | null; name: string; position: number; points: number; positionChange: number | null };
function ChampionshipTable({ title, rows, kind }: { title: string; rows: Row[]; kind: "drivers" | "teams" }) {
  return <div className="card-dark min-w-0 overflow-hidden"><h2 className="border-b border-primary/30 p-4 font-display text-xl">{title}</h2>
    {rows.length === 0 ? <p className="p-4 text-muted-foreground">Tälle kaudelle ei ole vielä tuloksia.</p> : <table className="w-full text-sm"><caption className="sr-only">{title}</caption><thead className="text-xs text-muted-foreground"><tr><th className="p-3 text-left">Sija</th><th className="p-3 text-left">{kind === "drivers" ? "Kuljettaja" : "Tiimi"}</th><th className="p-3 text-right">Pisteet</th></tr></thead><tbody>{rows.map(row => <tr key={row.key} className="border-t border-primary/10">
      <td className="whitespace-nowrap p-3 font-display">{row.position} <span aria-label={row.positionChange == null ? "Ei vertailusijaa" : `Sijoitusmuutos ${row.positionChange}`} className={row.positionChange && row.positionChange > 0 ? "text-green-400" : row.positionChange && row.positionChange < 0 ? "text-red-400" : "text-muted-foreground"}>{row.positionChange == null || row.positionChange === 0 ? "—" : `${row.positionChange > 0 ? "↑" : "↓"}${Math.abs(row.positionChange)}`}</span></td>
      <td className="break-words p-3">{row.slug ? kind === "drivers" ? <Link to="/kuljettajat/$slug" params={{ slug: row.slug }} className="hover:text-primary">{row.name}</Link> : <Link to="/tiimit/$slug" params={{ slug: row.slug }} className="hover:text-primary">{row.name}</Link> : row.name}</td><td className="p-3 text-right font-display text-lg text-primary">{row.points}</td>
    </tr>)}</tbody></table>}
  </div>;
}
