import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet, Link, createRootRouteWithContext, useRouter,
  HeadContent, Scripts, type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "sonner";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { SiteHeader, SiteFooter } from "@/components/SiteChrome";
import { AdminBootstrap } from "@/components/admin-store";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-display text-primary">404</h1>
        <h2 className="mt-4 text-xl font-display uppercase tracking-widest">Sivua ei löydy</h2>
        <p className="mt-2 text-sm text-muted-foreground">Etsimääsi sivua ei ole tai se on poistettu.</p>
        <div className="mt-6">
          <Link to="/" className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-display uppercase tracking-widest text-primary-foreground">
            Etusivulle
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => { reportLovableError(error, { boundary: "tanstack_root_error_component" }); }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-display uppercase tracking-widest text-primary">Sivun lataus epäonnistui</h1>
        <p className="mt-2 text-sm text-muted-foreground">Jotain meni pieleen. Yritä uudelleen.</p>
        <div className="mt-6 flex justify-center gap-2">
          <button onClick={() => { router.invalidate(); reset(); }} className="rounded-md bg-primary px-4 py-2 text-sm font-display uppercase tracking-widest text-primary-foreground">
            Yritä uudelleen
          </button>
          <a href="/" className="rounded-md border border-primary/50 px-4 py-2 text-sm">Etusivulle</a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "RyhäMonoposto - kotisivu" },
      { name: "description", content: "RyhäMonoposto-sarjan viralliset kotisivut: kisat, kuljettajat, tiimit, uutiset ja tilastot." },
      { property: "og:title", content: "RyhäMonoposto - kotisivu" },
      { property: "og:description", content: "RyhäMonoposto-sarjan viralliset kotisivut: kisat, kuljettajat, tiimit, uutiset ja tilastot." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#000000" },
      { name: "twitter:title", content: "RyhäMonoposto - kotisivu" },
      { name: "twitter:description", content: "RyhäMonoposto-sarjan viralliset kotisivut: kisat, kuljettajat, tiimit, uutiset ja tilastot." },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="fi">
      <head>
        <HeadContent />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SportsOrganization",
            "name": "RyhäMonoposto",
            "url": "https://ryhamonoposto.lovable.app/",
            "description": "RyhäMonoposto on suomalainen virtuaalinen Formula-kilpailusarja ja yhteisö. Sivustolta löytyvät kilpailut, kuljettajat, tiimit, uutiset ja tilastot.",
            "sport": "Sim racing"
          }) }}
        />
      </head>
      <body>{children}<Scripts /></body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <AdminBootstrap />
      <div className="min-h-screen flex flex-col">
        <SiteHeader />
        <main className="flex-1"><Outlet /></main>
        <SiteFooter />
      </div>
      <Toaster theme="dark" position="top-center" richColors />
    </QueryClientProvider>
  );
}
