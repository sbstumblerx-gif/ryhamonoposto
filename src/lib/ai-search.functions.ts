import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { compareRaceOrder } from "./stats-compute";
import {
  MENTION_CATEGORY_KEYS,
  SLASH_SECTION_KEYS,
  type AiCatalogItem,
  type AiReferenceCatalog,
  type SlashSection,
} from "./ai-assistant-shared";

const ReferenceInput = z.object({
  category: z.enum(MENTION_CATEGORY_KEYS),
  id: z.string().min(1).max(200),
  label: z.string().min(1).max(200),
});

const AttachmentInput = z.object({
  name: z.string().min(1).max(200),
  mimeType: z.string().min(1).max(120),
  kind: z.enum(["image", "pdf", "text"]),
  dataUrl: z
    .string()
    .max(12_000_000)
    .regex(/^data:(image\/(jpeg|png|webp|gif)|application\/pdf);base64,[A-Za-z0-9+/=]+$/)
    .optional(),
  textContent: z.string().max(120_000).optional(),
});

const AiChatInput = z.object({
  prompt: z.string().trim().max(4000),
  previousQuestions: z.array(z.string().trim().min(1).max(1000)).max(8).optional(),
  pageContext: z.string().max(500).optional(),
  references: z.array(ReferenceInput).max(12).optional(),
  slashSections: z.array(z.enum(SLASH_SECTION_KEYS)).max(7).optional(),
  attachments: z.array(AttachmentInput).max(4).optional(),
}).refine(
  (d) =>
    d.prompt.length > 0 ||
    (d.attachments?.length ?? 0) > 0 ||
    (d.references?.length ?? 0) > 0 ||
    (d.slashSections?.length ?? 0) > 0,
  { message: "Kirjoita viesti tai liitä tiedosto/viittaus." },
);

function formatDriverContract(until: string | null | undefined, startYear: number | null | undefined): string {
  if (until === "none") return "Ei sopimusta";
  if (!until || until === "unknown") return "Ei tietoa";
  return startYear ? `${startYear}–${until}` : `${until} asti`;
}

function formatCircuitContract(status: string, startYear: number | null, endYear: number | null): string {
  if (endYear == null) return "Ei tietoa";
  const range = startYear ? `${startYear}–${endYear}` : `${endYear} asti`;
  return status === "expired" ? `Päättynyt (${range})` : range;
}

function formatTeamEngineContract(
  supplier: string | null,
  startYear: number | null,
  endYear: number | null,
): string {
  if (!supplier && endYear == null) return "Ei määritelty";
  const years = endYear != null ? (startYear ? ` (${startYear}–${endYear})` : ` (${endYear} asti)`) : "";
  return `${supplier ?? "Moottori"}${years}`;
}

