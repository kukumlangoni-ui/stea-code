/**
 * Public media route — serves video and poster files from R2.
 *
 * GET /api/stea-code/media/{key}
 *
 * Used by:
 *  - Homepage product cards (video preview)
 *  - Product modal (video preview)
 *  - Admin product editor (video/poster preview)
 *
 * Cache strategy: 1-hour public cache. Product media rarely changes.
 * Range requests are supported (native R2 behavior) for video seeking.
 */

import { corsHeaders } from "../cors.js";
import { requireStaff } from "../staff-auth/middleware";
import { verifyFirebaseToken, extractBearerToken } from "../auth.js";
import type { WorkerEnv } from "../index.js";

const ADMIN_EMAILS = new Set(["stea.africa@gmail.com", "kukumlangoni@gmail.com"]);

export async function handleMedia(req: Request, env: any, key: string): Promise<Response> {
  const method = req.method;
  const origin = req.headers.get("origin");

  if (method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": origin || "*",
        "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
        "Access-Control-Allow-Headers": "Range, Content-Type",
        "Access-Control-Max-Age": "86400",
      },
    });
  }

  if (method !== "GET" && method !== "HEAD") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
    });
  }

  if (!key || !key.trim()) {
    return new Response(JSON.stringify({ error: "Missing media key" }), {
      status: 400,
      headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
    });
  }

  // Sanitize: no path traversal, no leading slashes
  const cleanKey = key.replace(/^\/+/, "").replace(/\.\./g, "");
  // Packages use the authenticated download route. Public media never serves them.
  if (cleanKey.split("/").includes("packages")) {
    return Response.json({ error: "Media not found" }, { status: 404, headers: corsHeaders(origin) });
  }
  if (!cleanKey) {
    return new Response(JSON.stringify({ error: "Invalid media key" }), {
      status: 400,
      headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
    });
  }

  try {
    // Parse image resize params (?width, ?height, ?quality, ?format) for R2
    // native image transforms. Only applies to image files; videos skip this.
    const sp = new URL(req.url).searchParams;
    const ext = (cleanKey.match(/\.([a-zA-Z0-9]+)$/) || [])[1]?.toLowerCase() || "";
    const isImage = ["jpg", "jpeg", "png", "gif", "webp", "avif"].includes(ext);
    const width = sp.get("width") ? Math.min(2000, Math.max(16, parseInt(sp.get("width")!, 10) || 0)) : 0;
    const height = sp.get("height") ? Math.min(2000, Math.max(16, parseInt(sp.get("height")!, 10) || 0)) : 0;
    const quality = sp.get("quality") ? Math.min(100, Math.max(10, parseInt(sp.get("quality")!, 10) || 80)) : 0;
    const format = sp.get("format")?.toLowerCase() || "";
    const transformsRequested = width > 0 || height > 0;
    const applyTransforms = isImage && transformsRequested && !req.headers.get("Range");

    const getOptions: any = {
      range: req.headers.get("Range")
        ? parseRangeHeader(req.headers.get("Range"))
        : undefined,
    };

    if (applyTransforms) {
      getOptions.transform = {
        type: "auto",
        ...(width > 0 ? { width } : {}),
        ...(height > 0 ? { height } : {}),
        ...(quality > 0 ? { quality } : {}),
        ...(format === "auto" ? {} : (format ? { format } : {})),
      };
    }

    const object = await env.STEA_BUCKET.get(cleanKey, getOptions);

    if (object === null) {
      return new Response(JSON.stringify({ error: "Media not found", key: cleanKey }), {
        status: 404,
        headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
      });
    }

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Content-Security-Policy", "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:");

    // Override with our cache + CORS policy
    headers.set("Cache-Control", "public, max-age=3600, s-maxage=86400");
    headers.set("Access-Control-Allow-Origin", origin || "*");
    headers.set("Accept-Ranges", "bytes");

    // Ensure content-type is set for common types if R2 didn't provide it
    if (!headers.get("Content-Type")) {
      const ext = (cleanKey.match(/\.([a-zA-Z0-9]+)$/) || [])[1]?.toLowerCase();
      const types: Record<string, string> = {
        mp4: "video/mp4",
        webm: "video/webm",
        jpg: "image/jpeg",
        jpeg: "image/jpeg",
        png: "image/png",
        gif: "image/gif",
        webp: "image/webp",
        pdf: "application/pdf",
        zip: "application/zip",
      };
      if (ext && types[ext]) {
        headers.set("Content-Type", types[ext]);
      }
    }

    // ?download=1 forces a download instead of an inline render. The HTML
    // `download` attribute is ignored cross-origin, so this is what makes the
    // eBook "Download PDF/ZIP" button actually save the file.
    if (new URL(req.url).searchParams.get("download") === "1") {
      const filename = cleanKey.split("/").pop() || "download";
      headers.set("Content-Disposition", `attachment; filename="${filename}"`);
    }

    // Handle range responses
    const range = req.headers.get("Range");
    if (range && object.size !== undefined) {
      const parsed = parseRangeHeader(range);
      if (parsed && parsed.offset < object.size) {
        const end = parsed.length !== undefined
          ? Math.min(parsed.offset + parsed.length - 1, object.size - 1)
          : object.size - 1;
        headers.set("Content-Range", `bytes ${parsed.offset}-${end}/${object.size}`);
        headers.set("Content-Length", String(end - parsed.offset + 1));
        return new Response(object.body, {
          status: 206,
          headers,
        });
      }
      // Invalid range -> return 416
      headers.set("Content-Range", `bytes */${object.size}`);
      return new Response(null, {
        status: 416,
        headers,
      });
    }

    return new Response(object.body, {
      status: 200,
      headers,
    });
  } catch (e: any) {
    return new Response(
      JSON.stringify({ error: "Media fetch failed", code: "MEDIA_FETCH_FAILED", detail: e?.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
      }
    );
  }
}

