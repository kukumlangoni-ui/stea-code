/**
 * Entitlements endpoint.
 *
 * GET /api/stea-code/entitlements/me
 * Auth: Firebase ID token (Bearer)
 *
 * Returns the list of productIds the current user has access to,
 * plus a convenience hasProLifetime flag.
 */

import { corsHeaders } from "../cors";
import { resolveRequestUser } from "../auth";
import type { WorkerEnv } from "../index";

export async function handleEntitlementsMe(req: Request, env: WorkerEnv): Promise<Response> {
  try {
    const user = await resolveRequestUser(req, env);
    if (!user?.email) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        {
          status: 401,
          headers: { "Content-Type": "application/json", ...corsHeaders(req.headers.get("origin")) },
        }
      );
    }

    const result = await env.DB.prepare(
      "SELECT productId FROM purchases WHERE lower(email) = ? AND lower(status) = 'paid'"
    )
      .bind(user.email)
      .all();

    const rows = result.results || [];
    const productIds = rows.map((r: any) => r.productId).filter(Boolean);
    const hasProLifetime = productIds.includes("pro-lifetime");

    return new Response(
      JSON.stringify({ hasProLifetime, productIds }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders(req.headers.get("origin")) },
      }
    );
  } catch (e: any) {
    console.error("[entitlements] error:", e?.message || e);
    return new Response(
      JSON.stringify({ error: e?.message || "Failed to fetch entitlements" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders(req.headers.get("origin")) },
      }
    );
  }
}

/**
 * GET /api/stea-code/purchases
 * Auth: Firebase ID token (Bearer)
 *
 * Returns the current user's purchases (entitlements joined with order +
 * product snapshot) for the "My Library / My Purchases" page.
 */
export async function handlePurchases(req: Request, env: WorkerEnv): Promise<Response> {
  try {
    const user = await resolveRequestUser(req, env);
    if (!user?.email) {
      // Anonymous visitors have an empty library. The Cloudflare Access gate was
      // removed, so returning 401 here rendered a broken "Could not load your
      // purchases" state for logged-out users instead of the empty-library view.
      // Per-product download / access is still enforced by /products/:id/access.
      return new Response(
        JSON.stringify({ ok: true, purchases: [] }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders(req.headers.get("origin")) } }
      );
    }
    const email = user.email;

    // 1. All purchases for this email
    const purchaseRows = await env.DB.prepare(
      "SELECT * FROM purchases WHERE lower(email) = ? AND lower(status) = 'paid' ORDER BY grantedAt DESC"
    ).bind(email).all();

    const purchases: any[] = [];
    for (const ent of (purchaseRows.results || []) as any[]) {
      const productId = ent.productId;

      // 2. Order info (amount, currency, status, date)
      let order: any = null;
      if (ent.orderId) {
        order = await env.DB.prepare(
          "SELECT id, amount, currency, status, createdAt FROM orders WHERE id = ?"
        ).bind(ent.orderId).first();
      }

      // 3. Product snapshot for the card
      let snapshot: any = null;
      if (productId && productId !== "pro-lifetime") {
        const product = await env.DB.prepare(
          "SELECT id, titleEn, titleZh, posterImageUrl, pricingType FROM products WHERE id = ? OR slug = ?"
        ).bind(productId, productId).first();
        if (product) {
          snapshot = {
            id: product.id,
            title: product.titleEn || product.titleZh || productId,
            thumbnail: product.posterImageUrl || null,
            productType: product.pricingType === "premium" ? "Premium" : (product.pricingType || "Product"),
          };
        }
      } else if (productId === "pro-lifetime") {
        snapshot = {
          id: "pro-lifetime",
          title: "STEA Code Pro — Lifetime Access",
          thumbnail: null,
          productType: "Membership",
        };
      }

      const currency = (order?.currency || "usd").toUpperCase();
      const amount = Number(order?.amount || 0);

      purchases.push({
        id: ent.id,
        orderId: ent.orderId || null,
        productId: productId || null,
        status: order?.status || "paid",
        licenseType: ent.licenseType || "personal",
        currency,
        subtotal: amount,
        discountAmount: 0,
        finalAmount: amount,
        createdAt: order?.createdAt || ent.grantedAt,
        paidAt: order?.createdAt || ent.grantedAt,
        grantedAt: ent.grantedAt,
        productSnapshot: snapshot,
      });
    }

    return new Response(
      JSON.stringify({ ok: true, purchases }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders(req.headers.get("origin")) } }
    );
  } catch (e: any) {
    console.error("[purchases] error:", e?.message || e);
    return new Response(
      JSON.stringify({ error: e?.message || "Failed to fetch purchases", code: "PURCHASES_FAILED" }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders(req.headers.get("origin")) } }
    );
  }
}

/** Access reflects publication. Historical purchases remain separate. */
export async function handleProductAccess(req: Request, env: WorkerEnv, productId: string): Promise<Response> {
  const row = await env.DB.prepare(
    "SELECT status, deleted_at FROM products WHERE id = ? OR slug = ? ORDER BY (id = ?) DESC LIMIT 1"
  ).bind(productId, productId, productId).first<{ status: string; deleted_at: string | null }>();
  const access = row?.status === "published" && row.deleted_at == null;
  return Response.json({ access }, {
    status: access ? 200 : 404,
    headers: { "Cache-Control": "no-store", ...corsHeaders(req.headers.get("origin")) },
  });
}
