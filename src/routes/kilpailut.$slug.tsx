import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { raceQuery, racesQuery as allRacesQuery, driversQuery as allDriversQuery, plainSummary, absoluteImage, SITE_URL } from "@/lib/page-queries";
import { getRaceExtras, saveRaceExtra, deleteRaceExtra } from "@/lib/race-extra.functions";
import { SESSION_TYPES } from "@/lib/calendar.functions";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRace, upsertRace, listDrivers, listRaces } from "@/lib/content.functions";
import { updateSprint } from "@/lib/sprint.functions";
import { generateResultList } from "@/lib/ai-results.functions";
import { useEntityIndex } from "@/components/useEntityIndex";
import { SmartText } from "@/components/SmartText";
import { Comments } from "@/components/Comments";
import { MediaUpload } from "@/components/MediaUpload";
import { EditableText } from "@/components/EditableText";
import { RaceHighlights } from "@/components/RaceHighlights";
import { Flag } from "@/components/Flag";
import { DetailBackLink } from "@/components/DetailBackLink";
import { useAdmin } from "@/components/admin-store";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/kilpailut/$slug")({
  loader: async ({ params, context }) => {
    const [r] = await Promise.all([
      context.queryClient.ensureQueryData(raceQuery(params.slug)),
      context.queryClient.ensureQueryData(allDriversQuery()),
      context.queryClient.ensureQueryData(allRacesQuery()),
    ]);
    if (!r) throw notFound();
    return { name: r.name, flag: r.flag, round: r.round_number, date: r.race_date, summary: r.race_content || r.qualifying_content, image: r.race_media_url ?? r.qualifying_media_url };
  },
  head: ({ loaderData: r, params }) => {
    if (!r) return { meta: [{ title: "Kilpailua ei löydy — RyhäMonoposto" }, { name: "robots", content: "noindex" }] };
    const title = `${r.name}${r.round != null ? ` (kierros ${r.round})` : ""} — Kilpailu | RyhäMonoposto`;
    const description = plainSummary(`${r.name}${r.date ? `, ${r.date}` : ""}: aika-ajot ja kilpailun tulokset RyhäMonopostossa. ${r.summary ?? ""}`);
    const image = absoluteImage(r.image);
    const url = `${SITE_URL}/kilpailut/${params.slug}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: image ? "summary_large_image" : "summary" },
        ...(image ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }] : []),
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  errorComponent: ({ error }) => <div className="mx-auto max-w-3xl px-4 py-8">Sivun lataus epäonnistui: {error instanceof Error ? error.message : "tuntematon virhe"}</div>,
  notFoundComponent: () => <div className="mx-auto max-w-3xl px-4 py-8">Kilpailua ei löydy.</div>,
  component: RaceDetail,
});
function youtubeEmbedUrl(url: string | null | undefined): string | null { if (!url) return null; try { const u = new URL(url); let id = ""; if (u.hostname.includes("youtu.be")) id = u.pathname.slice(1); else if (u.searchParams.get("v")) id = u.searchParams.get("v") ?? ""; else if (u.pathname.startsWith("/embed/")) id = u.pathname.split("/embed/")[1] ?? ""; else if (u.pathname.startsWith("/shorts/")) id = u.pathname.split("/shorts/")[1] ?? ""; return id ? `https://www.youtube.com/embed/${id.split(/[?&]/)[0]}` : null; } catch { return null; } }
function YouTubePreview({ url }: { url: string | null | undefined }) { const embed = youtubeEmbedUrl(url); if (!embed) return null; return <div className="mt-2 aspect-video w-full rounded overflow-hidden border border-primary/30 bg-black"><iframe src={embed} title="YouTube-esikatselu" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen className="w-full h-full" /></div>; }

type Session = string;
type SprintRace = { is_sprint_weekend?: boolean | null; sprint_qualifying_content?: string | null; sprint_content?: string | null; sprint_qualifying_media_url?: string | null; sprint_media_url?: string | null; sprint_qualifying_youtube_url?: string | null; sprint_youtube_url?: string | null; sprint_fastest_lap_driver_slug?: string | null };

function RaceDetail() {
  const { slug } = Route.useParams(); const get = useServerFn(getRace); const save = useServerFn(upsertRace); const saveSprint = useServerFn(updateSprint); const list = useServerFn(listDrivers); const listAllRaces = useServerFn(listRaces); const genResults = useServerFn(generateResultList); const qc = useQueryClient(); const admin = useAdmin(); const entities = useEntityIndex();
  const driversQuery = useQuery({ queryKey: ["drivers"], queryFn: () => list() }); const q = useQuery({ queryKey: ["race", slug], queryFn: () => get({ data: { slug } }) }); const racesQuery = useQuery({ queryKey: ["races"], queryFn: () => listAllRaces() });
  const extrasFn = useServerFn(getRaceExtras), saveExtra = useServerFn(saveRaceExtra), delExtra = useServerFn(deleteRaceExtra);
  const raceId = (q.data as any)?.id as string | undefined;
  const ex = useQuery({ queryKey: ["race-extras", raceId], queryFn: () => extrasFn({ data: { race_id: raceId! } }), enabled: !!raceId });
  const [tab, setTab] = useState<Session>("race"); const [aiBusy, setAiBusy] = useState(false);
  if (q.isLoading) return <div className="mx-auto max-w-4xl px-4 py-8">Ladataan…</div>;
  const r = q.data as NonNullable<typeof q.data>; if (!r) return <div className="mx-auto max-w-4xl px-4 py-8">Kilpailua ei löydy.</div>;
  const allRaces = (racesQuery.data ?? []) as Array<{ id: string; slug: string; name: string; flag?: string | null; race_date?: string | null; round_number?: number | null; created_at?: string }>;
  const orderedRaces = [...allRaces].sort((a, b) => {
    const yearA = Number(a.race_date?.slice(0, 4)) || Number(a.name.match(/(20\d\d)/)?.[1] ?? 0);
    const yearB = Number(b.race_date?.slice(0, 4)) || Number(b.name.match(/(20\d\d)/)?.[1] ?? 0);
    if (yearA !== yearB) return yearA - yearB;
    const roundA = a.round_number ?? Number.MAX_SAFE_INTEGER;
    const roundB = b.round_number ?? Number.MAX_SAFE_INTEGER;
    if (roundA !== roundB) return roundA - roundB;
    const dateA = a.race_date ? new Date(a.race_date).getTime() : Number.MAX_SAFE_INTEGER;
    const dateB = b.race_date ? new Date(b.race_date).getTime() : Number.MAX_SAFE_INTEGER;
    if (dateA !== dateB) return dateA - dateB;
    return new Date(a.created_at ?? 0).getTime() - new Date(b.created_at ?? 0).getTime();
  });
  const currentRaceIndex = orderedRaces.findIndex(item => item.slug === slug);
  const previousRace = currentRaceIndex > 0 ? orderedRaces[currentRaceIndex - 1] : null;
  const nextRace = currentRaceIndex >= 0 && currentRaceIndex < orderedRaces.length - 1 ? orderedRaces[currentRaceIndex + 1] : null;
  const isWinterTest = r.round_number === 0; const sprint = r as typeof r & SprintRace; const isSprint = !!sprint.is_sprint_weekend && !isWinterTest; const extras = ex.data?.extras ?? []; const schedule = ex.data?.schedule ?? [];
  const seasonYear = Number((r.race_date ?? "").slice(0, 4)) || Number(r.name.match(/(20\d\d)/)?.[1] ?? 0);
  const hasPractice = !isWinterTest && seasonYear >= 2027;
  const testDays = isWinterTest ? Math.max(1, ...extras.filter(e => e.kind === "test").map(e => e.day_number)) : 0;
  const effectiveTab: Session = isWinterTest ? (/^test[2-5]$/.test(tab) && Number(tab.slice(4)) <= testDays ? tab : "race") : (tab === "practice" && !hasPractice ? "race" : tab);
  const extraKind: "test" | "practice" | null = effectiveTab === "practice" ? "practice" : effectiveTab.startsWith("test") ? "test" : null;
  const extraDay = extraKind === "test" ? Number(effectiveTab.slice(4)) : 1;
  const extra = extraKind ? extras.find(e => e.kind === extraKind && e.day_number === extraDay) : undefined;
  async function patchExtra(p: { content?: string; youtube_url?: string | null }, kind = extraKind!, day = extraDay) { await saveExtra({ data: { race_id: r.id, kind, day_number: day, ...p } }); await qc.invalidateQueries({ queryKey: ["race-extras", r.id] }); toast.success("Tallennettu"); }
  async function addTestDay() { if (testDays >= 5) return; await patchExtra({ content: "" }, "test", testDays + 1); setTab(`test${testDays + 1}`); }
  async function removeTestDay() { const last = extras.find(e => e.kind === "test" && e.day_number === testDays); if (!last || !confirm(`Poistetaanko testipäivä ${testDays}?`)) return; await delExtra({ data: { id: last.id } }); setTab("race"); await qc.invalidateQueries({ queryKey: ["race-extras", r.id] }); }
  const special = r as typeof r & { driver_of_the_day_slug?: string | null; fastest_lap_driver_slug?: string | null };
  async function patch(partial: Partial<{ qualifying_content: string; race_content: string; qualifying_media_url: string | null; race_media_url: string | null; youtube_url: string | null; qualifying_youtube_url: string | null; race_youtube_url: string | null; round_number: number | null; driver_of_the_day_slug: string | null; fastest_lap_driver_slug: string | null }>) {
    await save({ data: { id: r.id, name: r.name, flag: r.flag, race_date: r.race_date, round_number: partial.round_number !== undefined ? partial.round_number : (r.round_number ?? null), qualifying_content: partial.qualifying_content ?? r.qualifying_content ?? "", race_content: partial.race_content ?? r.race_content ?? "", qualifying_media_url: partial.qualifying_media_url ?? r.qualifying_media_url ?? null, race_media_url: partial.race_media_url ?? r.race_media_url ?? null, youtube_url: partial.youtube_url ?? r.youtube_url ?? null, qualifying_youtube_url: partial.qualifying_youtube_url ?? r.qualifying_youtube_url ?? null, race_youtube_url: partial.race_youtube_url ?? r.race_youtube_url ?? null, driver_of_the_day_slug: partial.driver_of_the_day_slug !== undefined ? partial.driver_of_the_day_slug : (special.driver_of_the_day_slug ?? null), fastest_lap_driver_slug: partial.fastest_lap_driver_slug !== undefined ? partial.fastest_lap_driver_slug : (special.fastest_lap_driver_slug ?? null) } as any });
    await qc.invalidateQueries({ queryKey: ["race", slug] }); await qc.invalidateQueries({ queryKey: ["standings"] }); toast.success("Tallennettu");
  }
  async function patchSprint(partial: Partial<SprintRace>) { await saveSprint({ data: { id: r.id, ...partial } }); await qc.invalidateQueries({ queryKey: ["race", slug] }); await qc.invalidateQueries({ queryKey: ["standings"] }); toast.success("Sprinttitiedot tallennettu"); }
  async function toggleSprint() { try { await patchSprint({ is_sprint_weekend: !sprint.is_sprint_weekend }); } catch (e: any) { toast.error(e?.message ?? "Sprinttiviikonlopun muuttaminen epäonnistui"); } }

  const activeContent = effectiveTab === "sprintQualifying" ? (sprint.sprint_qualifying_content ?? "") : effectiveTab === "sprint" ? (sprint.sprint_content ?? "") : effectiveTab === "qualifying" ? (r.qualifying_content ?? "") : (r.race_content ?? "");
  const activeMedia = effectiveTab === "sprintQualifying" ? sprint.sprint_qualifying_media_url : effectiveTab === "sprint" ? sprint.sprint_media_url : effectiveTab === "qualifying" ? r.qualifying_media_url : r.race_media_url;
  const activeYoutube = effectiveTab === "sprintQualifying" ? sprint.sprint_qualifying_youtube_url : effectiveTab === "sprint" ? sprint.sprint_youtube_url : effectiveTab === "qualifying" ? (r.qualifying_youtube_url ?? r.youtube_url) : (r.race_youtube_url ?? r.youtube_url);
  const drivers = driversQuery.data ?? [];
  const sessionLabel = effectiveTab === "sprintQualifying" ? "sprintin aika-ajot" : effectiveTab === "sprint" ? "sprintti" : effectiveTab === "qualifying" ? "aika-ajot" : "kisa";
  const isSprintSession = effectiveTab === "sprintQualifying" || effectiveTab === "sprint";
  const tabs: Session[] = isWinterTest ? ["race", ...Array.from({ length: testDays - 1 }, (_, i) => `test${i + 2}`)] : [...(hasPractice ? ["practice"] : []), ...(isSprint ? ["sprintQualifying", "sprint", "qualifying", "race"] : ["qualifying", "race"])];
  const tabLabel = (k: string) => isWinterTest ? (k === "race" ? "Päivä 1" : `Päivä ${k.slice(4)}`) : k === "practice" ? "Vapaat harjoitukset" : k === "sprintQualifying" ? "Sprintin aika-ajo" : k === "sprint" ? "Sprintti" : k === "qualifying" ? "Aika-ajo" : "Kisa";

  return <div className="mx-auto max-w-4xl px-4 py-8">
    <DetailBackLink to="/kilpailut" label="Palaa kilpailuihin" />
    <nav aria-label="Kilpailujen selaus" className="flex items-center justify-between gap-3 mb-5">
      {previousRace ? <Link to="/kilpailut/$slug" params={{ slug: previousRace.slug }} className="inline-flex items-center gap-2 rounded border border-primary/40 px-3 py-2 text-sm hover:border-primary hover:bg-primary/10 transition" aria-label={`Edellinen kilpailu: ${previousRace.name}`}><span aria-hidden="true">←</span><span className="hidden sm:inline">Edellinen</span></Link> : <span aria-disabled="true" aria-label="Ei edellistä kilpailua" className="px-3 py-2 opacity-30">←</span>}
      <Link to="/kilpailut" className="text-xs uppercase tracking-widest text-muted-foreground hover:text-primary">Kaikki kilpailut</Link>
      {nextRace ? <Link to="/kilpailut/$slug" params={{ slug: nextRace.slug }} className="inline-flex items-center gap-2 rounded border border-primary/40 px-3 py-2 text-sm hover:border-primary hover:bg-primary/10 transition" aria-label={`Seuraava kilpailu: ${nextRace.name}`}><span className="hidden sm:inline">Seuraava</span><span aria-hidden="true">→</span></Link> : <span aria-disabled="true" aria-label="Ei seuraavaa kilpailua" className="px-3 py-2 opacity-30">→</span>}
    </nav>
    <div className="flex items-center gap-3 flex-wrap"><Flag value={r.flag} className="h-8 w-auto" />{r.round_number != null && <span className="font-display text-sm px-2 py-1 rounded border border-primary/60 text-primary">{isWinterTest ? "TALVITESTIT" : `R${r.round_number}`}</span>}<h1 className="font-display uppercase tracking-widest text-2xl md:text-3xl">{r.name}</h1>{isSprint && <img src="/images/sprint/ChatGPT Image 16.9.2026 klo 09.46.02.png" alt="Sprinttiviikonloppu" className="h-10 w-auto max-w-20 object-contain" />}</div>
    <div className="hairline-red mt-3 mb-6" />
    <RaceHighlights raceSlug={slug} />
    {schedule.length > 0 && <section className="card-dark p-3 mb-5"><div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-2">Aikataulu</div><div className="grid gap-1">{schedule.map(s => <Link key={s.id} to="/kalenteri" search={{ date: s.session_date }} className="flex items-center gap-3 rounded px-2 py-2 hover:bg-primary/10 border border-transparent hover:border-primary/30"><span className="font-display text-xs w-8 text-center rounded border border-primary/50 text-primary py-0.5">{s.session_type}</span><span className="text-sm flex-1">{(SESSION_TYPES as any)[s.session_type] ?? s.session_type}</span><span className="text-xs text-muted-foreground capitalize">{new Date(s.session_date + "T12:00:00").toLocaleDateString("fi-FI", { weekday: "short", day: "numeric", month: "numeric", year: "numeric" })}</span><span className="text-primary text-xs">📅</span></Link>)}</div></section>}
    {(tabs.length > 1 || (isWinterTest && admin.isAdmin)) && <div className="flex gap-2 mb-4 overflow-x-auto pb-1">{tabs.map(k => <button key={k} onClick={() => setTab(k)} className={`px-4 py-2 text-xs font-display uppercase tracking-widest rounded border whitespace-nowrap ${effectiveTab === k ? "bg-primary text-primary-foreground border-primary" : "border-primary/40 hover:border-primary"}`}>{tabLabel(k)}</button>)}{isWinterTest && admin.isAdmin && testDays < 5 && <button onClick={() => void addTestDay()} className="px-3 py-2 text-xs font-display uppercase tracking-widest rounded border border-dashed border-primary/50 whitespace-nowrap">+ Testipäivä</button>}{isWinterTest && admin.isAdmin && testDays > 1 && <button onClick={() => void removeTestDay()} className="px-3 py-2 text-xs rounded border border-primary/30 text-muted-foreground whitespace-nowrap">Poista päivä {testDays}</button>}</div>}
    {extraKind ? <>
      {extra?.youtube_url && <YouTubePreview url={extra.youtube_url} />}
      {admin.isAdmin && <div className="card-dark p-3 my-4 space-y-3"><p className="text-xs text-muted-foreground italic">{extraKind === "test" ? `Testipäivä ${extraDay}` : "Vapaat harjoitukset"} — vain tulosliuska, ei vaikuta tilastoihin.</p><div className="flex items-center gap-2"><span className="text-xs uppercase tracking-widest text-muted-foreground">YouTube-linkki</span><input key={`${effectiveTab}-yt-${extra?.youtube_url ?? ""}`} defaultValue={extra?.youtube_url ?? ""} onBlur={e => { const v = e.target.value.trim() || null; if (v !== (extra?.youtube_url ?? null)) void patchExtra({ youtube_url: v }); }} placeholder="https://youtu.be/…" className="flex-1 bg-black/70 border border-primary/30 rounded p-2 text-sm" /></div><EditableText value={extra?.content ?? ""} multiline placeholder="Kirjoita tulosliuska… nimet linkittyvät automaattisesti." onSave={v => patchExtra({ content: v })} /></div>}
      <SmartText text={extra?.content ?? ""} entities={entities} className="text-sm leading-6 mt-4" />
      {!extra?.content && !admin.isAdmin && <p className="text-sm text-muted-foreground">Ei vielä tuloksia.</p>}
    </> : <>
    {activeMedia && <img src={activeMedia} alt="" className="w-full rounded border border-primary/30 mb-4" />}
    {activeYoutube && <YouTubePreview url={activeYoutube} />}
    {admin.isAdmin && <div className="card-dark p-3 mb-4 space-y-3">
      {isWinterTest && <p className="text-xs text-muted-foreground italic">Talvitestit — vain tulosliuska, ei virallista dataa tilastoihin.</p>}
      <div className="flex items-center gap-2"><span className="text-xs uppercase tracking-widest text-muted-foreground">{sessionLabel} — YouTube-linkki</span><input key={`${effectiveTab}-youtube-${activeYoutube ?? ""}`} defaultValue={activeYoutube ?? ""} onBlur={e => { const v = e.target.value.trim() || null; if (isSprintSession) void patchSprint(effectiveTab === "sprintQualifying" ? { sprint_qualifying_youtube_url: v } : { sprint_youtube_url: v }); else void patch(effectiveTab === "qualifying" ? { qualifying_youtube_url: v } : { race_youtube_url: v }); }} placeholder="https://youtu.be/…" className="flex-1 bg-black/70 border border-primary/30 rounded p-2 text-sm" /></div>
      <div className="flex items-center gap-2"><span className="text-xs uppercase tracking-widest text-muted-foreground">Kilpailun järjestysnumero</span><input key={`round-${r.round_number ?? ""}`} type="number" min={0} max={50} defaultValue={r.round_number ?? ""} onBlur={e => { const raw = e.target.value.trim(); const v = raw ? Math.min(50, Math.max(0, Number(raw))) : null; if (v !== (r.round_number ?? null)) void patch({ round_number: v }); }} className="w-24 bg-black/70 border border-primary/30 rounded p-2 text-sm" /></div>
      <div className="border-t border-primary/20 pt-3 flex flex-col sm:flex-row sm:items-center gap-2"><span className="text-xs uppercase tracking-widest text-muted-foreground flex-1">Sprinttiviikonloppu</span><button type="button" onClick={() => void toggleSprint()} className={`text-xs font-display uppercase tracking-widest border rounded px-3 py-2 self-start ${sprint.is_sprint_weekend ? "border-primary bg-primary/15 text-primary" : "border-primary/40 hover:border-primary"}`}>{sprint.is_sprint_weekend ? "Sprinttiviikonloppu ✓" : "Tee sprinttiviikonlopuksi"}</button></div>
      {!isWinterTest && !isSprintSession && <div className="grid grid-cols-1 md:grid-cols-2 gap-3 border-t border-primary/20 pt-3"><label className="space-y-1"><span className="text-xs uppercase tracking-widest text-muted-foreground">Päivän kuljettaja</span><select value={special.driver_of_the_day_slug ?? ""} onChange={e => void patch({ driver_of_the_day_slug: e.target.value || null })} className="w-full bg-black/70 border border-primary/30 rounded p-2 text-sm"><option value="">Ei valittu</option>{drivers.map(d => <option key={d.slug} value={d.slug}>{d.name}</option>)}</select></label><label className="space-y-1"><span className="text-xs uppercase tracking-widest text-muted-foreground">Nopein kierros</span><select value={special.fastest_lap_driver_slug ?? ""} onChange={e => void patch({ fastest_lap_driver_slug: e.target.value || null })} className="w-full bg-black/70 border border-primary/30 rounded p-2 text-sm"><option value="">Ei valittu</option>{drivers.map(d => <option key={d.slug} value={d.slug}>{d.flag} {d.name}</option>)}</select></label></div>}
      {effectiveTab === "sprint" && <div className="border-t border-primary/20 pt-3"><label className="space-y-1 block"><span className="text-xs uppercase tracking-widest text-muted-foreground">Sprintin nopein kierros</span><select value={sprint.sprint_fastest_lap_driver_slug ?? ""} onChange={e => void patchSprint({ sprint_fastest_lap_driver_slug: e.target.value || null })} className="w-full bg-black/70 border border-primary/30 rounded p-2 text-sm"><option value="">Ei valittu</option>{drivers.map(d => <option key={d.slug} value={d.slug}>{d.flag} {d.name}</option>)}</select></label></div>}
      <MediaUpload label={isWinterTest ? "Testikuva" : `${sessionLabel} -kuva`} currentUrl={activeMedia} onUploaded={async url => { if (isSprintSession) { await patchSprint(effectiveTab === "sprintQualifying" ? { sprint_qualifying_media_url: url } : { sprint_media_url: url }); } else { await patch(effectiveTab === "qualifying" ? { qualifying_media_url: url } : { race_media_url: url }); } setAiBusy(true); try { const yearMatch = r.name.match(/(20\d\d)/); const res = await genResults({ data: { image_url: url, session_label: `${r.name} ${sessionLabel}`, year: yearMatch ? Number(yearMatch[1]) : null } }); if (res.text.trim()) { if (isSprintSession) await patchSprint(effectiveTab === "sprintQualifying" ? { sprint_qualifying_content: res.text } : { sprint_content: res.text }); else await patch(effectiveTab === "qualifying" ? { qualifying_content: res.text } : { race_content: res.text }); toast.success("Tekoäly loi tuloslistan — voit muokata sitä"); } } catch (e: any) { toast.error(`Tuloslistan luonti epäonnistui: ${e?.message ?? ""}`); } finally { setAiBusy(false); } }} />
      {aiBusy && <p className="text-xs text-muted-foreground">Tekoäly lukee tuloskuvaa…</p>}
      <EditableText value={activeContent} multiline placeholder={isSprintSession ? "Kirjoita sprintin tulostiedot… nimet linkittyvät automaattisesti." : isWinterTest ? "Kirjoita talvitestien tulosliuska… nimet linkittyvät automaattisesti." : "Kirjoita tulostiedot… nimet linkittyvät automaattisesti."} onSave={v => isSprintSession ? patchSprint(effectiveTab === "sprintQualifying" ? { sprint_qualifying_content: v } : { sprint_content: v }) : patch(effectiveTab === "qualifying" ? { qualifying_content: v } : { race_content: v })} />
    </div>}
    <SmartText text={activeContent} entities={entities} className="text-sm leading-6" />
    </>}
    {!isWinterTest && (special.driver_of_the_day_slug || special.fastest_lap_driver_slug || sprint.sprint_fastest_lap_driver_slug) && <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-2">{special.driver_of_the_day_slug && <div className="card-dark p-3"><div className="text-[10px] uppercase tracking-widest text-muted-foreground">Päivän kuljettaja</div><div className="font-display text-primary mt-1">{drivers.find(d => d.slug === special.driver_of_the_day_slug)?.name ?? "–"}</div></div>}{special.fastest_lap_driver_slug && <div className="card-dark p-3"><div className="text-[10px] uppercase tracking-widest text-muted-foreground">Nopein kierros</div><div className="font-display text-primary mt-1">{drivers.find(d => d.slug === special.fastest_lap_driver_slug)?.name ?? "–"}</div></div>}{sprint.sprint_fastest_lap_driver_slug && <div className="card-dark p-3"><div className="text-[10px] uppercase tracking-widest text-muted-foreground">Sprintin nopein kierros</div><div className="font-display text-primary mt-1">{drivers.find(d => d.slug === sprint.sprint_fastest_lap_driver_slug)?.name ?? "–"}</div></div>}</div>}
    <Comments entityType={`race:${effectiveTab}`} entityId={r.id} />
  </div>;
}
