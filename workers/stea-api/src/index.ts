/**
 * STEA Code API — Cloudflare Worker entry point.
 *
 * Routes all /api/stea-code/* and /api/admin/stea-code/* requests.
 * Uses:
 *  - Firestore REST API (cached OAuth JWT via Web Crypto)
 *  - Native R2 binding (env.STEA_BUCKET)
 *  - AWS SigV4 signed URLs for downloads
 *  - Firebase Auth ID token verification (Web Crypto)
 */

import { corsHeaders, isPreflight, preflightResponse } from "./cors";
import { handleCatalog, handleProduct } from "./routes/catalog";
import { handleChatSearch, handleChatTrending } from "./routes/chatbot";
import { handleBlogList, handleBlogPost } from "./routes/blog";
import { handlePreview, handleFreeContent, handleContent, handleProductPreviewCard, handleSalesPage, handleBookContent } from "./routes/content";
import { handleEntitlementsMe, handlePurchases, handleProductAccess } from "./routes/entitlements";
import { handleDownload } from "./routes/download";
import { handleAuthMe, handleLoginEmail, handleAccessLogin, handleAccessLogout, handleAuthSendCode, handleAuthVerifyCode } from "./routes/auth";
import { handleStoreLead } from "./routes/leads";
import { handleNewsletterSubscribe } from "./routes/newsletter";
import { handleMedia, handleMediaUpload } from "./routes/media";
import {
  handleRecordView,
  handleRecordLike,
  handleRecordCopy,
  handleProductStats,
  handleGetFavorites,
  handleAddFavorite,
  handleRemoveFavorite,
  handleToggleFavorite,
} from "./routes/engagement";
import {
  handleAdminProducts,
  handleAdminCreateProduct,
  handleAdminUpdateProduct,
  handleAdminDeleteProduct,
  handleAdminGetSource,
  handleAdminPutSource,
  handleAdminPutPreview,
  handleAdminGetPreview,
  handleAdminPackageUpload,
  handleAdminPreviewUpload,
  handleAdminBookUpload,
  handleAdminOrders,
  handleAdminEntitlements,
  handleAdminUsers,
  handleAdminUsersList,
  handleAdminSyncFirebaseUsers,
  handleAdminStats,
} from "./routes/admin";
import {
  handleStaffLogin,
  handleStaffLogout,
  handleStaffMe,
  handleListStaff,
  handleCreateStaff,
  handleUpdateStaff,
  handleDeleteStaff,
  handleResetStaffPassword,
  handleForceLogout,
  handleStaffProducts,
  handleStaffAudit,
  handleStaffApprovals,
  handleStaffApprove,
} from "./routes/staff";
import {
  handleSubmitRevision,
  handleListRevisions,
  handleGetRevision,
  handleApproveRevision,
  handleRejectRevision,
} from "./routes/revisions";
import {
  handleListNotifications,
  handleMarkNotificationRead,
  handleMarkAllNotificationsRead,
  handleStaffActivity,
} from "./routes/notifications";

export interface WorkerEnv {
  // D1
  DB: D1Database;
  // Firebase Auth (project ID only — no service account needed)
  FIREBASE_PROJECT_ID: string;
  // Staff auth bootstrap (optional — only used when staff_users is empty)
  STAFF_BOOTSTRAP_EMAIL?: string;
  STAFF_BOOTSTRAP_PASSWORD?: string;
  // Resend (optional — needed for OTP email delivery). Bind as secret.
  RESEND_API_KEY?: string;
  RESEND_FROM?: string;
  /** Display name for the sender, e.g. "SteaCode". */
  RESEND_FROM_NAME?: string;
  // R2
  R2_ACCOUNT_ID: string;
  R2_ACCESS_KEY_ID: string;
  R2_SECRET_ACCESS_KEY: string;
  R2_BUCKET_NAME: string;
  STEA_BUCKET: R2Bucket;
}

