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
      sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-top-navigation-by-user-activation"
      referrerPolicy="strict-origin-when-cross-origin"
      loading="eager"
      style={{ height: embedHeight }}
      className="block w-full rounded-lg border border-primary/20"
    />
  </section>;
}
