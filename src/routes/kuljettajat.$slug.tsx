import { createFileRoute, useNavigate, notFound } from "@tanstack/react-router";
import { driverQuery, teamsQuery, plainSummary, absoluteImage, SITE_URL } from "@/lib/page-queries";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getDriver, updateDriver, deleteDriver } from "@/lib/content.functions";
import { useEntityIndex } from "@/components/useEntityIndex";
import { SmartText } from "@/components/SmartText";
import { Comments } from "@/components/Comments";
import { MediaUpload } from "@/components/MediaUpload";
import { EditableText } from "@/components/EditableText";
import { EntityStats } from "@/components/EntityStats";
import { DriverRaceHistory } from "@/components/RaceHistory";
import { DriverInfoCard } from "@/components/DriverInfoCard";
import { Flag } from "@/components/Flag";
import { FollowButton } from "@/components/FollowButton";
import { useAdmin } from "@/components/admin-store";
import { gradientFor } from "@/lib/team-colors";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/kuljettajat/$slug")({
  loader: async ({ params, context }) => {
    const [d, teams] = await Promise.all([
      context.queryClient.ensureQueryData(driverQuery(params.slug)),
      context.queryClient.ensureQueryData(teamsQuery()),
    ]);
    if (!d) throw notFound();
    const teamSlug = d.current_team_slug ?? d.team_slug;
    const team = teams.find((t) => t.slug === teamSlug);
    return { name: d.name, number: d.number, teamName: team?.name ?? null, content: d.content, hero: d.hero_media_url };
  },
  head: ({ loaderData: d, params }) => {
    if (!d) return { meta: [{ title: "Kuljettajaa ei löydy — RyhäMonoposto" }, { name: "robots", content: "noindex" }] };
    const title = `${d.name}${d.number != null ? ` #${d.number}` : ""} — Kuljettaja | RyhäMonoposto`;
    const intro = `${d.name} on RyhäMonoposto-sarjan kuljettaja${d.teamName ? ` tiimissä ${d.teamName}` : ""}.`;
    const description = plainSummary(`${intro} ${d.content ?? ""}`);
    const image = absoluteImage(d.hero);
    const url = `${SITE_URL}/kuljettajat/${params.slug}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "profile" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: image ? "summary_large_image" : "summary" },
        ...(image ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }] : []),
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  errorComponent: ({ error }) => <div className="mx-auto max-w-3xl px-4 py-8">Sivun lataus epäonnistui: {error instanceof Error ? error.message : "tuntematon virhe"}</div>,
  notFoundComponent: () => <div className="mx-auto max-w-3xl px-4 py-8">Kuljettajaa ei löydy.</div>,
  component: DriverPage,
});

const TABS = [
  { key: "info", label: "Tietokortti" },
  { key: "stats", label: "Tilastot" },
  { key: "history", label: "Kisahistoria" },
] as const;

function DriverPage() {
  const { slug } = Route.useParams();
  const get = useServerFn(getDriver);
  const save = useServerFn(updateDriver);
  const del = useServerFn(deleteDriver);
  const qc = useQueryClient();
  const admin = useAdmin();
  const entities = useEntityIndex();
  const navigate = useNavigate();
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("info");

  const q = useQuery({ ...driverQuery(slug), queryFn: () => get({ data: { slug } }) });
  if (q.isLoading) return <div className="mx-auto max-w-4xl px-4 py-8">Ladataan…</div>;
  const d = q.data;
  if (!d) return <div className="mx-auto max-w-4xl px-4 py-8">Kuljettajaa ei löydy.</div>;

  async function patch(p: Partial<{ content: string; hero_media_url: string | null }>) {
    await save({ data: { slug, ...p } });
    await qc.invalidateQueries({ queryKey: ["driver", slug] });
    toast.success("Tallennettu");
  }

  async function removeDriver() {
    if (!d) return;
    if (!confirm(`Poistetaanko ${d.name} kokonaan? Tätä ei voi perua.`)) return;
    await del({ data: { id: d.id } });
    await qc.invalidateQueries({ queryKey: ["drivers"] });
    toast.success("Kuljettaja poistettu");
    navigate({ to: "/kuljettajat" });
  }

  return (
    <div>
      <div className="w-full py-14 border-b border-primary/40" style={{ background: gradientFor(d.color_key) }}>
        <div className="mx-auto max-w-4xl px-4 flex items-center gap-4">
          <span className="font-display text-6xl md:text-7xl">#{d.number}</span>
          <div>
            <div><Flag value={d.flag} className="h-7 w-auto" /></div>
            <h1 className="font-display uppercase tracking-widest text-2xl md:text-4xl">{d.name}</h1>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-4xl px-4 py-8">
        <div className="mb-4"><FollowButton kind="driver" slug={slug} name={d.name} /></div>
        {d.hero_media_url && <img src={d.hero_media_url} alt={d.name} className="w-full rounded border border-primary/30 mb-4" />}
        {admin.isAdmin && (
          <div className="card-dark p-3 mb-4 space-y-3">
            <MediaUpload currentUrl={d.hero_media_url} onUploaded={(url) => patch({ hero_media_url: url })} label="Pääkuva" />
            <EditableText value={d.content ?? ""} multiline placeholder="Kuljettajan esittely…" onSave={(v) => patch({ content: v })} />
            <div className="pt-2 border-t border-primary/20"><button onClick={removeDriver} className="text-xs border border-primary/60 rounded px-3 py-1.5 font-display uppercase tracking-widest text-primary hover:bg-primary/20">Poista kuljettaja kokonaan</button></div>
          </div>
        )}
        <SmartText text={d.content} entities={entities} className="text-sm leading-6 mb-6" />
        <div className="flex gap-2 mb-4 flex-wrap">
          {TABS.map(k => <button key={k.key} onClick={() => setTab(k.key)} className={`px-4 py-2 text-xs font-display uppercase tracking-widest rounded border ${tab === k.key ? "bg-primary text-primary-foreground border-primary" : "border-primary/40 hover:border-primary"}`}>{k.label}</button>)}
        </div>
        {tab === "info" ? <DriverInfoCard driver={d as never} isAdmin={admin.isAdmin} /> : tab === "stats" ? <EntityStats kind="drivers" slug={slug} /> : <DriverRaceHistory slug={slug} />}
        <Comments entityType="driver" entityId={d.id} />
      </div>
    </div>
  );
}
