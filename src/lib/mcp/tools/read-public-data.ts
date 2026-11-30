import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { PUBLIC_TABLES } from "@/lib/public-data.server";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "read_public_data",
  title: "Julkinen data",
  description: `Read-only access to any public RyhäMonoposto dataset (all text and public content). Tables: ${PUBLIC_TABLES.join(", ")}. Use offset to page through rows.`,
  inputSchema: {
    table: z.enum(PUBLIC_TABLES).describe("Public dataset to read."),
    limit: z.number().int().min(1).max(500).default(200),
    offset: z.number().int().min(0).max(100000).default(0),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ table, limit, offset }, ctx) => {
    const supabase = supabaseForUser(ctx);
    const { data, error } = await (supabase as any).from(table).select("*").range(offset, offset + limit - 1);
    if (error) throw new ToolError(`Could not read ${table}.`);
    const rows = data ?? [];
    return { content: [{ type: "text", text: JSON.stringify(rows) }], structuredContent: { table, rows } };
  },
});
