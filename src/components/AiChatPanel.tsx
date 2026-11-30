import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AtSign, FileText, Image as ImageIcon, Plus, Slash, X } from "lucide-react";
import { aiChat, getAiReferenceCatalog } from "@/lib/ai-search.functions";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { fileToBase64 } from "@/lib/file-base64";
import {
  classifyAttachment,
  emptyCatalog,
  extractInlineSlashSections,
  filterCatalogItems,
  filterMentionCategories,
  filterSlashCommands,
  findActiveTrigger,
  MAX_ATTACHMENTS,
  MENTION_CATEGORY_KEYS,
  type ActiveTrigger,
  type AiAttachment,
  type AiCatalogItem,
  type AiReference,
  type AiReferenceCatalog,
  type MentionCategory,
  type SlashSection,
} from "@/lib/ai-assistant-shared";
import { AiMentionMenu, AiPlusMenu, AiSlashMenu, type QuickObjectMatch } from "./AiComposerMenus";
import {
  type AiMsg,
  autoTitle,
  getConvo,
  newConvoId,
  upsertConvo,
  useConvos,
} from "@/lib/ai-conversations";
import { toast } from "sonner";

type Props = {
  pageContext?: string;
  initialConversationId?: string | null;
  onConversationChange?: (id: string | null) => void;
  showLinkToPage?: boolean;
  compact?: boolean;
};

function workQueue(text: string, refs: AiReference[], slashes: SlashSection[], files: AiAttachment[]) {
  const q = text.toLowerCase();
  const tasks: string[] = [];
  if (files.length > 0) tasks.push("Analysoidaan liitetiedostot...");
  if (refs.length > 0) tasks.push("Haetaan viitatut kohteet...");
  if (slashes.includes("drivers") || /kuljett|kuski|driver/.test(q)) tasks.push("Etsitään kuljettajat...");
  if (slashes.includes("teams") || /tiim|team|talli/.test(q)) tasks.push("Etsitään tiimit...");
  if (slashes.includes("news") || /uut|news/.test(q)) tasks.push("Etsitään uutiset...");
  if (slashes.includes("contracts") || /sopim|contract/.test(q)) tasks.push("Etsitään sopimukset...");
  if (slashes.includes("races")) tasks.push("Etsitään kilpailut...");
  if (slashes.includes("cards")) tasks.push("Etsitään kortit...");
  if (slashes.includes("posts")) tasks.push("Etsitään postaukset...");
  if (/tilast|piste|pisteet|mestaru|sijoit|ennätys/.test(q)) tasks.push("Etsitään tilastot...");
  if (tasks.length === 0) tasks.push("Etsitään kuljettajat...", "Etsitään tiimit...", "Etsitään uutiset...", "Etsitään tilastot...");
  return tasks;
}