export const getAiReferenceCatalog = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async (): Promise<AiReferenceCatalog> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [driversRes, teamsRes, racesRes, newsRes, seasonsRes, cardsRes, circuitsRes, postsRes] =
      await Promise.all([
        supabaseAdmin
          .from("drivers")
          .select("slug, name, number, flag, team_slug, current_team_slug, contract_start_year, current_contract_until")
          .order("name"),
        supabaseAdmin
          .from("teams")
          .select("slug, name, flag, engine_supplier, engine_contract_start_year, engine_contract_year")
          .order("name"),
        supabaseAdmin
          .from("races")
          .select("slug, name, flag, round_number, race_date"),
        supabaseAdmin
          .from("news")
          .select("slug, title, published_at")
          .order("published_at", { ascending: false }),
        supabaseAdmin
          .from("seasons")
          .select("slug, name, sort_order, is_active")
          .order("sort_order", { ascending: false }),
        supabaseAdmin
          .from("cards")
          .select("id, serial_number, card_type, is_booster, driver_slug, team_slug, driver_number, race_name, race_flag, race_position, season_slug, attack, defense, boost")
          .order("created_at", { ascending: false }),
        supabaseAdmin
          .from("circuit_contracts")
          .select("slug, name, contract_status, contract_start_year, contract_year")
          .order("name"),
        supabaseAdmin
          .from("official_entity_posts")
          .select("id, entity_type, entity_slug, author_id, body, created_at")
          .eq("published", true)
          .order("created_at", { ascending: false })
          .limit(150),
      ]);

    const drivers = driversRes.data ?? [];
    const teams = teamsRes.data ?? [];
    const races = [...(racesRes.data ?? [])].sort(compareRaceOrder).reverse();
    const news = newsRes.data ?? [];
    const seasons = [...(seasonsRes.data ?? [])].sort((a, b) => Number(b.is_active) - Number(a.is_active) || b.sort_order - a.sort_order);
    const cards = cardsRes.data ?? [];
    const circuits = circuitsRes.data ?? [];
    const posts = postsRes.data ?? [];

    const teamNameBySlug = new Map(teams.map((t) => [t.slug, t.name] as const));
    const driverNameBySlug = new Map(drivers.map((d) => [d.slug, d.name] as const));

    const userIds = [...new Set(posts.filter((p) => p.entity_type === "user").map((p) => p.author_id ?? p.entity_slug))];
    const { data: profs } = userIds.length
      ? await supabaseAdmin.from("profiles").select("id, display_name").in("id", userIds)
      : { data: [] as Array<{ id: string; display_name: string | null }> };
    const profById = new Map((profs ?? []).map((p) => [p.id, p.display_name ?? "Käyttäjä"] as const));

    const activeYear = seasons.find((s) => s.is_active)?.sort_order ?? null;

    const raceItems: AiCatalogItem[] = races.map((r) => {
      const label = `${r.flag ?? ""} ${r.name}`.trim();
      const sub = [r.round_number != null ? `R${r.round_number}` : null, r.race_date].filter(Boolean).join(" • ");
      return {
        id: r.slug,
        label,
        ...(sub ? { subtitle: sub } : {}),
        searchText: `${r.name} ${r.slug} ${sub}`,
      };
    });

    const driverItems: AiCatalogItem[] = drivers.map((d) => {
      const teamSlug = d.current_team_slug ?? d.team_slug;
      const teamName = teamSlug ? (teamNameBySlug.get(teamSlug) ?? teamSlug) : "";
      const label = `${d.flag ?? ""} ${d.name}`.trim();
      const sub = [d.number != null ? `#${d.number}` : null, teamName].filter(Boolean).join(" • ");
      return {
        id: d.slug,
        label,
        ...(sub ? { subtitle: sub } : {}),
        searchText: `${d.name} ${d.slug} ${d.number ?? ""} ${teamName}`,
      };
    });

    const seasonItems: AiCatalogItem[] = seasons.map((s) => ({
      id: s.slug,
      label: s.name,
      ...(s.is_active ? { badge: "Aktiivinen" } : {}),
      searchText: `${s.name} ${s.slug} ${s.sort_order}`,
    }));

    const cardItems: AiCatalogItem[] = cards.map((c) => {
      const subject = c.driver_slug
        ? (driverNameBySlug.get(c.driver_slug) ?? c.driver_slug)
        : c.team_slug
          ? (teamNameBySlug.get(c.team_slug) ?? c.team_slug)
          : c.race_name ?? "Kortti";
      const label = `#${c.serial_number} ${subject}`;
      const stat = c.is_booster
        ? `Booster +${c.boost ?? 0}`
        : `ATK ${c.attack ?? 0} / DEF ${c.defense ?? 0}`;
      const sub = [c.card_type, c.season_slug, c.race_name, stat].filter(Boolean).join(" • ");
      return {
        id: c.id,
        label,
        subtitle: sub,
        badge: c.card_type,
        searchText: `${c.serial_number} ${subject} ${c.card_type} ${c.driver_slug ?? ""} ${c.team_slug ?? ""} ${c.race_name ?? ""} ${c.season_slug ?? ""}`,
      };
    });

    const teamItems: AiCatalogItem[] = teams.map((t) => ({
      id: t.slug,
      label: `${t.flag ?? ""} ${t.name}`.trim(),
      ...(t.engine_supplier ? { subtitle: t.engine_supplier } : {}),
      searchText: `${t.name} ${t.slug} ${t.engine_supplier ?? ""}`,
    }));

    const newsItems: AiCatalogItem[] = news.map((n) => ({
      id: n.slug,
      label: n.title,
      subtitle: n.published_at.slice(0, 10),
      searchText: `${n.title} ${n.slug} ${n.published_at.slice(0, 10)}`,
    }));

    const contractItems: AiCatalogItem[] = [
      ...circuits.map((c) => {
        const effectiveStatus = c.contract_year == null ? "unknown" : activeYear != null && c.contract_year < activeYear ? "expired" : "active";
        const sub = `Rata • ${formatCircuitContract(effectiveStatus, c.contract_start_year, c.contract_year)}`;
        return {
          id: `circuit:${c.slug}`,
          label: c.name,
          subtitle: sub,
          badge: "Rata",
          searchText: `${c.name} ${c.slug} rata track circuit ${sub}`,
        };
      }),
      ...drivers.map((d) => {
        const sub = `Kuljettaja • ${formatDriverContract(d.current_contract_until, d.contract_start_year)}`;
        return {
          id: `driver:${d.slug}`,
          label: `${d.flag ?? ""} ${d.name}`.trim(),
          subtitle: sub,
          badge: "Kuljettaja",
          searchText: `${d.name} ${d.slug} kuljettaja driver ${sub}`,
        };
      }),
      ...teams.map((t) => {
        const sub = `Moottorisopimus • ${formatTeamEngineContract(t.engine_supplier, t.engine_contract_start_year, t.engine_contract_year)}`;
        return {
          id: `team:${t.slug}`,
          label: `${t.flag ?? ""} ${t.name}`.trim(),
          subtitle: sub,
          badge: "Tiimi",
          searchText: `${t.name} ${t.slug} tiimi team moottori engine ${t.engine_supplier ?? ""} ${sub}`,
        };
      }),
    ];

    const postItems: AiCatalogItem[] = posts.map((p) => {
      const author =
        p.entity_type === "driver"
          ? (driverNameBySlug.get(p.entity_slug) ?? p.entity_slug)
          : p.entity_type === "team"
            ? (teamNameBySlug.get(p.entity_slug) ?? p.entity_slug)
            : p.entity_type === "series"
              ? "RyhäMonoposto"
              : (profById.get(p.author_id ?? p.entity_slug) ?? "Käyttäjä");
      const cleanBody = p.body.replace(/\s+/g, " ").trim();
      const snippet = cleanBody ? (cleanBody.length > 72 ? `${cleanBody.slice(0, 72)}…` : cleanBody) : "[Mediapostaus]";
      return {
        id: p.id,
        label: snippet,
        subtitle: `${author} • ${p.created_at.slice(0, 10)}`,
        searchText: `${cleanBody} ${author} ${p.created_at.slice(0, 10)}`,
      };
    });

    return {
      race: raceItems,
      driver: driverItems,
      season: seasonItems,
      card: cardItems,
      team: teamItems,
      news: newsItems,
      contract: contractItems,
      post: postItems,
    };
  });

