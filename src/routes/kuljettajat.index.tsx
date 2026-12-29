import { createFileRoute } from "@tanstack/react-router";
import { driversQuery, teamsQuery, SITE_URL } from "@/lib/page-queries";
import { DriversList } from "./kuljettajat";

export const Route = createFileRoute("/kuljettajat/")({
  loader: async ({ context }) => {
    await Promise.all([context.queryClient.ensureQueryData(driversQuery()), context.queryClient.ensureQueryData(teamsQuery())]);
  },
  head: () => ({
    meta: [
      { title: "Kuljettajat — RyhäMonoposto" },
      { name: "description", content: "Kaikki RyhäMonoposto-sarjan kuljettajat, numerot ja tiimit." },
      { property: "og:title", content: "Kuljettajat — RyhäMonoposto" },
      { property: "og:description", content: "Kaikki RyhäMonoposto-sarjan kuljettajat, numerot ja tiimit." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE_URL}/kuljettajat` },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/kuljettajat` }],
  }),
  errorComponent: ({ error }) => <div className="mx-auto max-w-3xl px-4 py-8">Sivun lataus epäonnistui: {error instanceof Error ? error.message : "tuntematon virhe"}</div>,
  notFoundComponent: () => <div className="mx-auto max-w-3xl px-4 py-8">Sivua ei löydy.</div>,
  component: DriversList,
});