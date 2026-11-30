export const MENTION_CATEGORY_KEYS = [
  "race",
  "driver",
  "season",
  "card",
  "team",
  "news",
  "contract",
  "post",
] as const;
export type MentionCategory = (typeof MENTION_CATEGORY_KEYS)[number];

export const SLASH_SECTION_KEYS = [
  "teams",
  "drivers",
  "news",
  "contracts",
  "races",
  "cards",
  "posts",
] as const;
export type SlashSection = (typeof SLASH_SECTION_KEYS)[number];

export type AiCatalogItem = {
  id: string;
  label: string;
  subtitle?: string;
  badge?: string;
  searchText: string;
};

export type AiReferenceCatalog = Record<MentionCategory, AiCatalogItem[]>;

export type AiReference = {
  category: MentionCategory;
  id: string;
  label: string;
  subtitle?: string;
};

export type AiAttachmentKind = "image" | "pdf" | "text";

export type AiAttachment = {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: AiAttachmentKind;
  dataUrl?: string;
  textContent?: string;
};

export type MentionCategoryMeta = {
  key: MentionCategory;
  label: string;
  hint: string;
  aliases: string[];
};

export const MENTION_CATEGORIES: MentionCategoryMeta[] = [
  { key: "race", label: "@race", hint: "Valitse kilpailu", aliases: ["race", "races", "kilpailu", "kisa"] },
  { key: "driver", label: "@driver", hint: "Valitse kuljettaja", aliases: ["driver", "drivers", "kuljettaja", "kuski"] },
  { key: "season", label: "@season", hint: "Valitse kausi", aliases: ["season", "seasons", "kausi"] },
  { key: "card", label: "@card", hint: "Valitse kortti", aliases: ["card", "cards", "kortti"] },
  { key: "team", label: "@team", hint: "Valitse tiimi", aliases: ["team", "teams", "tiimi", "talli"] },
  { key: "news", label: "@news", hint: "Valitse uutinen otsikon mukaan", aliases: ["news", "uutinen", "uutiset"] },
  { key: "contract", label: "@contract", hint: "Rata-, kuljettaja- tai moottorisopimus", aliases: ["contract", "contracts", "sopimus", "sopimukset"] },
  { key: "post", label: "@post", hint: "Valitse postaus tekstin mukaan", aliases: ["post", "posts", "postaus", "julkaisu"] },
];

export type SlashCommandMeta = {
  key: SlashSection;
  command: `/${SlashSection}`;
  hint: string;
  aliases: string[];
};

export const SLASH_COMMANDS: SlashCommandMeta[] = [
  { key: "teams", command: "/teams", hint: "Hae kaikista tiimeistä", aliases: ["teams", "tiimit", "tallit"] },
  { key: "drivers", command: "/drivers", hint: "Hae kaikista kuljettajista", aliases: ["drivers", "kuljettajat", "kuskit"] },
  { key: "news", command: "/news", hint: "Hae kaikista uutisista", aliases: ["news", "uutiset"] },
  { key: "contracts", command: "/contracts", hint: "Hae kaikista sopimuksista", aliases: ["contracts", "sopimukset"] },
  { key: "races", command: "/races", hint: "Hae kaikista kilpailuista", aliases: ["races", "kilpailut", "kisat"] },
  { key: "cards", command: "/cards", hint: "Hae kaikista korteista", aliases: ["cards", "kortit"] },
  { key: "posts", command: "/posts", hint: "Hae kaikista postauksista", aliases: ["posts", "postaukset", "julkaisut"] },
];

export const MAX_ATTACHMENTS = 4;
export const MAX_IMAGE_PDF_BYTES = 8 * 1024 * 1024;
export const MAX_TEXT_FILE_BYTES = 1024 * 1024;

const IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const TEXT_EXTENSIONS = new Set([
  "txt", "md", "csv", "tsv", "json", "xml", "html", "htm", "css",
  "js", "mjs", "cjs", "ts", "tsx", "jsx", "py", "sql", "yml", "yaml", "log",
]);

export function classifyAttachment(name: string, mimeType: string): { kind: AiAttachmentKind; maxBytes: number } | null {
  const mime = mimeType.split(";")[0]?.trim().toLowerCase() ?? "";
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (IMAGE_MIMES.has(mime) || (!mime && ["jpg", "jpeg", "png", "webp", "gif"].includes(ext))) {
    return { kind: "image", maxBytes: MAX_IMAGE_PDF_BYTES };
  }
  if (mime === "application/pdf" || ext === "pdf") {
    return { kind: "pdf", maxBytes: MAX_IMAGE_PDF_BYTES };
  }
  if (mime.startsWith("text/") || mime === "application/json" || mime === "application/xml" || TEXT_EXTENSIONS.has(ext)) {
    return { kind: "text", maxBytes: MAX_TEXT_FILE_BYTES };
  }
  return null;
}

