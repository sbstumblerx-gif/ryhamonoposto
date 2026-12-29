import { createFileRoute } from "@tanstack/react-router";
import { racesQuery, seasonsQuery, SITE_URL } from "@/lib/page-queries";
import { RacesIndex } from "./kilpailut";

export const Route = createFileRoute("/kilpailut/")({
  loader: async ({ context }) => {
    await Promise.all([context.queryClient.ensureQueryData(racesQuery()), context.queryClient.ensureQueryData(seasonsQuery())]);
  },
  head: () => ({
    meta: [
      { title: "Kilpailut — RyhäMonoposto" },
      { name: "description", content: "Kaikki RyhäMonoposto-kilpailut, aika-ajot ja tulokset uusimmasta alkaen." },
      { property: "og:title", content: "Kilpailut — RyhäMonoposto" },
      { property: "og:description", content: "Kaikki RyhäMonoposto-kilpailut, aika-ajot ja tulokset uusimmasta alkaen." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE_URL}/kilpailut` },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/kilpailut` }],
  }),
  errorComponent: ({ error }) => <div className="mx-auto max-w-3xl px-4 py-8">Sivun lataus epäonnistui: {error instanceof Error ? error.message : "tuntematon virhe"}</div>,
  notFoundComponent: () => <div className="mx-auto max-w-3xl px-4 py-8">Sivua ei löydy.</div>,
  component: RacesIndex,
});
