import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Bell, ChevronDown, Menu, Search, Settings, Sparkles, User, X } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetDescription, SheetTrigger } from "./ui/sheet";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "./ui/dialog";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import logoAsset from "@/assets/ryhamonoposto-2027.png.asset.json";
import { useAdmin, useAdminLogout } from "./admin-store";
import { AiChatPanel } from "./AiChatPanel";
import { GlobalSearch } from "./GlobalSearch";
import { SessionNotice } from "./SessionNotice";
import { unreadNotificationCount } from "@/lib/clubs.functions";
import { supabase } from "@/integrations/supabase/client";

type NavItem = { to: string; label: string; icon: string };
type NavSection = { label: string; items: NavItem[] };
const NAV_SECTIONS: NavSection[] = [
  { label: "Data ja tilastot", items: [{to:"/mm-tilanteet",label:"MM-tilanteet",icon:"🏆"},{to:"/kuljettajat",label:"Kuljettajat",icon:"🏎️"},{to:"/tiimit",label:"Tiimit",icon:"👥"},{to:"/kilpailut",label:"Kilpailut",icon:"🏁"},{to:"/kalenteri",label:"Kalenteri",icon:"📅"},{to:"/tilastot",label:"Tilastot",icon:"📊"},{to:"/sopimukset",label:"Sopimukset",icon:"📝"},{to:"/uutiset",label:"Uutiset",icon:"📰"}] },
  { label: "Yhteisö", items: [{to:"/ystavat",label:"Ystävät",icon:"👫"},{to:"/klubit",label:"Klubit",icon:"🎟️"},{to:"/aanestykset",label:"Äänestykset",icon:"🗳️"},{to:"/postaukset",label:"Postaukset",icon:"🌍"}] },
  { label: "Osallistu", items: [{to:"/sarjat",label:"Sarjat",icon:"🏁"},{to:"/veikkaa",label:"Veikkaa",icon:"🎰"},{to:"/kokoelma",label:"Kokoelma",icon:"🗂️"},{to:"/pelaa",label:"Pelaa",icon:"🎮"}] },
  { label: "Minä", items: [{to:"/profiili",label:"Profiili",icon:"👤"},{to:"/seuratut",label:"Seuratut",icon:"♥️"},{to:"/omat-postaukset",label:"Omat postaukset",icon:"📁"}] },
];
function useUnreadCount(){const[uid,setUid]=useState<string|null>(null);useEffect(()=>{supabase.auth.getUser().then(({data})=>setUid(data.user?.id??null));const{data:sub}=supabase.auth.onAuthStateChange((_e,s)=>setUid(s?.user?.id??null));return()=>sub.subscription.unsubscribe()},[]);const countFn=useServerFn(unreadNotificationCount);const q=useQuery({queryKey:["notif-count",uid],queryFn:()=>countFn(),enabled:!!uid,refetchInterval:30000});return Number((q.data as any)??0)}
const headerAction = "h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-primary/25 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary";

