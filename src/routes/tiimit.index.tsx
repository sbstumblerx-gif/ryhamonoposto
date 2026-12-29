import { createFileRoute } from "@tanstack/react-router";
import { teamsQuery, driversQuery, SITE_URL } from "@/lib/page-queries";
import { TeamsList } from "./tiimit";

export const Route = createFileRoute("/tiimit/")({
  loader: async ({ context }) => {
    await Promise.all([context.queryClient.ensureQueryData(teamsQuery()), context.queryClient.ensureQueryData(driversQuery())]);
  },
  head: () => ({
    meta: [
      { title: "Tiimit — RyhäMonoposto" },
      { name: "description", content: "Kaikki RyhäMonoposto-sarjan tiimit, kuljettajat ja moottoritoimittajat." },
      { property: "og:title", content: "Tiimit — RyhäMonoposto" },
      { property: "og:description", content: "Kaikki RyhäMonoposto-sarjan tiimit, kuljettajat ja moottoritoimittajat." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE_URL}/tiimit` },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/tiimit` }],
  }),
  errorComponent: ({ error }) => <div className="mx-auto max-w-3xl px-4 py-8">Sivun lataus epäonnistui: {error instanceof Error ? error.message : "tuntematon virhe"}</div>,
  notFoundComponent: () => <div className="mx-auto max-w-3xl px-4 py-8">Sivua ei löydy.</div>,
  component: TeamsList,
});