/**
 * Parse a Range header into { offset, length? } for R2's get() options.
 * Supports "bytes=X-Y" and "bytes=X-" formats.
 */
function parseRangeHeader(range: string | null): { offset: number; length?: number } | null {
  if (!range) return null;
  const match = range.match(/^bytes=(\d+)-(\d*)?$/);
  if (!match) return null;
  const offset = parseInt(match[1], 10);
  if (isNaN(offset)) return null;
  if (match[2] === "" || match[2] === undefined) {
    return { offset };
  }
  const end = parseInt(match[2], 10);
  if (isNaN(end) || end < offset) return null;
  return { offset, length: end - offset + 1 };
}

/**
 * POST /api/stea-code/media/upload
 * Accepts multipart form data with `productId` + `file` (video or image),
 * streams it to R2 bucket `STEA_BUCKET`, returns the storage key.
 */
export async function handleMediaUpload(req: Request, env: WorkerEnv): Promise<Response> {
  const origin = req.headers.get("origin");

  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": origin || "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "Access-Control-Max-Age": "86400",
      },
    });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
    });
  }

  // --- Auth: staff session (approver/owner) OR legacy Firebase admin ---
  const staffAuth = await requireStaff(req, env, "approver");
  if (staffAuth instanceof Response) {
    // Not an approved staff session — fall back to the legacy Firebase
    // admin check so already-deployed admin clients keep working.
    const token = extractBearerToken(req);
    let authorized = false;
    if (token) {
      try {
        const decoded = await verifyFirebaseToken(env, token);
        authorized = !!decoded.email && ADMIN_EMAILS.has(decoded.email);
      } catch {
        // fall through to unauthorized
      }
    }
    if (!authorized) return staffAuth;
  }
  // --- End auth check ---

  try {
    const form = await req.formData();
    const productId = String(form.get("productId") || "").trim();
    const file = form.get("file") as File | null;

    if (!productId) {
      return new Response(JSON.stringify({ error: "Missing productId" }), {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
      });
    }
    if (!file || typeof file === "string") {
      return new Response(JSON.stringify({ error: "Missing file" }), {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
      });
    }

    if (file.size > 100 * 1024 * 1024) {
      return new Response(JSON.stringify({ error: "File too large (max 100MB)" }), {
        status: 413,
        headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
      });
    }

    const isVideo = file.type.startsWith("video/");
    const isImage = file.type.startsWith("image/");
    if (!isVideo && !isImage) {
      return new Response(JSON.stringify({ error: "Only video or image files allowed" }), {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
      });
    }

    const ext = (file.name.split(".").pop() || (isVideo ? "mp4" : "jpg")).toLowerCase();
    const timestamp = Date.now();
    const slot = isVideo ? "preview" : "poster";
    const key = `products/${productId}/${slot}/${slot}-${timestamp}.${ext}`;

    // Stream directly to R2 — never buffer the full file in memory.
    // Buffering breaks on larger videos (Worker CPU/memory limits).
    const stream = file.stream();
    await env.STEA_BUCKET.put(key, stream, {
      httpMetadata: { contentType: file.type || (isVideo ? "video/mp4" : "image/jpeg") },
    });

    return new Response(JSON.stringify({
      ok: true,
      key,
      url: `/api/stea-code/media/${key}`,
      size: file.size,
      kind: isVideo ? "video" : "poster",
    }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e?.message || "Upload failed" }), {
      status: 500,
      headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
    });
  }
}
