import { createFileRoute } from "@tanstack/react-router";
import { readPublicStandings } from "@/lib/mm-standings.server";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
export const Route = createFileRoute("/api/public/standings")({
  server: { handlers: {
    OPTIONS: async () => new Response(null, { status: 204, headers: cors }),
    GET: async () => {
      try {
        return Response.json(await readPublicStandings(), { headers: { ...cors, "Cache-Control": "public, max-age=30" } });
      } catch (error) {
        console.error("Public standings read failed", error);
        return Response.json({ error: "MM-tilanteen haku epäonnistui" }, { status: 503, headers: { ...cors, "Cache-Control": "no-store" } });
      }
    },
  } },
});
