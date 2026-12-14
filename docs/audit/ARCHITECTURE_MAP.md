# Runtime map

```mermaid
flowchart TD
  Browser --> Pages[Pages SPA and product metadata function]
  Pages --> App[main.jsx to App.jsx]
  App --> Home[HomeV2, store, reader, blog, chatbot]
  App --> Gate[StaffAuthGate]
  Gate --> Admin[admin-v2 and Studio]
  Home --> Worker
  Admin --> Worker
  Worker --> D1[(DB / stea-code-db)]
  Worker --> R2[(STEA_BUCKET / steacode)]
  Worker --> Mail[OTP delivery]
  Worker --> Identity[Access JWT and legacy Firebase verification]
  Worker --> Edge[Versioned homepage cache]
  Worker --> IndexNow
  Express -->|default STEACODE proxy| Worker
  Express -->|local handlers| Firestore
  Express -->|historical webhook| Stripe
```

Wrangler routes steacode.com/api/* and code.stea.africa/api/* to stea-api. Deployment state is unverified. The Vite proxy and server.ts can reach live services. Offline tests serve dist on loopback and intercept requests. The Express proxy precedes local product routes. Explicit empty proxy origin selects Firestore handlers. There is no automatic D1/Firestore replication in this path.

## Data contracts

| Surface | Identity and validation | Storage, response and caching |
|---|---|---|
| Catalog, details and chat | Public. Published and undeleted. Homepage also needs homepageVisible. SQL filters apply before pagination. | products, sources, previews and meta. Browser first-page revalidation and versioned edge cache. Detail supports slug. Check migration 014. |
| Preview, free-content, sales-page | Public published records. Authored HTML runs in sandboxed frames. | products and companion documents. Missing or hidden returns 404. Preview responses have separate cache headers. |
| Content, book-content, download | Signed-in identity. Download checks package key and R2 configuration. | D1, signed R2 redirect. Public sample/cover media is separate. No paid gate. |
| Identity | Email code, signed Access assertion or legacy verified Firebase identity. Staff sessions have separate status and role checks. | users, sessions, verification_codes, staff_users and staff_sessions. Missing mail configuration fails closed. |
| Product writes | Staff writer or Firebase admin. Editors create drafts. Owner/approver and ownership checks depend on operation. | products, sources, previews, staff_audit, product_revisions and staff_notifications. Conflict returns 409. Media uploads use R2. |
| Historical orders | Customer identity for library. Owner paths for financial administration. | purchases, orders, entitlements. Worker checkout and order creation return 410. Express historical Stripe events require signatures. |
| Engagement | Public counters and authenticated favorites have different semantics. | products, favorites. Counter writes rotate catalog generation. Cost and repeat attribution remain open. |
| Blog, leads and telemetry | Public reads or submissions. | blog_posts, store_leads and error_logs. Review validation, consent, retention and rate limits. |

The route list below is a static dispatch inventory. It does not certify provider configuration, per-handler validation or authorization. Source line numbers refer to this checkpoint.

## Frontend paths in src/App.jsx

- L302 `/` → SteaCodeHomeV2
- L303 `/components` → SteaCodeHomeV2
- L304 `/templates` → SteaCodeHomeV2
- L305 `/kits` → SteaCodeHomeV2
- L306 `/library` → SteaCodeHomeV2
- L307 `/icons` → SteaCodeHomeV2
- L308 `/code/products/:slug` → SteaCodeHomeV2
- L309 `/products/:slug` → SteaCodeHomeV2
- L313 `/code` → /
- L314 `/layouts` → /templates
- L315 `/library/read/:slug` → LibraryReader
- L319 `/blog` → SteaCodeBlogPage
- L320 `/blog/:slug` → SteaCodeBlogPostPage
- L324 `/store` → StoreHomePage
- L325 `/store/read/:slug` → StoreReaderPage
- L326 `/store/:slug` → StoreSalesPage
- L327 `/code/*` → SteaCodeNotFoundPage
- L328 `/products/*` → SteaCodeNotFoundPage
- L329 `/daily` → /
- L330 `/developers` → /
- L331 `/dev` → /
- L334 `/staff/login` → StaffLoginPage
- L338 `/admin/*` → StaffAuthGate → SteaCodeAdminApp
- L345 `/admin` → /admin/products
- L347 `/code-admin/*` → StaffAuthGate → SteaCodeAdminApp
- L354 `/code-admin` → /code-admin/products
- L357 `/prompt-lab` → /code?view=tools
- L358 `/prompts` → /code?view=tools
- L359 `/prompt/*` → /code?view=tools
- L360 `/digital-tools` → /code?view=tools
- L361 `/tools` → /code?view=tools
- L362 `/subscriptions` → /code?view=tools
- L363 `/chatgpt` → /code?view=tools
- L364 `/ai` → /code?view=tools
- L365 `/courses` → /code?view=learn
- L366 `/learning` → /code?view=learn
- L367 `/exams` → /code?view=learn
- L368 `/necta` → /code?view=learn
- L369 `/notes` → /code?view=learn
- L370 `/past-papers` → /code?view=learn
- L379 `/about` → SteaCodeAboutPage
- L380 `/contact` → SteaCodeContactPage
- L381 `/privacy` → PrivacyPolicy
- L382 `/cookies` → CookiePolicy
- L383 `/terms` → SteaCodeTermsPage
- L384 `/licensing` → SteaCodeLicensingPage
- L386 `/hello` → /contact
- L387 `/book-a-call` → SteaCodeServicesPage
- L390 `/cookie-policy` → /cookies
- L393 `*` → SteaCodeNotFoundPage

## Worker dispatch in workers/stea-api/src/index.ts

- L119 `POST /api/stea-code/checkout`
- L119 `POST /api/stea-code/checkout-product`
- L119 `POST /api/stea-code/orders`
- L126 `GET /api/auth/me`
- L131 `POST /api/auth/login-email`
- L136 `POST /api/auth/send-code`
- L141 `POST /api/auth/verify-code`
- L146 `GET /api/auth/login`
- L149 `GET /api/auth/logout`
- L154 `POST /api/store/lead`
- L159 `POST /api/newsletter/subscribe`
- L164 `POST /api/log-error`
- L203 `GET /api/blog`
- L207 `GET /api/blog/*`
- L223 `GET /api/stea-code/catalog`
- L229 `GET /api/stea-code/chat/search`
- L232 `GET /api/stea-code/chat/trending`
- L237 `GET /api/stea-code/products/:id`
- L242 `GET /api/stea-code/products/:id/preview`
- L247 `GET /api/stea-code/products/:id/preview-card`
- L252 `GET /api/stea-code/products/:id/free-content`
- L257 `GET /api/stea-code/products/:id/content`
- L263 `GET /api/stea-code/products/:id/sales-page`
- L269 `GET /api/stea-code/products/:id/book-content`
- L275 `GET /api/stea-code/products/:id/download`
- L279 `GET /api/download/:id`
- L285 `POST /api/stea-code/media/upload`
- L288 `OPTIONS /api/stea-code/media/upload`
- L299 `GET /api/stea-code/product-stats`
- L305 `POST /api/stea-code/products/:id/view`
- L311 `POST /api/stea-code/products/:id/like`
- L317 `POST /api/stea-code/products/:id/copy`
- L322 `GET /api/stea-code/entitlements/me`
- L327 `GET /api/stea-code/purchases`
- L333 `GET /api/stea-code/products/:id/access`
- L338 `GET /api/stea-code/favorites`
- L344 `POST /api/stea-code/favorites/:id`
- L347 `DELETE /api/stea-code/favorites/:id`
- L352 `GET /api/admin/stea-code/products`
- L356 `GET /api/admin/stea-code/orders`
- L360 `GET /api/admin/stea-code/entitlements`
- L364 `GET /api/admin/users`
- L368 `GET /api/admin/stea-code/users`
- L371 `POST /api/admin/stea-code/users/sync`
- L375 `GET /api/admin/stea-code/stats`
- L378 `POST /api/admin/stea-code/products`
- L383 `GET /api/admin/stea-code/products/:id/source`
- L386 `PUT /api/admin/stea-code/products/:id/source`
- L391 `GET /api/admin/stea-code/products/:id/preview`
- L394 `PUT /api/admin/stea-code/products/:id/preview`
- L399 `POST /api/admin/stea-code/products/:id/package/upload`
- L404 `POST /api/admin/stea-code/products/:id/preview/upload`
- L409 `POST /api/admin/stea-code/products/:id/book/upload`
- L414 `PATCH/PUT /api/admin/stea-code/products/:id`
- L417 `DELETE /api/admin/stea-code/products/:id`
- L423 `POST /api/stea-code/staff/login`
- L427 `POST /api/stea-code/staff/logout`
- L431 `GET /api/stea-code/staff/me`
- L435 `GET /api/stea-code/staff/users`
- L438 `POST /api/stea-code/staff/users`
- L443 `POST /api/stea-code/staff/users/:id/reset-password`
- L447 `POST /api/stea-code/staff/users/:id/force-logout`
- L451 `PATCH/PUT /api/stea-code/staff/users/:id`
- L454 `DELETE /api/stea-code/staff/users/:id`
- L458 `GET /api/stea-code/staff/products`
- L463 `POST /api/stea-code/staff/products/:id/approve`
- L467 `GET /api/stea-code/staff/audit`
- L471 `GET /api/stea-code/staff/approvals`
- L477 `POST /api/stea-code/staff/revisions/submit`
- L481 `GET /api/stea-code/staff/revisions`
- L486 `POST /api/stea-code/staff/revisions/:id/approve`
- L490 `POST /api/stea-code/staff/revisions/:id/reject`
- L495 `GET /api/stea-code/staff/revisions/:id`
- L500 `GET /api/stea-code/staff/notifications`
- L503 `POST /api/stea-code/staff/notifications/read-all`
- L507 `POST /api/stea-code/staff/notifications/:id/read`
- L512 `GET /api/stea-code/staff/activity`

## Express registrations in server.ts

- `POST /api/stea-code/orders`
- `POST /api/stea-code/checkout`
- `POST /api/stea-code/checkout-product`
- `USE /api/stea-code`
- `USE /api/admin/stea-code`
- `USE /api/blog`
- `USE /api/newsletter`
- `POST /api/gemini`
- `POST /api/stea-code/stripe/webhook`
- `POST /api/stea-code/webhook`
- `POST /api/log-error`
- `GET /api/admin/users/stats`
- `POST /api/admin/users/sync`
- `GET /api/admin/users`
- `POST /api/admin/users`
- `DELETE /api/admin/users/:uid`
- `PATCH /api/admin/users/:uid/status`
- `PATCH /api/admin/users/:uid/role`
- `GET /api/admin/diagnostics`
- `GET /api/necta/schools`
- `GET /api/necta/results/:examType/:year/:schoolCode`
- `POST /api/orders`
- `POST /api/admin/notifications/send`
- `GET /api/stea-code/catalog`
- `GET /api/stea-code/products`
- `GET /api/stea-code/products/:productId`
- `GET /api/stea-code/products/:productId/preview`
- `GET /api/stea-code/products/:productId/access`
- `GET /api/stea-code/products/:productId/free-content`
- `GET /api/stea-code/products/:productId/content`
- `GET /api/stea-code/orders/:orderId`
- `GET /api/stea-code/purchases`
- `POST /api/stea-code/stats/views`
- `POST /api/stea-code/products/:productId/like`
- `GET /api/admin/stea-code/products`
- `POST /api/admin/stea-code/products`
- `GET /api/admin/stea-code/products/:productId`
- `PUT /api/admin/stea-code/products/:productId`
- `PATCH /api/admin/stea-code/products/:productId`
- `DELETE /api/admin/stea-code/products/:productId`
- `GET /api/admin/stea-code/products/:productId/preview`
- `PUT /api/admin/stea-code/products/:productId/preview`
- `GET /api/admin/stea-code/products/:productId/source`
- `PUT /api/admin/stea-code/products/:productId/source`
- `POST /api/admin/stea-code/products/:productId/package/upload`
- `POST /api/admin/stea-code/products/:productId/preview/upload`
- `GET /api/stea-code/products/:productId/download`
- `GET /api/admin/stea-code/orders`
- `GET /api/admin/stea-code/entitlements`
- `POST /api/notifications/send`
- `USE /api`

## Migration ledger

- `001_staff_auth.sql`
- `002_approvals.sql`
- `003_subcategories.sql`
- `004_user_sync.sql`
- `005_gallery.sql`
- `006_ebook.sql`
- `007_website_url.sql`
- `008_purchases.sql`
- `009_store_leads.sql`
- `010_users_sessions.sql`
- `011_verification_codes.sql`
- `013_blog.sql`
- `014_soft_delete.sql`
- `015_product_engagement.sql`
- `016_otp_attempts.sql`

The baseline already contains ebook, website and purchases definitions. Migration 004 assumes users exists before 010. No 012 file is present. The local SQL harness uses a compatible subset and omits backfills. Compare live schema and migration records before staging. Never replay the directory blindly.
