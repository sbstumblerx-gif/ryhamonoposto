import { createFileRoute } from "@tanstack/react-router";
import { newsListQuery, SITE_URL } from "@/lib/page-queries";
import { NewsList } from "./uutiset";

export const Route = createFileRoute("/uutiset/")({
  loader: async ({ context }) => {
    await Promise.all([context.queryClient.ensureQueryData(newsListQuery())]);
  },
  head: () => ({
    meta: [
      { title: "Uutiset — RyhäMonoposto" },
      { name: "description", content: "RyhäMonoposto-sarjan uusimmat uutiset, kilpailuraportit ja tiedotteet." },
      { property: "og:title", content: "Uutiset — RyhäMonoposto" },
      { property: "og:description", content: "RyhäMonoposto-sarjan uusimmat uutiset, kilpailuraportit ja tiedotteet." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE_URL}/uutiset` },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/uutiset` }],
  }),
  errorComponent: ({ error }) => <div className="mx-auto max-w-3xl px-4 py-8">Sivun lataus epäonnistui: {error instanceof Error ? error.message : "tuntematon virhe"}</div>,
  notFoundComponent: () => <div className="mx-auto max-w-3xl px-4 py-8">Sivua ei löydy.</div>,
  component: NewsList,
});