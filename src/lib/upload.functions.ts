import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const ALLOWED_VIDEO_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

const ALLOWED_AUDIO_TYPES = new Set([
  "audio/mpeg",
  "audio/mp4",
  "audio/webm",
  "audio/ogg",
  "audio/wav",
  "audio/x-m4a",
]);

const ALLOWED_ADMIN_MEDIA_TYPES = new Set([...ALLOWED_IMAGE_TYPES, ...ALLOWED_VIDEO_TYPES]);
const ALLOWED_CLUB_MEDIA_TYPES = new Set([...ALLOWED_IMAGE_TYPES, ...ALLOWED_VIDEO_TYPES, ...ALLOWED_AUDIO_TYPES]);
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const CLUB_MEDIA_SIGNED_TTL_SECONDS = 60 * 15;

function normalizeMime(contentType: string): string {
  return contentType.split(";")[0]?.trim().toLowerCase() ?? "";
}

const UploadInput = z.object({
  filename: z.string().min(1).max(200),
  contentType: z.string().min(1).max(100),
  base64: z.string().min(1).max(20_000_000),
});

const SignedMediaInput = z.object({
  filename: z.string().min(1).max(200),
  contentType: z.string().min(1).max(100).refine((value) => ALLOWED_ADMIN_MEDIA_TYPES.has(normalizeMime(value)), {
    message: "Vain sallitut kuva- ja videotiedostot ovat tuettuja",
  }),
});

export const createMediaUploadUrl = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => SignedMediaInput.parse(d))
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("./admin-session.server");
    await requireAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const cleanName = data.filename.replace(/[^a-zA-Z0-9._-]/g, "_");
    const key = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${cleanName}`;
    const { data: signed, error } = await supabaseAdmin.storage
      .from("media")
      .createSignedUploadUrl(key);

    if (error) throw error;
    return { key, token: signed.token };
  });

export const finalizeMediaUpload = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ key: z.string().min(1).max(500) }).parse(d))
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("./admin-session.server");
    await requireAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: signed, error } = await supabaseAdmin.storage
      .from("media")
      .createSignedUrl(data.key, 60 * 60 * 24 * 365 * 10);
    if (error) throw error;

    return { url: signed.signedUrl, key: data.key };
  });

/** Legacy/admin upload path retained for existing callers. */
export const uploadMedia = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => UploadInput.parse(d))
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("./admin-session.server");
    await requireAdmin();
    const mime = normalizeMime(data.contentType);
    if (!ALLOWED_ADMIN_MEDIA_TYPES.has(mime)) {
      throw new Error("Tiedostotyyppi ei ole sallittu (sallitut: JPG, PNG, WebP, GIF, AVIF, MP4, WebM, MOV)");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const cleanName = data.filename.replace(/[^a-zA-Z0-9._-]/g, "_");
    const key = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${cleanName}`;
    const buf = Buffer.from(data.base64, "base64");
    if (!buf.length || buf.length > MAX_UPLOAD_BYTES) {
      throw new Error("Tiedosto on tyhjä tai liian suuri (max 15 MB)");
    }

    const { error } = await supabaseAdmin.storage.from("media").upload(key, buf, {
      contentType: mime,
      upsert: false,
    });
    if (error) throw error;

    const { data: signed, error: sErr } = await supabaseAdmin.storage
      .from("media")
      .createSignedUrl(key, 60 * 60 * 24 * 365 * 10);
    if (sErr) throw sErr;

    return { url: signed.signedUrl, key };
  });

const UserUploadInput = z.object({
  filename: z.string().min(1).max(200),
  contentType: z.string().min(1).max(100),
  base64: z.string().min(1).max(7_000_000),
});

/** Avatar image upload for any signed-in user. */
export const uploadUserMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => UserUploadInput.parse(d))
  .handler(async ({ data, context }) => {
    const mime = normalizeMime(data.contentType);
    if (!ALLOWED_IMAGE_TYPES.has(mime)) throw new Error("Vain kuvatiedostot (JPG, PNG, WebP, GIF, AVIF) ovat sallittuja");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const cleanName = data.filename.replace(/[^a-zA-Z0-9._-]/g, "_");
    const key = `users/${context.userId}/avatars/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${cleanName}`;
    const buf = Buffer.from(data.base64, "base64");
    if (!buf.length || buf.length > MAX_AVATAR_BYTES) throw new Error("Tiedosto on liian suuri (max 5 MB)");

    const { error } = await supabaseAdmin.storage.from("media").upload(key, buf, { contentType: mime, upsert: false });
    if (error) throw error;
    const { data: signed, error: sErr } = await supabaseAdmin.storage.from("media").createSignedUrl(key, 60 * 60 * 24 * 365 * 10);
    if (sErr) throw sErr;
    return { url: signed.signedUrl, key };
  });

const ClubUploadInput = z.object({
  club_id: z.string().uuid(),
  filename: z.string().min(1).max(200),
  contentType: z.string().min(1).max(100),
  base64: z.string().min(1).max(20_000_000),
});

/** Private club chat attachment upload. Issues only a short-lived preview URL; messages store the storage key and re-sign per member read. */
export const uploadClubMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ClubUploadInput.parse(d))
  .handler(async ({ data, context }) => {
    const mime = normalizeMime(data.contentType);
    if (!ALLOWED_CLUB_MEDIA_TYPES.has(mime)) {
      throw new Error("Vain sallitut kuva-, ääni- ja videotiedostot ovat tuettuja");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: member } = await supabaseAdmin
      .from("club_members")
      .select("role")
      .eq("club_id", data.club_id)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!member) throw new Error("Et ole tämän klubin jäsen");

    const cleanName = data.filename.replace(/[^a-zA-Z0-9._-]/g, "_");
    const key = `clubs/${data.club_id}/${context.userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${cleanName}`;
    const buf = Buffer.from(data.base64, "base64");
    if (!buf.length || buf.length > MAX_UPLOAD_BYTES) throw new Error("Tiedosto on liian suuri (max 15 MB)");

    const { error } = await supabaseAdmin.storage.from("media").upload(key, buf, { contentType: mime, upsert: false });
    if (error) throw error;
    const { data: signed, error: sErr } = await supabaseAdmin.storage
      .from("media")
      .createSignedUrl(key, CLUB_MEDIA_SIGNED_TTL_SECONDS);
    if (sErr) throw sErr;
    return { storageKey: key, previewUrl: signed.signedUrl };
  });
export const createUserMediaUploadUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => SignedMediaInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const cleanName = data.filename.replace(/[^a-zA-Z0-9._-]/g, "_");
    const key = `user-posts/${context.userId}/${Date.now()}-${cleanName}`;
    const { data: signed, error } = await supabaseAdmin.storage.from("media").createSignedUploadUrl(key);
    if (error) throw error;
    return { key, token: signed.token };
  });

export const finalizeUserMediaUpload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ key: z.string().min(1).max(500) }).parse(d))
  .handler(async ({ data, context }) => {
    if (!data.key.startsWith(`user-posts/${context.userId}/`)) throw new Error("Forbidden");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: signed, error } = await supabaseAdmin.storage.from("media").createSignedUrl(data.key, 60 * 60 * 24 * 365 * 10);
    if (error) throw error;
    return { url: signed.signedUrl };
  });
