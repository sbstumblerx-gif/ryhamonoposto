import { DetailBackLink } from "@/components/DetailBackLink";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { newsQuery, plainSummary, absoluteImage, SITE_URL } from "@/lib/page-queries";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getNews, upsertNews } from "@/lib/content.functions";
import { useEntityIndex } from "@/components/useEntityIndex";
import { Comments } from "@/components/Comments";
import { MediaUpload } from "@/components/MediaUpload";
import { EditableText } from "@/components/EditableText";
import { NewsBodyEditor } from "@/components/NewsBodyEditor";
import { NewsContent } from "@/components/NewsContent";
import { useAdmin } from "@/components/admin-store";
import { toast } from "sonner";

export const Route = createFileRoute("/uutiset/$slug")({
  loader: async ({ params, context }) => {
    const n = await context.queryClient.ensureQueryData(newsQuery(params.slug));
    if (!n) throw notFound();
    return n;
  },
  head: ({ loaderData: n, params }) => {
    if (!n) return { meta: [{ title: "Uutista ei löydy — RyhäMonoposto" }, { name: "robots", content: "noindex" }] };
    const title = `${n.title} — RyhäMonoposto`;
    const description = plainSummary(n.excerpt || n.content) || "RyhäMonoposton uutinen.";
    const image = absoluteImage(n.hero_media_url);
    const url = `${SITE_URL}/uutiset/${params.slug}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { property: "article:published_time", content: n.published_at },
        { name: "twitter:card", content: image ? "summary_large_image" : "summary" },
        ...(image ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }] : []),
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [{ type: "application/ld+json", children: JSON.stringify({
        "@context": "https://schema.org", "@type": "NewsArticle", headline: n.title, description,
        datePublished: n.published_at, ...(image ? { image: [image] } : {}), mainEntityOfPage: url,
        publisher: { "@type": "Organization", name: "RyhäMonoposto" },
      }) }],
    };
  },
  errorComponent: ({ error }) => <div className="mx-auto max-w-3xl px-4 py-8">Sivun lataus epäonnistui: {error instanceof Error ? error.message : "tuntematon virhe"}</div>,
  notFoundComponent: () => <div className="mx-auto max-w-3xl px-4 py-8">Uutista ei löydy.</div>,
  component: NewsPage,
});

function NewsPage() {
  const { slug } = Route.useParams();
  const get = useServerFn(getNews);
  const save = useServerFn(upsertNews);
  const qc = useQueryClient();
  const admin = useAdmin();
  const entities = useEntityIndex();

  const q = useQuery({ ...newsQuery(slug), queryFn: () => get({ data: { slug } }) });
  if (q.isLoading) return <div className="mx-auto max-w-3xl px-4 py-8">Ladataan…</div>;
  const n = q.data;
  if (!n) return <div className="mx-auto max-w-3xl px-4 py-8">Uutista ei löydy.</div>;

  async function patch(p: Partial<{ title: string; excerpt: string; content: string; hero_media_url: string | null }>) {
    if (!n) return;
    await save({ data: {
      id: n.id,
      title: p.title ?? n.title,
      excerpt: p.excerpt ?? n.excerpt ?? "",
      content: p.content ?? n.content ?? "",
      hero_media_url: p.hero_media_url ?? n.hero_media_url ?? null,
    }});
    await qc.invalidateQueries({ queryKey: ["news", slug] });
    toast.success("Tallennettu");
  }

  return (
    <article className="mx-auto max-w-3xl px-4 py-8">
      <DetailBackLink to="/uutiset" label="Palaa uutisiin" />
      <div className="text-xs text-muted-foreground uppercase tracking-widest">{new Date(n.published_at).toLocaleDateString("fi-FI")}</div>
      <h1 className="font-display uppercase tracking-widest text-2xl md:text-3xl mt-1">{n.title}</h1>
      <div className="hairline-red mt-3 mb-6" />

      {n.hero_media_url && <img src={n.hero_media_url} alt={n.title} className="w-full rounded border border-primary/30 mb-4" />}

      {admin.isAdmin && (
        <div className="card-dark p-3 mb-4 space-y-3">
          <MediaUpload currentUrl={n.hero_media_url} onUploaded={(url) => patch({ hero_media_url: url })} label="Pääkuva" />
          <EditableText value={n.title} placeholder="Otsikko" onSave={(v) => patch({ title: v })} />
          <EditableText value={n.excerpt ?? ""} placeholder="Ingressi" onSave={(v) => patch({ excerpt: v })} />
          <NewsBodyEditor value={n.content ?? ""} onSave={(v) => patch({ content: v })} />
        </div>
      )}

      {n.excerpt && <p className="italic text-muted-foreground mb-4">{n.excerpt}</p>}
      <NewsContent content={n.content} entities={entities} />

      <Comments entityType="news" entityId={n.id} />
    </article>
  );
}
