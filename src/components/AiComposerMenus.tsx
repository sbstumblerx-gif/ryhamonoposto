import { ArrowLeft, ChevronRight, FileUp, ImagePlus, X } from "lucide-react";
import {
  type AiCatalogItem,
  type MentionCategory,
  type MentionCategoryMeta,
  type SlashCommandMeta,
  type SlashSection,
} from "@/lib/ai-assistant-shared";

export type QuickObjectMatch = {
  category: MentionCategory;
  item: AiCatalogItem;
};

type PlusMenuProps = {
  onPickPhoto: () => void;
  onPickFile: () => void;
  onClose: () => void;
};

export function AiPlusMenu({ onPickPhoto, onPickFile, onClose }: PlusMenuProps) {
  return (
    <div
      role="menu"
      aria-label="Lisää liite"
      className="absolute bottom-full left-0 z-30 mb-2 w-60 max-w-[calc(100vw-2rem)] rounded-xl border border-primary/40 bg-card/95 p-1.5 shadow-xl backdrop-blur"
    >
      <div className="flex items-center justify-between px-2 py-1 text-[10px] font-display uppercase tracking-widest text-muted-foreground">
        <span>Lisää liite AI:lle</span>
        <button type="button" onClick={onClose} aria-label="Sulje valikko" className="text-muted-foreground hover:text-foreground">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <button
        type="button"
        role="menuitem"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onPickPhoto}
        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-foreground transition hover:bg-primary/15"
      >
        <ImagePlus className="h-4 w-4 shrink-0 text-primary" />
        <div className="min-w-0">
          <div className="font-medium">Photo upload</div>
          <div className="text-[11px] text-muted-foreground">Valitse kuva galleriasta</div>
        </div>
      </button>
      <button
        type="button"
        role="menuitem"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onPickFile}
        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-foreground transition hover:bg-primary/15"
      >
        <FileUp className="h-4 w-4 shrink-0 text-primary" />
        <div className="min-w-0">
          <div className="font-medium">File upload</div>
          <div className="text-[11px] text-muted-foreground">PDF, teksti, CSV, JSON tai kuva</div>
        </div>
      </button>
    </div>
  );
}

type MentionMenuProps = {
  category: MentionCategory | null;
  query: string;
  loading: boolean;
  categories: MentionCategoryMeta[];
  items: AiCatalogItem[];
  quickMatches: QuickObjectMatch[];
  activeIndex: number;
  onHoverIndex: (index: number) => void;
  onSelectCategory: (category: MentionCategory) => void;
  onSelectItem: (category: MentionCategory, item: AiCatalogItem) => void;
  onBack: () => void;
  onClose: () => void;
};