export default {
  async fetch(request: Request, env: WorkerEnv, ctx: ExecutionContext): Promise<Response> {
    // CORS preflight
    if (isPreflight(request)) {
      return preflightResponse(request);
    }

    const url = new URL(request.url);
    const path = url.pathname;

    // Strip leading /api for matching
    const apiPath = path.replace(/^\/api/, "");
    const method = request.method;

    try {
      // ============ Public routes ============

      if (method === "POST" && ["/stea-code/checkout", "/stea-code/checkout-product", "/stea-code/orders"].includes(apiPath)) {
        return Response.json({ code: "CHECKOUT_DISABLED", error: "The STEACODE catalog is free." }, {
          status: 410, headers: corsHeaders(request.headers.get("origin")),
        });
      }

      // Cloudflare Access session check — must be excluded from the Access app
      if (apiPath === "/auth/me" && method === "GET") {
        return handleAuthMe(request, env);
      }

      // Retired unverified login
      if (apiPath === "/auth/login-email" && method === "POST") {
        return handleLoginEmail(request);
      }

      // POST /api/auth/send-code — issue 6‑digit OTP
      if (apiPath === "/auth/send-code" && method === "POST") {
        return handleAuthSendCode(request, env);
      }

      // POST /api/auth/verify-code — consume OTP, mint session
      if (apiPath === "/auth/verify-code" && method === "POST") {
        return handleAuthVerifyCode(request, env);
      }

      // Cloudflare Access login / logout entry points
      if (apiPath === "/auth/login" && method === "GET") {
        return handleAccessLogin(request);
      }
      if (apiPath === "/auth/logout" && method === "GET") {
        return await handleAccessLogout(request, env);
      }

      // Public lead capture for the premium soft gate (no auth by design)
      if (apiPath === "/store/lead" && method === "POST") {
        return handleStoreLead(request, env);
      }

      // Public newsletter signup (no auth, no session — marketing list only)
      if (apiPath === "/newsletter/subscribe" && method === "POST") {
        return handleNewsletterSubscribe(request, env);
      }

      // POST /api/log-error — receive frontend error logs
      if (apiPath === "/log-error" && method === "POST") {
        try {
          const body: any = await request.json();
          const logEntry = {
            id: crypto.randomUUID(),
            level: body.level || "error",
            message: String(body.message || body.data?.[0] || body.reason || "").slice(0, 2000),
            stack: String(body.stack || body.error || body.reason || "").slice(0, 4000),
            url: String(body.url || body.filename || "").slice(0, 500),
            userAgent: String(request.headers.get("user-agent") || "").slice(0, 300),
            createdAt: new Date().toISOString(),
          };
          // Store in D1 for later inspection — best effort, never break
          try {
            await env.DB.prepare(
              `INSERT INTO error_logs (id, level, message, stack, url, user_agent, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?)`
            ).bind(
              logEntry.id, logEntry.level, logEntry.message, logEntry.stack,
              logEntry.url, logEntry.userAgent, logEntry.createdAt
            ).run();
          } catch (dbErr) {
            // Table may not exist yet — just log to worker console
            console.warn("[log-error] DB insert failed (table may not exist):", dbErr);
          }
          return new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: { "Content-Type": "application/json", ...corsHeaders(request.headers.get("origin")) },
          });
        } catch (e) {
          return new Response(JSON.stringify({ ok: false }), {
            status: 500,
            headers: { "Content-Type": "application/json", ...corsHeaders(request.headers.get("origin")) },
          });
        }
      }

      // ============ Public blog ============
      // GET /api/blog — summary list (no `content` column)
      if (apiPath === "/blog" && method === "GET") {
        return handleBlogList(request, env);
      }
      // GET /api/blog/:slug — single post with full HTML content
      if (apiPath.startsWith("/blog/") && method === "GET") {
        let slug = "";
        try {
          slug = decodeURIComponent(apiPath.slice("/blog/".length));
        } catch {
          return new Response(JSON.stringify({ error: "invalid slug" }), {
            status: 400,
            headers: {
              "Content-Type": "application/json",
              ...corsHeaders(request.headers.get("origin")),
            },
          });
        }
        return handleBlogPost(request, env, slug);
      }

      if (apiPath === "/stea-code/catalog" && method === "GET") {
        return handleCatalog(request, env, ctx);
      }

      // Chatbot: natural-language product search + dynamic trending prompts.
      // Public, cached, no auth — fetched lazily by the assistant widget.
      if (apiPath === "/stea-code/chat/search" && method === "GET") {
        return handleChatSearch(request, env);
      }
      if (apiPath === "/stea-code/chat/trending" && method === "GET") {
        return handleChatTrending(request, env);
      }

      const productMatch = apiPath.match(/^\/stea-code\/products\/([^/]+)$/);
      if (productMatch && method === "GET") {
        return handleProduct(request, env, productMatch[1]);
      }

      const previewMatch = apiPath.match(/^\/stea-code\/products\/([^/]+)\/preview$/);
      if (previewMatch && method === "GET") {
        return handlePreview(request, env, previewMatch[1]);
      }

      const previewCardMatch = apiPath.match(/^\/stea-code\/products\/([^/]+)\/preview-card$/);
      if (previewCardMatch && method === "GET") {
        return handleProductPreviewCard(request, env, previewCardMatch[1]);
      }

      const freeContentMatch = apiPath.match(/^\/stea-code\/products\/([^/]+)\/free-content$/);
      if (freeContentMatch && method === "GET") {
        return handleFreeContent(request, env, freeContentMatch[1]);
      }

      const contentMatch = apiPath.match(/^\/stea-code\/products\/([^/]+)\/content$/);
      if (contentMatch && method === "GET") {
        return handleContent(request, env, contentMatch[1]);
      }

      // eBook 3D cover / sales page (public)
      const salesPageMatch = apiPath.match(/^\/stea-code\/products\/([^/]+)\/sales-page$/);
      if (salesPageMatch && method === "GET") {
        return handleSalesPage(request, env, salesPageMatch[1]);
      }

      // eBook full chapters + download URL (auth + entitlement required)
      const bookContentMatch = apiPath.match(/^\/stea-code\/products\/([^/]+)\/book-content$/);
      if (bookContentMatch && method === "GET") {
        return handleBookContent(request, env, bookContentMatch[1]);
      }

      // Product download — Cloudflare Access email required
      const downloadMatch = apiPath.match(/^\/stea-code\/products\/([^/]+)\/download$/);
      if (downloadMatch && method === "GET") {
        return handleDownload(request, env, downloadMatch[1]);
      }
      const downloadAliasMatch = apiPath.match(/^\/download\/([^/]+)$/);
      if (downloadAliasMatch && method === "GET") {
        return handleDownload(request, env, downloadAliasMatch[1]);
      }

      // Public media (video, poster, images) from R2
      // /api/stea-code/media/upload (POST)
      if (apiPath === "/stea-code/media/upload" && method === "POST") {
        return handleMediaUpload(request, env);
      }
      if (apiPath === "/stea-code/media/upload" && method === "OPTIONS") {
        return handleMediaUpload(request, env);
      }

      // /api/stea-code/media/products/...
      const mediaMatch = apiPath.match(/^\/stea-code\/media\/(.+)$/);
      if (mediaMatch) {
        return handleMedia(request, env, mediaMatch[1]);
      }

      // Product stats (bulk)
      if (apiPath === "/stea-code/product-stats" && method === "GET") {
        return handleProductStats(request, env);
      }

      // View counter
      const viewMatch = apiPath.match(/^\/stea-code\/products\/([^/]+)\/view$/);
      if (viewMatch && method === "POST") {
        return handleRecordView(request, env, viewMatch[1]);
      }

      // Like counter (public, anonymous — state tracked client-side)
      const likeMatch = apiPath.match(/^\/stea-code\/products\/([^/]+)\/like$/);
      if (likeMatch && method === "POST") {
        return handleRecordLike(request, env, likeMatch[1]);
      }

      // Copy counter
      const copyMatch = apiPath.match(/^\/stea-code\/products\/([^/]+)\/copy$/);
      if (copyMatch && method === "POST") {
        return handleRecordCopy(request, env, copyMatch[1]);
      }

      // Entitlements for current user (auth required)
      if (apiPath === "/stea-code/entitlements/me" && method === "GET") {
        return handleEntitlementsMe(request, env);
      }

      // Purchases / My Library (auth required)
      if (apiPath === "/stea-code/purchases" && method === "GET") {
        return handlePurchases(request, env);
      }

      // Per-product access check (auth required)
      const accessMatch = apiPath.match(/^\/stea-code\/products\/([^/]+)\/access$/);
      if (accessMatch && method === "GET") {
        return handleProductAccess(request, env, accessMatch[1]);
      }

      // Favorites — list (auth required)
      if (apiPath === "/stea-code/favorites" && method === "GET") {
        return handleGetFavorites(request, env);
      }

      // Favorites — toggle (auth required)
      const favMatch = apiPath.match(/^\/stea-code\/favorites\/([^/]+)$/);
      if (favMatch && method === "POST") {
        return handleToggleFavorite(request, env, favMatch[1]);
      }
      if (favMatch && method === "DELETE") {
        return handleRemoveFavorite(request, env, favMatch[1]);
      }

      // ============ Admin routes ============
      if (apiPath === "/admin/stea-code/products" && method === "GET") {
        return handleAdminProducts(request, env);
      }

      if (apiPath === "/admin/stea-code/orders" && method === "GET") {
        return handleAdminOrders(request, env);
      }

      if (apiPath === "/admin/stea-code/entitlements" && method === "GET") {
        return handleAdminEntitlements(request, env);
      }

      if (apiPath === "/admin/users" && method === "GET") {
        return handleAdminUsersList(request, env);
      }

      if (apiPath === "/admin/stea-code/users" && method === "GET") {
        return handleAdminUsers(request, env);
      }
      if (apiPath === "/admin/stea-code/users/sync" && method === "POST") {
        return handleAdminSyncFirebaseUsers(request, env);
      }

      if (apiPath === "/admin/stea-code/stats" && method === "GET") {
        return handleAdminStats(request, env);
      }
      if (apiPath === "/admin/stea-code/products" && method === "POST") {
        return handleAdminCreateProduct(request, env, ctx);
      }

      const adminSourceMatch = apiPath.match(/^\/admin\/stea-code\/products\/([^/]+)\/source$/);
      if (adminSourceMatch && method === "GET") {
        return handleAdminGetSource(request, env, adminSourceMatch[1]);
      }
      if (adminSourceMatch && method === "PUT") {
        return handleAdminPutSource(request, env, adminSourceMatch[1]);
      }

      const adminPreviewPutMatch = apiPath.match(/^\/admin\/stea-code\/products\/([^/]+)\/preview$/);
      if (adminPreviewPutMatch && method === "GET") {
        return handleAdminGetPreview(request, env, adminPreviewPutMatch[1]);
      }
      if (adminPreviewPutMatch && method === "PUT") {
        return handleAdminPutPreview(request, env, adminPreviewPutMatch[1]);
      }

      const adminPackageMatch = apiPath.match(/^\/admin\/stea-code\/products\/([^/]+)\/package\/upload$/);
      if (adminPackageMatch && method === "POST") {
        return handleAdminPackageUpload(request, env, adminPackageMatch[1]);
      }

      const adminPreviewMatch = apiPath.match(/^\/admin\/stea-code\/products\/([^/]+)\/preview\/upload$/);
      if (adminPreviewMatch && method === "POST") {
        return handleAdminPreviewUpload(request, env, adminPreviewMatch[1]);
      }

      const adminBookMatch = apiPath.match(/^\/admin\/stea-code\/products\/([^/]+)\/book\/upload$/);
      if (adminBookMatch && method === "POST") {
        return handleAdminBookUpload(request, env, adminBookMatch[1]);
      }

      const adminProductMatch = apiPath.match(/^\/admin\/stea-code\/products\/([^/]+)$/);
      if (adminProductMatch && (method === "PATCH" || method === "PUT")) {
        return handleAdminUpdateProduct(request, env, adminProductMatch[1], ctx);
      }
      if (adminProductMatch && method === "DELETE") {
        return handleAdminDeleteProduct(request, env, adminProductMatch[1]);
      }

      // ============ Staff auth routes ============
      // POST /api/stea-code/staff/login
      if (apiPath === "/stea-code/staff/login" && method === "POST") {
        return handleStaffLogin(request, env);
      }
      // POST /api/stea-code/staff/logout
      if (apiPath === "/stea-code/staff/logout" && method === "POST") {
        return handleStaffLogout(request, env);
      }
      // GET /api/stea-code/staff/me
      if (apiPath === "/stea-code/staff/me" && method === "GET") {
        return handleStaffMe(request, env);
      }
      // Staff users collection
      if (apiPath === "/stea-code/staff/users" && method === "GET") {
        return handleListStaff(request, env);
      }
      if (apiPath === "/stea-code/staff/users" && method === "POST") {
        return handleCreateStaff(request, env);
      }
      // Per-user sub-actions (reset-password, force-logout) — match before :id
      const staffResetPwMatch = apiPath.match(/^\/stea-code\/staff\/users\/([^/]+)\/reset-password$/);
      if (staffResetPwMatch && method === "POST") {
        return handleResetStaffPassword(request, env, staffResetPwMatch[1]);
      }
      const staffForceLogoutMatch = apiPath.match(/^\/stea-code\/staff\/users\/([^/]+)\/force-logout$/);
      if (staffForceLogoutMatch && method === "POST") {
        return handleForceLogout(request, env, staffForceLogoutMatch[1]);
      }
      const staffUserMatch = apiPath.match(/^\/stea-code\/staff\/users\/([^/]+)$/);
      if (staffUserMatch && (method === "PATCH" || method === "PUT")) {
        return handleUpdateStaff(request, env, staffUserMatch[1]);
      }
      if (staffUserMatch && method === "DELETE") {
        return handleDeleteStaff(request, env, staffUserMatch[1]);
      }
      // Staff products
      if (apiPath === "/stea-code/staff/products" && method === "GET") {
        return handleStaffProducts(request, env);
      }
      // Staff product approval
      const staffApproveMatch = apiPath.match(/^\/stea-code\/staff\/products\/([^/]+)\/approve$/);
      if (staffApproveMatch && method === "POST") {
        return handleStaffApprove(request, env, staffApproveMatch[1]);
      }
      // Staff audit log
      if (apiPath === "/stea-code/staff/audit" && method === "GET") {
        return handleStaffAudit(request, env);
      }
      // Pending approvals
      if (apiPath === "/stea-code/staff/approvals" && method === "GET") {
        return handleStaffApprovals(request, env);
      }

      // ---- Revision approval workflow (editor submissions) ----
      // POST /api/stea-code/staff/revisions/submit
      if (apiPath === "/stea-code/staff/revisions/submit" && method === "POST") {
        return handleSubmitRevision(request, env);
      }
      // GET /api/stea-code/staff/revisions
      if (apiPath === "/stea-code/staff/revisions" && method === "GET") {
        return handleListRevisions(request, env);
      }
      // POST /api/stea-code/staff/revisions/:id/approve  |  reject
      const revApproveMatch = apiPath.match(/^\/stea-code\/staff\/revisions\/([^/]+)\/approve$/);
      if (revApproveMatch && method === "POST") {
        return handleApproveRevision(request, env, revApproveMatch[1]);
      }
      const revRejectMatch = apiPath.match(/^\/stea-code\/staff\/revisions\/([^/]+)\/reject$/);
      if (revRejectMatch && method === "POST") {
        return handleRejectRevision(request, env, revRejectMatch[1]);
      }
      // GET /api/stea-code/staff/revisions/:id
      const revGetMatch = apiPath.match(/^\/stea-code\/staff\/revisions\/([^/]+)$/);
      if (revGetMatch && method === "GET") {
        return handleGetRevision(request, env, revGetMatch[1]);
      }

      // ---- Notifications ----
      if (apiPath === "/stea-code/staff/notifications" && method === "GET") {
        return handleListNotifications(request, env);
      }
      if (apiPath === "/stea-code/staff/notifications/read-all" && method === "POST") {
        return handleMarkAllNotificationsRead(request, env);
      }
      const notifReadMatch = apiPath.match(/^\/stea-code\/staff\/notifications\/([^/]+)\/read$/);
      if (notifReadMatch && method === "POST") {
        return handleMarkNotificationRead(request, env, notifReadMatch[1]);
      }

      // ---- Activity feed (owner/approver) ----
      if (apiPath === "/stea-code/staff/activity" && method === "GET") {
        return handleStaffActivity(request, env);
      }

      // ============ 404 ============
      return new Response(JSON.stringify({ error: "Not found", path: apiPath }), {
        status: 404,
        headers: { "Content-Type": "application/json", ...corsHeaders(request.headers.get("origin")) },
      });
    } catch (e: any) {
      console.error("[stea-api] Unhandled error:", e);
      return new Response(
        JSON.stringify({ error: "Internal server error", detail: e?.message }),
        {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders(request.headers.get("origin")) },
        }
      );
    }
  },
};