function parseAiPayload(raw: string) {
  const cleaned = raw
    .trim()
    .replace(/^\`\`\`(?:json)?\\s*/i, "")
    .replace(/\\s*\`\`\`$/i, "")
    .trim();

  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed.answer === "string") {
      return {
        answer: parsed.answer,
        sourceKeys: Array.isArray(parsed.sourceKeys)
          ? parsed.sourceKeys.filter((x: unknown): x is string => typeof x === "string")
          : [],
      };
    }
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        const parsed = JSON.parse(cleaned.slice(start, end + 1));
        if (parsed && typeof parsed.answer === "string") {
          return {
            answer: parsed.answer,
            sourceKeys: Array.isArray(parsed.sourceKeys)
              ? parsed.sourceKeys.filter((x: unknown): x is string => typeof x === "string")
              : [],
          };
        }
      } catch {
        // Fall through to plain-text compatibility below.
      }
    }
  }

  return { answer: raw.trim(), sourceKeys: [] as string[] };
}

export const aiChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => AiChatInput.parse(d))
  .handler(async ({ data }) => {
    const key = process.env["GOOGLE_AI_API_KEY"];
    if (!key) throw new Error("Google AI Studio -avain puuttuu.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [drivers, teams, races, news, seasons, media, cards, circuits, posts] = await Promise.all([
      supabaseAdmin.from("drivers").select("slug, name, number, flag, team_slug, content, info_card, current_team_slug, current_team_since, contract_start_year, current_contract_until, former_teams"),
      supabaseAdmin.from("teams").select("slug, name, flag, color_key, content, info_card, current_driver_slugs, former_lineups, engine_supplier, engine_contract_start_year, engine_contract_year"),
      supabaseAdmin.from("races").select("slug, name, flag, race_date, round_number, is_sprint_weekend, qualifying_content, race_content, sprint_qualifying_content, sprint_content, fastest_lap_driver_slug, driver_of_the_day_slug, youtube_url, qualifying_youtube_url, race_youtube_url"),
      supabaseAdmin.from("news").select("slug, title, excerpt, content, hero_media_url, published_at").order("published_at", { ascending: false }),
      supabaseAdmin.from("seasons").select("slug, name, sort_order, is_active"),
      supabaseAdmin.from("media_items").select("scope, url, caption").order("created_at", { ascending: false }).limit(30),
      supabaseAdmin.from("cards").select("id, serial_number, card_type, is_booster, driver_slug, team_slug, driver_number, race_name, race_flag, race_position, season_slug, attack, defense, boost, image_url"),
      supabaseAdmin.from("circuit_contracts").select("slug, name, contract_status, contract_start_year, contract_year"),
      supabaseAdmin.from("official_entity_posts").select("id, entity_type, entity_slug, author_id, body, media_url, created_at").eq("published", true).order("created_at", { ascending: false }).limit(120),
    ]);

    const sortedRaces = [...(races.data ?? [])].sort(compareRaceOrder);
    const driverRows = drivers.data ?? [];
    const teamRows = teams.data ?? [];
    const newsRows = news.data ?? [];
    const seasonRows = seasons.data ?? [];
    const cardRows = cards.data ?? [];
    const circuitRows = circuits.data ?? [];
    const postRows = posts.data ?? [];

    const userIds = [...new Set(postRows.filter((p) => p.entity_type === "user").map((p) => p.author_id ?? p.entity_slug))];
    const { data: profs } = userIds.length
      ? await supabaseAdmin.from("profiles").select("id, display_name").in("id", userIds)
      : { data: [] as Array<{ id: string; display_name: string | null }> };
    const profById = new Map((profs ?? []).map((p) => [p.id, p.display_name ?? "Käyttäjä"] as const));
    const teamNameBy = new Map(teamRows.map((t) => [t.slug, t.name] as const));
    const driverNameBy = new Map(driverRows.map((d) => [d.slug, d.name] as const));

    const enrichedPosts = postRows.map((p) => ({
      id: p.id,
      author:
        p.entity_type === "driver"
          ? (driverNameBy.get(p.entity_slug) ?? p.entity_slug)
          : p.entity_type === "team"
            ? (teamNameBy.get(p.entity_slug) ?? p.entity_slug)
            : p.entity_type === "series"
              ? "RyhäMonoposto"
              : (profById.get(p.author_id ?? p.entity_slug) ?? "Käyttäjä"),
      entity_type: p.entity_type,
      body: p.body,
      created_at: p.created_at,
      has_media: Boolean(p.media_url),
    }));

    const contractsCorpus = {
      circuit_contracts: circuitRows,
      driver_contracts: driverRows.map((d) => ({
        slug: d.slug,
        name: d.name,
        current_team_slug: d.current_team_slug,
        contract_start_year: d.contract_start_year,
        current_contract_until: d.current_contract_until,
      })),
      team_engine_contracts: teamRows.map((t) => ({
        slug: t.slug,
        name: t.name,
        engine_supplier: t.engine_supplier,
        engine_contract_start_year: t.engine_contract_start_year,
        engine_contract_year: t.engine_contract_year,
      })),
    };

    const focusedSections: Record<string, unknown> = {};
    const slashList: SlashSection[] = data.slashSections ?? [];
    for (const sec of slashList) {
      if (sec === "teams") focusedSections["teams"] = teamRows;
      if (sec === "drivers") focusedSections["drivers"] = driverRows;
      if (sec === "news") focusedSections["news"] = newsRows;
      if (sec === "contracts") focusedSections["contracts"] = contractsCorpus;
      if (sec === "races") focusedSections["races"] = sortedRaces;
      if (sec === "cards") focusedSections["cards"] = cardRows;
      if (sec === "posts") focusedSections["posts"] = enrichedPosts;
    }

    const referencedObjects: Array<{ category: string; label: string; data: unknown }> = [];
    for (const ref of data.references ?? []) {
      if (ref.category === "race") {
        const found = sortedRaces.find((r) => r.slug === ref.id);
        if (found) referencedObjects.push({ category: "race", label: ref.label, data: found });
      } else if (ref.category === "driver") {
        const found = driverRows.find((d) => d.slug === ref.id);
        if (found) referencedObjects.push({ category: "driver", label: ref.label, data: found });
      } else if (ref.category === "season") {
        const found = seasonRows.find((s) => s.slug === ref.id);
        if (found) {
          const yearMatch = String(found.sort_order);
          const seasonRaces = sortedRaces.filter((r) => r.name.includes(yearMatch) || r.slug.includes(yearMatch));
          referencedObjects.push({ category: "season", label: ref.label, data: { season: found, races: seasonRaces } });
        }
      } else if (ref.category === "card") {
        const found = cardRows.find((c) => c.id === ref.id);
        if (found) referencedObjects.push({ category: "card", label: ref.label, data: found });
      } else if (ref.category === "team") {
        const found = teamRows.find((t) => t.slug === ref.id);
        if (found) referencedObjects.push({ category: "team", label: ref.label, data: found });
      } else if (ref.category === "news") {
        const found = newsRows.find((n) => n.slug === ref.id);
        if (found) referencedObjects.push({ category: "news", label: ref.label, data: found });
      } else if (ref.category === "contract") {
        const [kind, slug] = ref.id.split(":");
        if (kind === "circuit") {
          const found = circuitRows.find((c) => c.slug === slug);
          if (found) referencedObjects.push({ category: "contract (circuit)", label: ref.label, data: found });
        } else if (kind === "driver") {
          const found = contractsCorpus.driver_contracts.find((d) => d.slug === slug);
          if (found) referencedObjects.push({ category: "contract (driver)", label: ref.label, data: found });
        } else if (kind === "team") {
          const found = contractsCorpus.team_engine_contracts.find((t) => t.slug === slug);
          if (found) referencedObjects.push({ category: "contract (team engine)", label: ref.label, data: found });
        }
      } else if (ref.category === "post") {
        const found = enrichedPosts.find((p) => p.id === ref.id);
        if (found) referencedObjects.push({ category: "post", label: ref.label, data: found });
      }
    }

    const corpus = {
      drivers: driverRows,
      teams: teamRows,
      races: sortedRaces,
      news: newsRows,
      seasons: seasonRows,
      cards: cardRows.slice(0, 60).map(({ image_url: _img, ...rest }) => rest),
      contracts: contractsCorpus,
      posts: enrichedPosts.slice(0, 40),
      media_index: (media.data ?? []).map(m => ({ scope: m.scope, caption: m.caption })),
    };

    const sourceCatalog = [
      ...driverRows.map(d => ({ key: `driver:${d.slug}`, title: `${d.flag ?? ""} ${d.name}`.trim(), url: `/kuljettajat/${d.slug}` })),
      ...teamRows.map(t => ({ key: `team:${t.slug}`, title: t.name, url: `/tiimit/${t.slug}` })),
      ...sortedRaces.map(r => ({ key: `race:${r.slug}`, title: `${r.flag ?? ""} ${r.name}`.trim(), url: `/kilpailut/${r.slug}` })),
      ...newsRows.map(n => ({ key: `news:${n.slug}`, title: n.title, url: `/uutiset/${n.slug}` })),
      ...seasonRows.map(s => ({ key: `season:${s.slug}`, title: `Kausi ${s.name}`, url: `/tilastot/${s.slug}` })),
      { key: "section:contracts", title: "Sopimukset", url: "/sopimukset" },
      { key: "section:cards", title: "Korttikokoelma", url: "/kokoelma" },
      { key: "section:posts", title: "Postaukset", url: "/postaukset" },
    ];

    const userAttachments = data.attachments ?? [];
    const hasUserAttachments = userAttachments.length > 0;

    const imageBlocks = hasUserAttachments
      ? []
      : (media.data ?? [])
          .filter(m => m.url && /\.(png|jpe?g|webp|gif)(\?|$)/i.test(m.url))
          .slice(0, 10)
          .map(m => ({ type: "image_url", image_url: { url: m.url } }));

    if (!hasUserAttachments) {
      for (const n of newsRows.slice(0, 5)) {
        if (n.hero_media_url && /\.(png|jpe?g|webp|gif)(\?|$)/i.test(n.hero_media_url)) {
          imageBlocks.push({ type: "image_url", image_url: { url: n.hero_media_url } });
        }
      }
    }

    const contextLine = data.pageContext
      ? `\n\nSivun konteksti: ${data.pageContext} — priorisoi tämän sivun sisältöä. Jos sivulta ei löydy vastausta, hae sitä muualta sivuston datasta.`
      : "";

    const systemPrompt = `Olet RyhäMonoposto-sarjan keskusteleva AI-tila. Vastaa suomeksi (tai käyttäjän käyttämällä kielellä jos hän pyytää). Käytä annetun sivuston dataa sekä käyttäjän mahdollisesti liittämiä tiedostoja ja kuvia. Kun käyttäjä liittää tiedoston tai kuvan, analysoi, lue ja selitä se selkeästi ja hyödyllisesti. Kun käyttäjä viittaa @-kohteisiin tai /-osioihin, priorisoi ensisijaisesti näiden kohteiden ja osioiden täydellistä dataa. Jos tietoa ei löydy, sano se rehellisesti.

Kuljettajien sopimukset: jokaisella kuljettajalla voi olla kenttä current_contract_until. Arvo "none" tarkoittaa, ettei kuljettajalla ole sopimusta. Arvo "unknown" tarkoittaa, ettei sopimuksen pituudesta ole tietoa. Vuosiluku 2026–2040 tarkoittaa, että nykyinen sopimus on voimassa kyseisen kauden loppuun. Kun kysytään kuljettajan sopimuksen pituudesta, tarkista aina ensisijaisesti tämä kenttä. Älä keksi sopimuksen päättymisvuotta tai päättele sitä uutisista, jos rekisterissä on arvo. Jos arvo on "unknown" tai puuttuu, kerro että sivuston rekisterissä ei ole varmaa tietoa. "Ei sopimusta" ei tarkoita automaattisesti, että kuljettaja olisi ilman ajopaikkaa.

Kilpailujen järjestys: kilpailut on annettu jo oikeassa kronologisessa järjestyksessä. Järjestys määräytyy ensin kauden vuosiluvun mukaan (pienin vuosi ensin) ja saman kauden sisällä round_number-kentän mukaan (pienin ensin). Älä koskaan käytä päivämäärää, aakkosjärjestystä tai listan muuta järjestystä aikajanan perusteena. Kun kerrot kausien kulusta tai aikajanasta, noudata täsmälleen tätä järjestystä.

Lähteet: sinulla on käytössäsi alla oleva sourceCatalog. Vastauksen lopussa ei tarvitse kirjoittaa lähdeluetteloa. Palauta aina vain JSON muodossa {"answer":"...","sourceKeys":["driver:slug","race:slug",...]}. sourceKeys-listaan valitse vain ne lähteet, joiden sisältöön oikeasti perustit vastauksesi. Jos vastaus perustuu useaan kohteeseen, listaa kaikki olennaiset lähteet. Älä keksi sourceKey-arvoja. Jos et käyttänyt tiettyä lähdettä, jätä se pois.${contextLine}`;

    const historyBlock = data.previousQuestions?.length
      ? `Aiemmat kysymykseni tässä keskustelussa:\n${data.previousQuestions.map((q, idx) => `${idx + 1}. ${q}`).join("\n")}\n\n`
      : "";

    const focusedParts: string[] = [];
    if (referencedObjects.length > 0) {
      focusedParts.push(`Käyttäjän valitsemat @-viittaukset (ensisijainen fokus):\n${JSON.stringify(referencedObjects).slice(0, 45000)}`);
    }
    if (slashList.length > 0) {
      focusedParts.push(
        `Käyttäjän valitsemat /-osiot (${slashList.map((s) => `/${s}`).join(", ")}) — hae kattavasti näistä osioista:\n${JSON.stringify(focusedSections).slice(0, 65000)}`,
      );
    }

    const userMessageParts: Array<{ type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }> = [];
    const textAttachmentBlocks: string[] = [];
    for (const att of userAttachments) {
      if ((att.kind === "image" || att.kind === "pdf") && att.dataUrl) {
        userMessageParts.push({ type: "image_url", image_url: { url: att.dataUrl } });
      } else if (att.kind === "text" && att.textContent) {
        textAttachmentBlocks.push(`[Liitetiedosto: ${att.name} (${att.mimeType})]\n${att.textContent.slice(0, 30000)}`);
      }
    }

    const effectivePrompt = data.prompt || (hasUserAttachments ? "Analysoi ja selitä liitteenä olevat tiedostot." : "Kerro valituista kohteista.");
    const combinedUserText = [
      historyBlock.trim(),
      ...focusedParts,
      ...textAttachmentBlocks,
      `Uusi kysymys:\n${effectivePrompt}`,
    ]
      .filter(Boolean)
      .join("\n\n");

    userMessageParts.unshift({ type: "text", text: combinedUserText });

    const messages = [
      { role: "system" as const, content: systemPrompt },
      {
        role: "user" as const,
        content: [
          { type: "text", text: `Sivuston tämänhetkinen data:\n${JSON.stringify(corpus).slice(0, 70000)}\n\nsourceCatalog:\n${JSON.stringify(sourceCatalog)}` },
          ...imageBlocks,
        ],
      },
      { role: "user" as const, content: userMessageParts },
    ];

    const callGoogle = (model: string) =>
      fetch("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model,
          reasoning_effort: "low",
          messages,
        }),
      });

    let resp = await callGoogle("gemini-3.5-flash");
    if (resp.status === 503 || resp.status === 429) {
      resp = await callGoogle("gemini-3.5-flash-lite");
    }
    if (!resp.ok) {
      throw new Error(`Google AI -pyyntö epäonnistui (${resp.status}). Tarkista avaimen käyttöoikeudet ja käyttökiintiö.`);
    }
    const json = await resp.json();
    const parsed = parseAiPayload(String(json.choices?.[0]?.message?.content ?? ""));
    const allowed = new Set(sourceCatalog.map(s => s.key));
    const sources = parsed.sourceKeys
      .filter((key: string) => allowed.has(key))
      .map((key: string) => sourceCatalog.find(s => s.key === key))
      .filter((source: any): source is { key: string; title: string; url: string } => Boolean(source))
      .map(({ title, url }: { title: string; url: string }) => ({ title, url }));

    return { answer: parsed.answer, sources };
  });