export function AiChatPanel({ pageContext, initialConversationId = null, onConversationChange, showLinkToPage = true, compact = false }: Props) {
  const run = useServerFn(aiChat);
  const fetchCatalog = useServerFn(getAiReferenceCatalog);
  const convos = useConvos();
  const [uid, setUid] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(initialConversationId);
  const [messages, setMessages] = useState<AiMsg[]>([]);
  const [input, setInput] = useState("");
  const [cursor, setCursor] = useState(0);
  const [busy, setBusy] = useState(false);
  const [workStep, setWorkStep] = useState(0);
  const [workItems, setWorkItems] = useState<string[]>([]);
  const [catalog, setCatalog] = useState<AiReferenceCatalog>(emptyCatalog);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [plusOpen, setPlusOpen] = useState(false);
  const [dismissedTrigger, setDismissedTrigger] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedRefs, setSelectedRefs] = useState<AiReference[]>([]);
  const [selectedSlashes, setSelectedSlashes] = useState<SlashSection[]>([]);
  const [attachments, setAttachments] = useState<AiAttachment[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUid(data.user?.id ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setUid(s?.user?.id ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!uid || catalogLoaded || catalogLoading) return;
    setCatalogLoading(true);
    fetchCatalog()
      .then((res) => {
        setCatalog(res);
        setCatalogLoaded(true);
      })
      .catch(() => {})
      .finally(() => setCatalogLoading(false));
  }, [uid, catalogLoaded, catalogLoading, fetchCatalog]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (composerRef.current && !composerRef.current.contains(e.target as Node)) {
        setPlusOpen(false);
        setDismissedTrigger(input);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [input]);

  const trigger: ActiveTrigger | null = useMemo(() => {
    if (plusOpen || dismissedTrigger === input) return null;
    return findActiveTrigger(input, cursor);
  }, [input, cursor, plusOpen, dismissedTrigger]);

  const filteredCategories = useMemo(
    () => (trigger?.type === "@" && !trigger.category ? filterMentionCategories(trigger.query) : []),
    [trigger],
  );

  const filteredObjects = useMemo(
    () => (trigger?.type === "@" && trigger.category ? filterCatalogItems(catalog[trigger.category], trigger.query, 12) : []),
    [trigger, catalog],
  );

  const quickMatches = useMemo<QuickObjectMatch[]>(() => {
    if (trigger?.type !== "@" || trigger.category || !trigger.query.trim()) return [];
    const out: QuickObjectMatch[] = [];
    for (const cat of MENTION_CATEGORY_KEYS) {
      for (const item of filterCatalogItems(catalog[cat], trigger.query, 2)) {
        out.push({ category: cat, item });
        if (out.length >= 6) return out;
      }
    }
    return out;
  }, [trigger, catalog]);

  const filteredSlashes = useMemo(
    () => (trigger?.type === "/" ? filterSlashCommands(trigger.query) : []),
    [trigger],
  );

  useEffect(() => { setActiveIndex(0); }, [trigger?.type, trigger?.type === "@" ? trigger.category : null, trigger?.query]);

  function focusWithValue(nextVal: string, nextPos: number) {
    setInput(nextVal);
    setCursor(nextPos);
    setDismissedTrigger(null);
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(nextPos, nextPos);
      }
    });
  }

  function insertTriggerSymbol(symbol: "@" | "/") {
    setPlusOpen(false);
    const el = inputRef.current;
    const pos = el?.selectionStart ?? input.length;
    const before = input.slice(0, pos);
    const after = input.slice(pos);
    const active = findActiveTrigger(input, pos);
    if (active?.type === symbol && dismissedTrigger !== input) {
      setDismissedTrigger(input);
      return;
    }
    const prefix = before.length > 0 && !/\s$/.test(before) ? " " : "";
    const nextVal = `${before}${prefix}${symbol}${after}`;
    focusWithValue(nextVal, before.length + prefix.length + 1);
  }

  function selectMentionCategory(cat: MentionCategory) {
    if (!trigger || trigger.type !== "@") return;
    const replacement = `@${cat} `;
    const nextVal = `${input.slice(0, trigger.start)}${replacement}${input.slice(trigger.end)}`;
    focusWithValue(nextVal, trigger.start + replacement.length);
  }

  function backToMentionCategories() {
    if (!trigger || trigger.type !== "@") return;
    const nextVal = `${input.slice(0, trigger.start)}@${input.slice(trigger.end)}`;
    focusWithValue(nextVal, trigger.start + 1);
  }

  function selectMentionItem(category: MentionCategory, item: AiCatalogItem) {
    setSelectedRefs((prev) =>
      prev.some((r) => r.category === category && r.id === item.id)
        ? prev
        : [...prev, { category, id: item.id, label: item.label, ...(item.subtitle ? { subtitle: item.subtitle } : {}) }],
    );
    if (trigger && trigger.type === "@") {
      const before = input.slice(0, trigger.start);
      const after = input.slice(trigger.end);
      const replacement = before.trim().length > 0 ? `${item.label} ` : "";
      const nextVal = `${before}${replacement}${after.replace(/^\s+/, "")}`;
      focusWithValue(nextVal, before.length + replacement.length);
    }
  }

  function selectSlashSection(section: SlashSection) {
    setSelectedSlashes((prev) => (prev.includes(section) ? prev : [...prev, section]));
    if (trigger && trigger.type === "/") {
      const before = input.slice(0, trigger.start);
      const after = input.slice(trigger.end);
      const nextVal = `${before}${after.replace(/^\s+/, "")}`;
      focusWithValue(nextVal, before.length);
    }
  }

  async function handleFileSelect(files: FileList | null) {
    setPlusOpen(false);
    if (!files || files.length === 0) return;
    const remaining = MAX_ATTACHMENTS - attachments.length;
    if (remaining <= 0) {
      toast.error(`Voit liittää enintään ${MAX_ATTACHMENTS} tiedostoa kerralla.`);
      return;
    }
    const nextItems: AiAttachment[] = [];
    for (const file of Array.from(files).slice(0, remaining)) {
      const info = classifyAttachment(file.name, file.type);
      if (!info) {
        toast.error(`Tiedostotyyppi ei tuettu: ${file.name}`);
        continue;
      }
      if (file.size === 0 || file.size > info.maxBytes) {
        const mb = Math.round(info.maxBytes / (1024 * 1024));
        toast.error(`${file.name} on tyhjä tai liian suuri (max ${mb} MB).`);
        continue;
      }
      try {
        if (info.kind === "text") {
          const textContent = await file.text();
          nextItems.push({
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            mimeType: file.type || "text/plain",
            size: file.size,
            kind: "text",
            textContent,
          });
        } else {
          const base64 = await fileToBase64(file);
          const mime = file.type || (info.kind === "pdf" ? "application/pdf" : "image/png");
          nextItems.push({
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            mimeType: mime,
            size: file.size,
            kind: info.kind,
            dataUrl: `data:${mime};base64,${base64}`,
          });
        }
      } catch {
        toast.error(`Tiedoston lukeminen epäonnistui: ${file.name}`);
      }
    }
    if (nextItems.length > 0) setAttachments((prev) => [...prev, ...nextItems]);
  }

  function handleInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!trigger) return;
    const optionCount =
      trigger.type === "/"
        ? filteredSlashes.length
        : trigger.category
          ? filteredObjects.length
          : filteredCategories.length + quickMatches.length;

    if (e.key === "Escape") {
      e.preventDefault();
      setDismissedTrigger(input);
      return;
    }
    if (e.key === "ArrowDown" && optionCount > 0) {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % optionCount);
      return;
    }
    if (e.key === "ArrowUp" && optionCount > 0) {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + optionCount) % optionCount);
      return;
    }
    if ((e.key === "Enter" || e.key === "Tab") && optionCount > 0) {
      e.preventDefault();
      if (trigger.type === "/") {
        const cmd = filteredSlashes[activeIndex];
        if (cmd) selectSlashSection(cmd.key);
      } else if (trigger.category) {
        const item = filteredObjects[activeIndex];
        if (item) selectMentionItem(trigger.category, item);
      } else if (activeIndex < filteredCategories.length) {
        const cat = filteredCategories[activeIndex];
        if (cat) selectMentionCategory(cat.key);
      } else {
        const quick = quickMatches[activeIndex - filteredCategories.length];
        if (quick) selectMentionItem(quick.category, quick.item);
      }
    }
  }

  function scrollToBottom(behavior: ScrollBehavior = "smooth") {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior });
  }

  useEffect(() => {
    if (activeId) {
      const c = getConvo(activeId);
      setMessages(c?.messages ?? []);
    } else setMessages([]);
    requestAnimationFrame(() => scrollToBottom("auto"));
  }, [activeId]);

  useEffect(() => { onConversationChange?.(activeId); }, [activeId, onConversationChange]);

  useEffect(() => {
    if (!activeId) return;
    const c = convos.find((x) => x.id === activeId);
    if (c && c.messages.length !== messages.length) {
      setMessages(c.messages);
      requestAnimationFrame(() => scrollToBottom("auto"));
    }
  }, [convos, activeId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { requestAnimationFrame(() => scrollToBottom(busy ? "smooth" : "auto")); }, [messages.length, busy, workStep]);

  useEffect(() => {
    if (!busy || workItems.length === 0) return;
    setWorkStep(0);
    const timer = window.setInterval(() => setWorkStep(step => Math.min(step + 1, workItems.length - 1)), 650);
    return () => window.clearInterval(timer);
  }, [busy, workItems.length]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!uid) {
      toast.error("Kirjaudu sisään käyttääksesi AI-tilaa");
      return;
    }
    if (busy) return;
    const inline = extractInlineSlashSections(input.trim());
    const allSlashes = [...new Set([...selectedSlashes, ...inline.sections])];
    const text = inline.cleanedPrompt;
    if (!text && selectedRefs.length === 0 && allSlashes.length === 0 && attachments.length === 0) return;

    const previousQuestions = messages.filter((m) => m.role === "user").slice(-8).map((m) => m.content.slice(0, 1000));
    const userMsg: AiMsg = {
      role: "user",
      content: text || (attachments.length > 0 ? "Analysoi liitteet." : "Kerro valituista kohteista."),
      ...(selectedRefs.length ? { references: selectedRefs.map((r) => ({ category: r.category, label: r.label })) } : {}),
      ...(allSlashes.length ? { slashSections: allSlashes } : {}),
      ...(attachments.length ? { attachments: attachments.map((a) => ({ name: a.name, kind: a.kind })) } : {}),
    };
    const refsToSend = selectedRefs;
    const filesToSend = attachments;
    const next: AiMsg[] = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setCursor(0);
    setDismissedTrigger(null);
    setPlusOpen(false);
    setSelectedRefs([]);
    setSelectedSlashes([]);
    setAttachments([]);
    setWorkItems(workQueue(text, refsToSend, allSlashes, filesToSend));
    setWorkStep(0);
    setBusy(true);
    requestAnimationFrame(() => scrollToBottom("smooth"));
    try {
      const res = await run({
        data: {
          prompt: text,
          previousQuestions,
          ...(pageContext ? { pageContext } : {}),
          ...(refsToSend.length ? { references: refsToSend.map(({ category, id, label }) => ({ category, id, label })) } : {}),
          ...(allSlashes.length ? { slashSections: allSlashes } : {}),
          ...(filesToSend.length
            ? {
                attachments: filesToSend.map((a) => ({
                  name: a.name,
                  mimeType: a.mimeType,
                  kind: a.kind,
                  ...(a.dataUrl ? { dataUrl: a.dataUrl } : {}),
                  ...(a.textContent ? { textContent: a.textContent } : {}),
                })),
              }
            : {}),
        },
      });
      const finalMsgs: AiMsg[] = [...next, { role: "assistant", content: res.answer, sources: res.sources }];
      setMessages(finalMsgs);
      if (activeId) {
        const existing = getConvo(activeId);
        upsertConvo({ id: activeId, title: existing?.title ?? autoTitle(finalMsgs), updatedAt: Date.now(), messages: finalMsgs });
      }
    } catch (error: any) {
      toast.error(error?.message ?? "AI-tila ei vastannut");
      setMessages(messages);
      setSelectedRefs(refsToSend);
      setSelectedSlashes(allSlashes);
      setAttachments(filesToSend);
      setInput(input);
    } finally { setBusy(false); }
  }

  function saveAsNew() {
    if (!messages.length) return void toast.info("Kirjoita ensin viesti");
    const id = newConvoId();
    upsertConvo({ id, title: autoTitle(messages), updatedAt: Date.now(), messages });
    setActiveId(id);
    toast.success("Tallennettu keskusteluihin");
  }

  function newChat() {
    setActiveId(null);
    setMessages([]);
    setInput("");
    setSelectedRefs([]);
    setSelectedSlashes([]);
    setAttachments([]);
    setPlusOpen(false);
  }

  return (
    <section className="card-dark p-4 space-y-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="font-display uppercase tracking-widest text-primary text-sm">AI-tila</h2>
          {pageContext && <span className="text-[10px] uppercase tracking-widest text-muted-foreground bg-black/60 border border-primary/30 rounded px-2 py-0.5">Sivun konteksti</span>}
        </div>
        {showLinkToPage && <Link to="/tekoalytila" className="text-[10px] uppercase tracking-widest border border-primary/50 text-primary rounded px-2 py-1 hover:bg-primary/20">AI-keskustelut →</Link>}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <select value={activeId ?? ""} onChange={e => setActiveId(e.target.value || null)} className="flex-1 min-w-[160px] bg-black/70 border border-primary/30 rounded p-1.5 text-xs font-display uppercase tracking-widest" aria-label="Valitse AI-keskustelu">
          <option value="">Uusi keskustelu</option>
          {convos.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
        <button onClick={newChat} className="text-[10px] uppercase tracking-widest border border-primary/40 rounded px-2 py-1 hover:border-primary">+ Uusi</button>
        {!activeId && messages.length > 0 && <button onClick={saveAsNew} className="text-[10px] uppercase tracking-widest bg-primary text-primary-foreground rounded px-2 py-1">Tallenna keskusteluun</button>}
      </div>

      <div ref={scrollRef} className={`space-y-3 overflow-y-auto pr-1 ${compact ? "max-h-56" : "max-h-80"}`}>
        {!messages.length ? (
          <p className="text-sm text-muted-foreground">{pageContext ? "Kysy tästä sivusta — AI etsii vastauksia sivun sisällöstä ja tarvittaessa muualta." : "Keskustele sarjan kulusta, tuloksista, kuljettajista ja tiimeistä."}</p>
        ) : messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-6 whitespace-pre-wrap shadow-sm ${m.role === "user" ? "rounded-br-md bg-white text-black border border-black/10" : "rounded-bl-md bg-primary text-white border border-primary/80"}`}>
              {m.role === "user" && (m.slashSections?.length || m.references?.length || m.attachments?.length) ? (
                <div className="mb-1.5 flex flex-wrap gap-1">
                  {m.slashSections?.map((s) => (
                    <span key={s} className="rounded-md bg-primary/15 px-1.5 py-0.5 text-[11px] font-semibold text-primary">
                      /{s}
                    </span>
                  ))}
                  {m.references?.map((r, idx) => (
                    <span key={`${r.category}-${idx}`} className="rounded-md bg-black/10 px-1.5 py-0.5 text-[11px] font-medium">
                      @{r.category}: {r.label}
                    </span>
                  ))}
                  {m.attachments?.map((a, idx) => (
                    <span key={`${a.name}-${idx}`} className="rounded-md bg-black/10 px-1.5 py-0.5 text-[11px]">
                      {a.kind === "image" ? "🖼️" : "📄"} {a.name}
                    </span>
                  ))}
                </div>
              ) : null}
              <div className="font-medium">{m.content}</div>
              {m.role === "assistant" && m.sources?.length ? (
                <details className="mt-3 border-t border-white/25 pt-2">
                  <summary className="cursor-pointer select-none text-xs font-semibold tracking-wide text-white/95 hover:text-white">Näytä lähteet ({m.sources.length})</summary>
                  <div className="mt-2 space-y-2">
                    {m.sources.map((source, index) => (
                      <a
                        key={`${source.url}-${index}`}
                        href={source.url}
                        target={source.url.startsWith("http") ? "_blank" : undefined}
                        rel={source.url.startsWith("http") ? "noreferrer noopener" : undefined}
                        className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs text-white no-underline hover:bg-white/20 transition"
                      >
                        <span className="shrink-0 text-sm">🔗</span>
                        <span className="min-w-0 flex-1 truncate">{source.title}</span>
                        <span className="shrink-0 text-white/70">↗</span>
                      </a>
                    ))}
                  </div>
                </details>
              ) : null}
            </div>
          </div>
        ))}

        {busy && (
          <div className="flex justify-start">
            <div className="max-w-[92%] rounded-2xl rounded-bl-md bg-primary text-white border border-primary/80 px-4 py-3 shadow-sm">
              <div className="font-medium text-sm leading-6">Vastaa</div>
              <div className="mt-2 space-y-1 text-xs text-white/90">
                {workItems.slice(0, workStep + 1).map((item, index) => <div key={`${item}-${index}`} className="flex items-center gap-2"><span className="inline-block h-1.5 w-1.5 rounded-full bg-white/90" /><span>{item}</span></div>)}
                <div className="pt-1 text-white/70">Analysoidaan tietoja…</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {!uid ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/30 bg-black/60 p-3">
          <span className="text-xs text-muted-foreground">Kirjaudu sisään käyttääksesi AI-tilaa.</span>
          <button
            type="button"
            onClick={() => lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + window.location.pathname })}
            className="bg-primary text-primary-foreground rounded-lg px-3 py-1.5 text-xs font-display uppercase tracking-widest"
          >
            Kirjaudu Googlella
          </button>
        </div>
      ) : (
        <div ref={composerRef} className="relative space-y-2">
          {plusOpen ? (
            <AiPlusMenu
              onPickPhoto={() => photoInputRef.current?.click()}
              onPickFile={() => fileInputRef.current?.click()}
              onClose={() => setPlusOpen(false)}
            />
          ) : null}

          {trigger?.type === "@" ? (
            <AiMentionMenu
              category={trigger.category}
              query={trigger.query}
              loading={catalogLoading && !catalogLoaded}
              categories={filteredCategories}
              items={filteredObjects}
              quickMatches={quickMatches}
              activeIndex={activeIndex}
              onHoverIndex={setActiveIndex}
              onSelectCategory={selectMentionCategory}
              onSelectItem={selectMentionItem}
              onBack={backToMentionCategories}
              onClose={() => setDismissedTrigger(input)}
            />
          ) : null}

          {trigger?.type === "/" ? (
            <AiSlashMenu
              query={trigger.query}
              commands={filteredSlashes}
              activeIndex={activeIndex}
              onHoverIndex={setActiveIndex}
              onSelect={selectSlashSection}
              onClose={() => setDismissedTrigger(input)}
            />
          ) : null}

          {(selectedSlashes.length > 0 || selectedRefs.length > 0 || attachments.length > 0) ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {selectedSlashes.map((sec) => (
                <span key={sec} className="inline-flex items-center gap-1 rounded-lg border border-primary/50 bg-primary/15 px-2 py-1 text-xs font-medium text-primary">
                  <span>/{sec}</span>
                  <button type="button" onClick={() => setSelectedSlashes((p) => p.filter((x) => x !== sec))} aria-label={`Poista /${sec}`} className="hover:text-foreground">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              {selectedRefs.map((ref) => (
                <span key={`${ref.category}:${ref.id}`} className="inline-flex max-w-full items-center gap-1 rounded-lg border border-primary/35 bg-card px-2 py-1 text-xs text-foreground">
                  <span className="shrink-0 text-primary">@{ref.category}</span>
                  <span className="truncate max-w-[160px]">{ref.label}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedRefs((p) => p.filter((x) => !(x.category === ref.category && x.id === ref.id)))}
                    aria-label={`Poista ${ref.label}`}
                    className="shrink-0 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              {attachments.map((att) => (
                <span key={att.id} className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-primary/35 bg-card px-2 py-1 text-xs text-foreground">
                  {att.kind === "image" && att.dataUrl ? (
                    <img src={att.dataUrl} alt={att.name} className="h-5 w-5 rounded object-cover shrink-0" />
                  ) : att.kind === "image" ? (
                    <ImageIcon className="h-3.5 w-3.5 shrink-0 text-primary" />
                  ) : (
                    <FileText className="h-3.5 w-3.5 shrink-0 text-primary" />
                  )}
                  <span className="truncate max-w-[150px]">{att.name}</span>
                  <button
                    type="button"
                    onClick={() => setAttachments((p) => p.filter((x) => x.id !== att.id))}
                    aria-label={`Poista ${att.name}`}
                    className="shrink-0 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : null}

          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              void handleFileSelect(e.target.files);
              e.target.value = "";
            }}
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,text/plain,text/csv,text/markdown,application/json,.pdf,.txt,.md,.csv,.tsv,.json,.xml,.html,.css,.js,.ts,.tsx,.py,.sql,.yml,.yaml,.log,.png,.jpg,.jpeg,.webp,.gif"
            multiple
            className="hidden"
            onChange={(e) => {
              void handleFileSelect(e.target.files);
              e.target.value = "";
            }}
          />

          <form onSubmit={submit} className="flex items-center gap-1.5">
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setDismissedTrigger(input);
                  setPlusOpen((v) => !v);
                }}
                aria-label="Lisää tiedosto tai kuva"
                aria-expanded={plusOpen}
                title="Lisää tiedosto tai kuva (+)"
                className={`flex h-9 w-9 items-center justify-center rounded-xl border text-foreground transition ${
                  plusOpen ? "border-primary bg-primary/20 text-primary" : "border-primary/30 bg-background/70 hover:border-primary hover:text-primary"
                }`}
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => insertTriggerSymbol("@")}
                aria-label="Viittaa kohteeseen (@)"
                aria-expanded={trigger?.type === "@"}
                title="Viittaa kohteeseen (@)"
                className={`flex h-9 w-9 items-center justify-center rounded-xl border text-foreground transition ${
                  trigger?.type === "@" ? "border-primary bg-primary/20 text-primary" : "border-primary/30 bg-background/70 hover:border-primary hover:text-primary"
                }`}
              >
                <AtSign className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => insertTriggerSymbol("/")}
                aria-label="Valitse hakualue (/)"
                aria-expanded={trigger?.type === "/"}
                title="Valitse osio (/)"
                className={`flex h-9 w-9 items-center justify-center rounded-xl border text-foreground transition ${
                  trigger?.type === "/" ? "border-primary bg-primary/20 text-primary" : "border-primary/30 bg-background/70 hover:border-primary hover:text-primary"
                }`}
              >
                <Slash className="h-4 w-4" />
              </button>
            </div>

            <input
              ref={inputRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setCursor(e.target.selectionStart ?? e.target.value.length);
                setDismissedTrigger(null);
                setPlusOpen(false);
              }}
              onClick={(e) => setCursor(e.currentTarget.selectionStart ?? input.length)}
              onKeyUp={(e) => setCursor(e.currentTarget.selectionStart ?? input.length)}
              onKeyDown={handleInputKeyDown}
              placeholder={pageContext ? "Kysy tästä sivusta… (@ viittaa, / osio)" : "Kysy sarjasta… (@ viittaa, / osio)"}
              className="min-w-0 flex-1 rounded-xl border border-primary/30 bg-background/70 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground"
            />
            <button
              disabled={busy || (!input.trim() && selectedRefs.length === 0 && selectedSlashes.length === 0 && attachments.length === 0)}
              className="shrink-0 rounded-xl bg-primary px-3.5 py-2 text-xs font-display uppercase tracking-widest text-primary-foreground disabled:opacity-50"
            >
              {busy ? "Vastaa…" : "Lähetä"}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