export function AiMentionMenu({
  category,
  query,
  loading,
  categories,
  items,
  quickMatches,
  activeIndex,
  onHoverIndex,
  onSelectCategory,
  onSelectItem,
  onBack,
  onClose,
}: MentionMenuProps) {
  const trimmed = query.trim();

  return (
    <div
      role="listbox"
      aria-label="Viittaa kohteeseen"
      className="absolute bottom-full left-0 right-0 z-30 mb-2 max-h-64 overflow-y-auto rounded-xl border border-primary/40 bg-card/95 p-1.5 shadow-xl backdrop-blur"
    >
      <div className="flex items-center justify-between gap-2 border-b border-primary/20 px-2 py-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          {category ? (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={onBack}
              aria-label="Takaisin kategorioihin"
              className="rounded p-0.5 text-muted-foreground hover:bg-primary/15 hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
          ) : null}
          <span className="truncate font-display text-[11px] uppercase tracking-widest text-primary">
            {category ? `@${category}` : "@ Viittaa kohteeseen"}
          </span>
          <span className="truncate text-[10px] text-muted-foreground">
            {category ? (trimmed ? `Haku: ${trimmed}` : "Suositut") : trimmed ? `Suodatus: ${trimmed}` : "Valitse kategoria"}
          </span>
        </div>
        <button type="button" onClick={onClose} aria-label="Sulje valikko" className="text-muted-foreground hover:text-foreground">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {!category ? (
        <div className="mt-1 space-y-0.5">
          {categories.map((cat, idx) => (
            <button
              key={cat.key}
              type="button"
              role="option"
              aria-selected={activeIndex === idx}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => onHoverIndex(idx)}
              onClick={() => onSelectCategory(cat.key)}
              className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                activeIndex === idx ? "bg-primary/20 text-foreground" : "text-foreground hover:bg-primary/10"
              }`}
            >
              <div className="min-w-0 flex-1">
                <span className="font-semibold text-primary">{cat.label}</span>
                <span className="ml-2 text-muted-foreground">{cat.hint}</span>
              </div>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            </button>
          ))}
          {trimmed && quickMatches.length > 0 ? (
            <div className="mt-1 border-t border-primary/20 pt-1">
              <div className="px-2.5 py-0.5 text-[10px] uppercase tracking-widest text-muted-foreground">
                Suorat osumat
              </div>
              {quickMatches.map((m, i) => {
                const idx = categories.length + i;
                return (
                  <button
                    key={`${m.category}:${m.item.id}`}
                    type="button"
                    role="option"
                    aria-selected={activeIndex === idx}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => onHoverIndex(idx)}
                    onClick={() => onSelectItem(m.category, m.item)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                      activeIndex === idx ? "bg-primary/20 text-foreground" : "text-foreground hover:bg-primary/10"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{m.item.label}</div>
                      {m.item.subtitle ? <div className="truncate text-[11px] text-muted-foreground">{m.item.subtitle}</div> : null}
                    </div>
                    <span className="shrink-0 rounded border border-primary/30 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-primary">
                      @{m.category}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}
          {categories.length === 0 && quickMatches.length === 0 ? (
            <div className="px-2.5 py-3 text-center text-xs text-muted-foreground">Ei osumia haulle "{trimmed}".</div>
          ) : null}
        </div>
      ) : loading ? (
        <div className="px-2.5 py-3 text-center text-xs text-muted-foreground">Ladataan kohteita…</div>
      ) : items.length === 0 ? (
        <div className="px-2.5 py-3 text-center text-xs text-muted-foreground">
          Ei osumia kategoriassa @{category}{trimmed ? ` haulle "${trimmed}"` : ""}.
        </div>
      ) : (
        <div className="mt-1 space-y-0.5">
          {items.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              role="option"
              aria-selected={activeIndex === idx}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => onHoverIndex(idx)}
              onClick={() => onSelectItem(category, item)}
              className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                activeIndex === idx ? "bg-primary/20 text-foreground" : "text-foreground hover:bg-primary/10"
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{item.label}</div>
                {item.subtitle ? <div className="truncate text-[11px] text-muted-foreground">{item.subtitle}</div> : null}
              </div>
              {item.badge ? (
                <span className="shrink-0 rounded border border-primary/30 px-1.5 py-0.5 text-[10px] text-muted-foreground">
                  {item.badge}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

type SlashMenuProps = {
  query: string;
  commands: SlashCommandMeta[];
  activeIndex: number;
  onHoverIndex: (index: number) => void;
  onSelect: (section: SlashSection) => void;
  onClose: () => void;
};

export function AiSlashMenu({ query, commands, activeIndex, onHoverIndex, onSelect, onClose }: SlashMenuProps) {
  return (
    <div
      role="listbox"
      aria-label="Valitse hakualue"
      className="absolute bottom-full left-0 right-0 z-30 mb-2 max-h-60 overflow-y-auto rounded-xl border border-primary/40 bg-card/95 p-1.5 shadow-xl backdrop-blur"
    >
      <div className="flex items-center justify-between gap-2 border-b border-primary/20 px-2 py-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-display text-[11px] uppercase tracking-widest text-primary">/ Osio-haku</span>
          <span className="truncate text-[10px] text-muted-foreground">
            {query.trim() ? `Suodatus: /${query.trim()}` : "Hae koko osiosta"}
          </span>
        </div>
        <button type="button" onClick={onClose} aria-label="Sulje valikko" className="text-muted-foreground hover:text-foreground">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="mt-1 space-y-0.5">
        {commands.length === 0 ? (
          <div className="px-2.5 py-3 text-center text-xs text-muted-foreground">Ei vastaavaa osiota.</div>
        ) : (
          commands.map((cmd, idx) => (
            <button
              key={cmd.key}
              type="button"
              role="option"
              aria-selected={activeIndex === idx}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => onHoverIndex(idx)}
              onClick={() => onSelect(cmd.key)}
              className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                activeIndex === idx ? "bg-primary/20 text-foreground" : "text-foreground hover:bg-primary/10"
              }`}
            >
              <span className="font-semibold text-primary">{cmd.command}</span>
              <span className="truncate text-muted-foreground">{cmd.hint}</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}