export type ActiveTrigger =
  | { type: "/"; start: number; end: number; query: string }
  | { type: "@"; start: number; end: number; category: MentionCategory | null; query: string };

function resolveCategoryAlias(token: string): MentionCategory | null {
  const lower = token.toLowerCase();
  for (const cat of MENTION_CATEGORIES) {
    if (cat.aliases.includes(lower)) return cat.key;
  }
  return null;
}

/** Detects an active @ or / trigger token immediately before the cursor. */
export function findActiveTrigger(text: string, cursor: number): ActiveTrigger | null {
  const before = text.slice(0, Math.max(0, Math.min(cursor, text.length)));

  // Match an @ trigger starting at beginning or after whitespace.
  // Supports "@", "@dr", "@driver", "@driver:stum", "@driver stumblerx"
  const atIdx = before.lastIndexOf("@");
  const slashIdx = before.lastIndexOf("/");

  if (slashIdx > atIdx && (slashIdx === 0 || /\s/.test(before[slashIdx - 1] ?? ""))) {
    const token = before.slice(slashIdx + 1);
    if (!/\s/.test(token)) {
      return { type: "/", start: slashIdx, end: before.length, query: token };
    }
  }

  if (atIdx >= 0 && (atIdx === 0 || /\s/.test(before[atIdx - 1] ?? ""))) {
    const body = before.slice(atIdx + 1);
    // Check "@category:query" or "@category query"
    const sepMatch = /^([a-zA-ZäöåÄÖÅ]+)[:\s](.*)$/.exec(body);
    if (sepMatch) {
      const cat = resolveCategoryAlias(sepMatch[1] ?? "");
      if (cat) {
        return { type: "@", start: atIdx, end: before.length, category: cat, query: sepMatch[2] ?? "" };
      }
      // Spaces after an unknown word end the trigger.
      return null;
    }
    if (!/\s/.test(body)) {
      return { type: "@", start: atIdx, end: before.length, category: null, query: body };
    }
  }

  return null;
}

export function filterMentionCategories(query: string): MentionCategoryMeta[] {
  const q = query.trim().toLowerCase();
  if (!q) return MENTION_CATEGORIES;
  return MENTION_CATEGORIES.filter(
    (c) =>
      c.key.includes(q) ||
      c.hint.toLowerCase().includes(q) ||
      c.aliases.some((a) => a.includes(q)),
  );
}

export function filterSlashCommands(query: string): SlashCommandMeta[] {
  const q = query.trim().toLowerCase().replace(/^\/+/, "");
  if (!q) return SLASH_COMMANDS;
  return SLASH_COMMANDS.filter(
    (c) =>
      c.key.includes(q) ||
      c.hint.toLowerCase().includes(q) ||
      c.aliases.some((a) => a.includes(q)),
  );
}

/** Returns top popular items when query is empty, or narrows live to matching items as you type. */
export function filterCatalogItems(items: AiCatalogItem[], query: string, limit = 8): AiCatalogItem[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return items.slice(0, limit);
  const tokens = trimmed.split(/\s+/).filter(Boolean);
  const matches: AiCatalogItem[] = [];
  for (const item of items) {
    const haystack = item.searchText.toLowerCase();
    if (tokens.every((t) => haystack.includes(t))) {
      matches.push(item);
      if (matches.length >= limit) break;
    }
  }
  return matches;
}

/** Extracts explicit /teams, /drivers, etc. typed directly into a prompt on submit. */
export function extractInlineSlashSections(prompt: string): { sections: SlashSection[]; cleanedPrompt: string } {
  const found = new Set<SlashSection>();
  const cleaned = prompt
    .replace(/(^|\s)\/(teams|drivers|news|contracts|races|cards|posts)(?=\s|$|[.,?!])/gi, (match, lead, word) => {
      found.add(String(word).toLowerCase() as SlashSection);
      return String(lead);
    })
    .replace(/\s+/g, " ")
    .trim();
  return { sections: [...found], cleanedPrompt: cleaned };
}

export function emptyCatalog(): AiReferenceCatalog {
  return {
    race: [],
    driver: [],
    season: [],
    card: [],
    team: [],
    news: [],
    contract: [],
    post: [],
  };
}