export function SiteHeader() {
  const admin = useAdmin(), logout = useAdminLogout();
  const [menuOpen, setMenuOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchButton = useRef<HTMLButtonElement>(null);
  const [sectionsOpen, setSectionsOpen] = useState<Record<string, boolean>>(Object.fromEntries(NAV_SECTIONS.map(s => [s.label, true])));
  const pathname = useRouterState({ select: r => r.location.pathname });
  const unread = useUnreadCount();
  useEffect(() => { setMenuOpen(false); setAskOpen(false); setSearchOpen(false); }, [pathname]);
  const pageContext = `Käyttäjä on sivulla: ${pathname}. Vastaa ensin sivun sisällön pohjalta, hae tarvittaessa lisätietoa muualta sivustolta.`;
  const isAiPage = pathname === "/tekoalytila" || pathname === "/";
  const closeSearch = () => { setSearchOpen(false); searchButton.current?.focus(); };
  return <>
    <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
      <header className="sticky top-0 z-40 border-b border-primary/40 bg-background/95 backdrop-blur-xl">
        <div className="mx-auto flex min-w-0 max-w-6xl items-center gap-1 px-2 py-2 sm:gap-2 sm:px-4">
          <SheetTrigger asChild><button type="button" aria-label="Avaa valikko" className={`inline-flex ${headerAction}`} onClick={() => setSearchOpen(false)}><Menu size={20} /></button></SheetTrigger>
          <Link to="/" aria-label="RyhäMonoposto — Etusivu" className="mr-auto flex min-w-0 items-center rounded focus-visible:ring-2 focus-visible:ring-primary lg:mr-2">
            <img src={logoAsset.url} alt="RyhäMonoposto" width={1860} height={591} fetchPriority="high" className="h-auto max-h-11 w-[clamp(72px,24vw,132px)] object-contain sm:w-36" />
          </Link>
          <div className="hidden min-w-0 flex-1 lg:block"><GlobalSearch /></div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button ref={searchButton} type="button" aria-label={searchOpen ? "Sulje haku" : "Avaa haku"} aria-expanded={searchOpen} aria-controls="mobile-site-search" onClick={() => setSearchOpen(v => !v)} className={`${headerAction} inline-flex lg:hidden ${searchOpen ? "bg-primary/10 text-primary" : ""}`}>
              {searchOpen ? <X size={20} /> : <Search size={20} />}
            </button>
            {!isAiPage && <button type="button" aria-label="Kysy tästä sivusta" title="Kysy tästä sivusta" onClick={() => setAskOpen(true)} className={`${headerAction} hidden sm:inline-flex text-primary`}><Sparkles size={20} /></button>}
            <Link to="/ilmoitukset" aria-label={unread > 0 ? `Ilmoitukset, ${unread} lukematonta` : "Ilmoitukset"} title="Ilmoitukset" className={`${headerAction} inline-flex relative`}>
              <Bell size={20} />
              {unread > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">{unread > 99 ? "99+" : unread}</span>}
            </Link>
            <Link to="/profiili" aria-label="Profiili" title="Profiili" className={`inline-flex ${headerAction}`}><User size={20} /></Link>
            <Link to="/asetukset" aria-label="Asetukset" title="Asetukset" className={`${headerAction} hidden xl:inline-flex`}><Settings size={20} /></Link>
          </div>
        </div>
        {searchOpen && <div id="mobile-site-search" role="search" aria-label="Sivustohaku" className="border-t border-primary/20 px-3 pb-3 pt-2 lg:hidden" onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); closeSearch(); } }}>
          <GlobalSearch autoFocus />
        </div>}
      </header>
      <SheetContent side="left" className="flex w-80 max-w-[90vw] flex-col overflow-y-auto border-primary/40 p-4 pt-6" aria-describedby="site-menu-description">
        <SheetTitle className="pr-8 font-display uppercase tracking-widest text-primary">RyhäMonoposto</SheetTitle>
        <SheetDescription id="site-menu-description" className="sr-only">Sivuston sivut ja omat työkalut</SheetDescription>
        <nav aria-label="Päävalikko" className="flex flex-col">
          <Link to="/" className="rounded-lg px-3 py-3 font-display text-sm hover:bg-primary/10">🏠 Etusivu</Link>
          <Link to="/ilmoitukset" className="flex items-center justify-between rounded-lg px-3 py-3 font-display text-sm hover:bg-primary/10"><span>✉️ Ilmoitukset</span>{unread > 0 && <span className="rounded-full bg-primary px-2 text-xs text-primary-foreground">{unread > 99 ? "99+" : unread}</span>}</Link>
          {!isAiPage && <button type="button" onClick={() => { setMenuOpen(false); setAskOpen(true); }} className="flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-3 text-left font-display text-sm text-primary"><Sparkles size={18} /> Kysy tästä sivusta</button>}
          <Link to="/tekoalytila" className="rounded-lg px-3 py-3 font-display text-sm hover:bg-primary/10">🤖 Tekoälytila</Link>
          <div className="hairline-red my-3" />
          {NAV_SECTIONS.map(section => <div key={section.label} className="mb-2">
            <button type="button" aria-expanded={!!sectionsOpen[section.label]} onClick={() => setSectionsOpen(c => ({ ...c, [section.label]: !c[section.label] }))} className="flex min-h-11 w-full items-center justify-between rounded-lg px-3 text-left font-display text-xs uppercase tracking-widest text-primary hover:bg-primary/10"><span>{section.label}</span><ChevronDown size={16} className={sectionsOpen[section.label] ? "" : "-rotate-90"} /></button>
            {sectionsOpen[section.label] && section.items.map(item => <Link key={item.to} to={item.to} aria-current={pathname === item.to ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-lg px-3 font-display text-sm hover:bg-primary/10 ${pathname === item.to ? "bg-primary/10 text-primary" : "text-muted-foreground"}`}><span className="w-5 shrink-0 text-center">{item.icon}</span><span>{item.label}</span></Link>)}
          </div>)}
          <div className="hairline-red my-3" />
          <Link to="/asetukset" className="flex items-center gap-3 rounded-lg px-3 py-3 font-display text-sm hover:bg-primary/10"><Settings size={18} /> Asetukset</Link>
          {admin.isAdmin && <>
            <Link to="/admin-julkaisut" className="rounded-lg px-3 py-3 font-display text-sm text-primary hover:bg-primary/10">📣 Admin-julkaisu</Link>
            <button type="button" onClick={logout} className="rounded-lg px-3 py-3 text-left font-display text-sm text-muted-foreground hover:bg-primary/10">Kirjaudu ulos ylläpidosta</button>
          </>}
        </nav>
      </SheetContent>
    </Sheet>
    <SessionNotice />
    <Dialog open={askOpen} onOpenChange={setAskOpen}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-2xl overflow-y-auto rounded-xl border-primary/40 p-4 sm:p-6">
        <DialogTitle className="pr-6 font-display uppercase tracking-widest text-primary">Kysy tästä sivusta</DialogTitle>
        <DialogDescription className="sr-only">Keskustele tekoälyn kanssa tämän sivun sisällöstä.</DialogDescription>
        {askOpen && <AiChatPanel pageContext={pageContext} compact />}
      </DialogContent>
    </Dialog>
  </>;
}
export function SiteFooter(){return <footer className="mt-16 border-t border-primary/30"><div className="mx-auto max-w-6xl px-4 py-6 text-xs text-muted-foreground flex items-center justify-between"><span>© {new Date().getFullYear()} RyhäMonoposto</span><span className="font-display uppercase tracking-widest text-primary/70">RyhäMonoposto · Kotisivu</span></div></footer>}
