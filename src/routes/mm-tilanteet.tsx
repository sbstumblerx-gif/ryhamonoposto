import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { mmStandingsQuery, SITE_URL } from "@/lib/page-queries";

const EMBED_ORIGIN = "https://boxboxtools.lovable.app";
const configuredEmbedUrl = import.meta.env["VITE_BOXBOXTOOLS_STANDINGS_EMBED_URL"];
const standingsEmbedSrc = (() => {
  const url = new URL(configuredEmbedUrl || EMBED_ORIGIN + "/embed/standings?view=drivers");
  if (url.protocol !== "https:" || url.origin !== EMBED_ORIGIN || url.pathname !== "/embed/standings") {
    throw new Error("Box Box Tools standings embed must use the official HTTPS embed URL.");
  }
  return url.href;
})();

export const Route = createFileRoute("/mm-tilanteet")({
  loader: async ({ context }) => { await context.queryClient.ensureQueryData(mmStandingsQuery()); },
  head: () => ({ meta: [
    { title: "MM-tilanteet | RyhäMonoposto" },
    { name: "description", content: "Aktiivisen kauden kuljettajien ja tiimien MM-pisteet ja sijoitusmuutokset." },
    { property: "og:title", content: "MM-tilanteet | RyhäMonoposto" },
    { property: "og:description", content: "Kuljettajien ja tiimien ajantasainen mestaruustilanne." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ], links: [{ rel: "canonical", href: \`\${SITE_URL}/mm-tilanteet\` }] }),
  errorComponent: () => <div className="mx-auto max-w-6xl p-6">MM-tilannetta ei voitu hakea. <Link to="/mm-tilanteet" reloadDocument className="text-primary underline">Yritä uudelleen</Link></div>,
  notFoundComponent: () => <div className="p-6">MM-tilannetta ei löytynyt.</div>,
  component: ChampionshipPage,
});
function ChampionshipPage() {
  const { data, isRefetchError } = useSuspenseQuery(mmStandingsQuery());
  const [embedHeight, setEmbedHeight] = useState(1100);
  useEffect(() => {
    const receiveEmbedHeight = (event: MessageEvent) => {
      if (event.origin !== EMBED_ORIGIN) return;
      const message = event.data as { type?: unknown; height?: unknown } | null;
      if (!message || message.type !== "boxboxtools-standings-height") return;
      if (typeof message.height !== "number" || !Number.isFinite(message.height)) return;
      if (message.height < 200 || message.height > 6000) return;
      setEmbedHeight(Math.ceil(message.height));
    };
    window.addEventListener("message", receiveEmbedHeight);
    return () => window.removeEventListener("message", receiveEmbedHeight);
  }, []);

  return <section className="mx-auto max-w-6xl space-y-6 px-4 py-6">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <div className="min-w-0"><p className="font-display text-xs uppercase tracking-widest text-primary">{data.season?.name ?? "Ei aktiivista kautta"}</p><h1 className="font-display text-3xl">MM-tilanteet</h1></div>
      <Link to="/tilastot" className="rounded-lg border border-primary/40 px-3 py-3 text-sm text-primary hover:bg-primary/10">Koko tilastot →</Link>
    </div>
    <p className="text-sm text-muted-foreground">Pisteet sisältävät sprintit. Nuolet vertaavat MM-sijoitusta viimeisintä valmistunutta kilpailuviikonloppua edeltäneeseen tilanteeseen. Tiedot päivittyvät automaattisesti.</p>
    {isRefetchError && <p role="status" className="text-sm text-primary">Päivitys epäonnistui. Näytetään viimeisin haettu tilanne.</p>}
    <iframe
      title="Box Box Toolsin MM-tilanteet"
      src={standingsEmbedSrc}
      sandbox="allow-scripts allow-forms allow-popups allow-top-navigation-by-user-activation"
      referrerPolicy="strict-origin-when-cross-origin"
      loading="eager"
      style={{ height: embedHeight }}
      className="block w-full rounded-lg border border-primary/20"
    />
  </section>;
}
type Gradient = { from: string; to: string };
type Row = {
  key: string; slug: string | null; name: string; position: number; points: number; positionChange: number | null;
  headshotUrl?: string | null; teamLogoUrl?: string | null; teamGradient?: Gradient;
  logoUrl?: string | null; gradient?: Gradient;
};
function ChampionshipTable({ title, rows, kind }: { title: string; rows: Row[]; kind: "drivers" | "teams" }) {
  return <div className="card-dark min-w-0 overflow-hidden"><h2 className="border-b border-primary/30 p-4 font-display text-xl">{title}</h2>
    {rows.length === 0 ? <p className="p-4 text-muted-foreground">Tälle kaudelle ei ole vielä tuloksia.</p> : <div className="overflow-x-auto"><table className="w-full text-sm"><caption className="sr-only">{title}</caption><thead className="text-xs text-muted-foreground"><tr><th className="p-3 text-left">Sija</th><th className="p-3 text-left">{kind === "drivers" ? "Kuljettaja" : "Tiimi"}</th><th className="p-3 text-right">Pisteet</th></tr></thead><tbody>{rows.map(row => {
      const gradient = kind === "drivers" ? row.teamGradient : row.gradient;
      const logo = kind === "drivers" ? row.teamLogoUrl : row.logoUrl;
      return <tr key={row.key} className="border-t border-primary/10" style={gradient ? { background: \`linear-gradient(90deg, \${gradient.from}44, \${gradient.to}22)\` } : undefined}>
      <td className="whitespace-nowrap p-3 font-display">{row.position} <span aria-label={row.positionChange == null ? "Ei vertailusijaa" : \`Sijoitusmuutos \${row.positionChange}\`} className={row.positionChange && row.positionChange > 0 ? "text-green-400" : row.positionChange && row.positionChange < 0 ? "text-red-400" : "text-muted-foreground"}>{row.positionChange == null || row.positionChange === 0 ? "—" : \`\${row.positionChange > 0 ? "↑" : "↓"}\${Math.abs(row.positionChange)}\`}</span></td>
      <td className="break-words p-3"><span className="flex min-w-0 items-center gap-2">{kind === "drivers" && row.headshotUrl && <img src={row.headshotUrl} alt="" loading="lazy" className="h-8 w-8 shrink-0 rounded-full object-cover" />}{kind === "teams" && logo && <img src={logo} alt="" loading="lazy" className="h-8 w-8 shrink-0 object-contain" />}{row.slug ? kind === "drivers" ? <Link to="/kuljettajat/$slug" params={{ slug: row.slug }} className="min-w-0 hover:text-primary">{row.name}</Link> : <Link to="/tiimit/$slug" params={{ slug: row.slug }} className="min-w-0 hover:text-primary">{row.name}</Link> : row.name}</span></td><td className="p-3 text-right font-display text-lg text-primary">{row.points}</td>
    </tr>;
    })}</tbody></table></div>}
  </div>;
}
