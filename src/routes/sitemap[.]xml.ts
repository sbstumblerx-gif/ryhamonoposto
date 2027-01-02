import { createFileRoute } from "@tanstack/react-router";
import { readPublicTable } from "@/lib/public-data.server";

const SITE = "https://ryhamonoposto.lovable.app";
const STATIC_PATHS = [
  "/", "/mika-on-ryhamonoposto", "/kuljettajat", "/tiimit", "/kilpailut", "/uutiset",
  "/mm-tilanteet", "/tilastot", "/kalenteri",
] as const;

function xmlEscape(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

async function getAllSlugs(table: "drivers" | "teams" | "races" | "news") {
  const rows: any[] = [];
  for (let offset = 0; offset < 10000; offset += 1000) {
    const page = await readPublicTable(table, 1000, offset);
    rows.push(...page);
    if (page.length < 1000) break;
  }
  return rows
    .filter(row => typeof row.slug === "string" && row.slug.length > 0)
    .map(row => ({
      url: `${SITE}/${table === "drivers" ? "kuljettajat" : table === "teams" ? "tiimit" : table === "races" ? "kilpailut" : "uutiset"}/${encodeURIComponent(row.slug)}`,
      lastmod: row.updated_at ?? row.published_at ?? row.created_at ?? null,
    }));
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const collections = await Promise.all([
            getAllSlugs("drivers"),
            getAllSlugs("teams"),
            getAllSlugs("races"),
            getAllSlugs("news"),
          ]);
          const entries = [
            ...STATIC_PATHS.map(path => ({ url: `${SITE}${path}`, lastmod: null })),
            ...collections.flat(),
          ];
          const body = `<?xml version="1.0" encoding="UTF-8"?>\n` +
            `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
            entries.map(entry => {
              const lastmod = entry.lastmod && !Number.isNaN(Date.parse(String(entry.lastmod)))
                ? `<lastmod>${xmlEscape(new Date(String(entry.lastmod)).toISOString())}</lastmod>`
                : "";
              return `  <url><loc>${xmlEscape(entry.url)}</loc>${lastmod}</url>`;
            }).join("\n") +
            "\n</urlset>";
          return new Response(body, {
            headers: {
              "Content-Type": "application/xml; charset=utf-8",
              "Cache-Control": "public, max-age=3600, s-maxage=3600",
            },
          });
        } catch {
          return new Response("Sitemap generation failed", {
            status: 500,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          });
        }
      },
    },
  },
});
