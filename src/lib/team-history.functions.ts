import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { listTeamStints as list, saveTeamStintRecord, deleteTeamStintRecord } from "./team-history.server";

export const listTeamStints = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ driverSlug: z.string().optional(), teamSlug: z.string().optional() }).parse(d))
  .handler(({ data }) => list(data));

const StintInput = z.object({
  id: z.string().uuid().optional(),
  driver_slug: z.string().min(1),
  team_slug: z.string().min(1),
  role: z.enum(["race", "reserve"]),
  start_year: z.number().int().min(2025).max(2100),
  end_year: z.number().int().min(2025).max(2100).nullable(),
  start_race_id: z.string().uuid().nullable().default(null),
  end_race_id: z.string().uuid().nullable().default(null),
}).refine(value => value.end_year == null || value.end_year >= value.start_year, { message: "Päättymisvuosi ei voi olla alkamisvuotta aiempi." });

export const saveTeamStint = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => StintInput.parse(d))
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("./admin-session.server");
    await requireAdmin();
    return saveTeamStintRecord(data);
  });

export const deleteTeamStint = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("./admin-session.server");
    await requireAdmin();
    return deleteTeamStintRecord(data.id);
  });
