import { describe, expect, it } from "vitest";
import {
  classifyAttachment,
  extractInlineSlashSections,
  filterCatalogItems,
  filterMentionCategories,
  filterSlashCommands,
  findActiveTrigger,
  MENTION_CATEGORY_KEYS,
  SLASH_SECTION_KEYS,
} from "./ai-assistant-shared";

describe("assistant @ and / triggers", () => {
  it("supports all 8 @ categories and all 7 / sections", () => {
    expect(MENTION_CATEGORY_KEYS).toEqual([
      "race",
      "driver",
      "season",
      "card",
      "team",
      "news",
      "contract",
      "post",
    ]);
    expect(SLASH_SECTION_KEYS).toEqual([
      "teams",
      "drivers",
      "news",
      "contracts",
      "races",
      "cards",
      "posts",
    ]);
  });

  it("detects @ category step and narrows into object step when typing", () => {
    expect(findActiveTrigger("@", 1)).toEqual({ type: "@", start: 0, end: 1, category: null, query: "" });
    expect(findActiveTrigger("Compare @dr", 11)).toEqual({ type: "@", start: 8, end: 11, category: null, query: "dr" });
    expect(findActiveTrigger("@driver stum", 12)).toEqual({ type: "@", start: 0, end: 12, category: "driver", query: "stum" });
    expect(findActiveTrigger("@contract bahrain", 17)).toEqual({ type: "@", start: 0, end: 17, category: "contract", query: "bahrain" });
    expect(findActiveTrigger("@post voitto", 12)).toEqual({ type: "@", start: 0, end: 12, category: "post", query: "voitto" });
    expect(filterMentionCategories("con").map((c) => c.key)).toEqual(["contract"]);
  });

  it("detects / triggers, filters sections, and extracts inline slash commands on submit", () => {
    expect(findActiveTrigger("/", 1)).toEqual({ type: "/", start: 0, end: 1, query: "" });
    expect(findActiveTrigger("Search /co", 10)).toEqual({ type: "/", start: 7, end: 10, query: "co" });
    expect(filterSlashCommands("dr").map((c) => c.command)).toEqual(["/drivers"]);
    expect(extractInlineSlashSections("/teams /contracts who uses Ferrari?")).toEqual({
      sections: ["teams", "contracts"],
      cleanedPrompt: "who uses Ferrari?",
    });
  });

  it("previews popular objects when empty and shrinks live to matching objects when typing", () => {
    const contracts = [
      { id: "circuit:bahrain", label: "Bahrain", subtitle: "Rata • 2026–2030", searchText: "Bahrain rata circuit 2026-2030" },
      { id: "driver:stumblerx", label: "Stumblerx", subtitle: "Kuljettaja • 2028 asti", searchText: "Stumblerx kuljettaja driver 2028" },
      { id: "team:wibedi", label: "Wibedi", subtitle: "Moottorisopimus • Ferrari", searchText: "Wibedi tiimi team moottori Ferrari" },
    ];
    expect(filterCatalogItems(contracts, "", 2).map((x) => x.id)).toEqual(["circuit:bahrain", "driver:stumblerx"]);
    expect(filterCatalogItems(contracts, "wib", 8).map((x) => x.id)).toEqual(["team:wibedi"]);
    expect(filterCatalogItems(contracts, "bahrain", 8).map((x) => x.id)).toEqual(["circuit:bahrain"]);
    expect(filterCatalogItems(contracts, "stumblerx", 8).map((x) => x.id)).toEqual(["driver:stumblerx"]);
  });

  it("classifies images, PDFs, and text files and rejects unsupported binary types", () => {
    expect(classifyAttachment("photo.jpg", "image/jpeg")?.kind).toBe("image");
    expect(classifyAttachment("results.pdf", "application/pdf")?.kind).toBe("pdf");
    expect(classifyAttachment("laps.csv", "text/csv")?.kind).toBe("text");
    expect(classifyAttachment("archive.zip", "application/zip")).toBeNull();
  });
});