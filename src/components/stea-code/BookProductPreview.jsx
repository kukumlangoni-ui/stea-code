import React, { useEffect, useRef, useState } from "react";
import bookPreviewHtml from "./book-preview.html?raw";
import { getSteaCodeEbookSalesPage } from "../../services/steaCodeCommerce.js";

/**
 * BookProductPreview
 * ------------------
 * Renders an eBook's 3D cover / sales page inside a responsive iframe.
 *
 * The cover HTML comes from the product's `salesPageHtml` / `cardCoverHtml`
 * columns, fetched from the public GET /api/stea-code/products/:id/sales-page
 * endpoint. Neither is inlined into the catalog because a sales page is ~130KB
 * of HTML and the platform hosts several books — the card grid would balloon.
 *
 * Choosing a document:
 *   - mode="card"   → `cardCoverHtml` when the author has pasted one (a
 *     standalone 3D book, so nothing has to be cropped host-side), otherwise
 *     `salesPageHtml` as before.
 *   - mode="detail" → always `salesPageHtml` (the full landing page).
 *
 * Resolution order:
 *   1. The chosen document from the endpoint — what the author pasted.
 *   2. "Preview coming soon" placeholder — the endpoint answered, but this
 *      eBook has no cover authored yet.
 *   3. ./book-preview.html              — the official STEACODE 3D cover,
 *      used only when the endpoint is unreachable (e.g. an older worker
 *      deployment). Without this a network hiccup would blank every card,
 *      so the last known-good cover is preferred over an empty frame.
 *
 * Modes:
 *  - "detail" (default): full sales page (3D book + copy + CTA).
 *  - "card"            : compact crop — only the 3D book fills the frame.
 *    (The official sales page reacts to the `stea-preview-mode` message the
 *     host posts on load and hides its own copy/CTA in card mode.)
 *
 * An author-supplied sales page can post `{ type: "stea-ebook-buy" }` to the
 * host when its CTA is clicked — forwarded to `onBuy`.
 *
 * Props:
 *  - product : the eBook product object
 *  - onBuy   : () => void — fired when the in-page CTA is clicked
 *  - mode    : "detail" | "card"
 *  - className / style : forwarded to the iframe
 *
 * Card mode is a static preview on purpose: the iframe is `pointer-events: none`
 * so the whole card is one click target that opens the modal, and the cover's
 * own controls are hidden there (see coverBridge) rather than left dead.
 * Clicking inside an iframe never bubbles to the parent document, so if the
 * iframe were interactive the card's modal would silently stop opening.
 */
// Run layout adjustments inside the opaque frame. Covers may also implement
// stea-preview-mode themselves. Only the embedding window may switch modes.
const coverBridge = `
<style>body.mode-card .ctrl,body.mode-card .hint{display:none !important}</style>
<script>
window.addEventListener("message", function (e) {
  if (e.source !== parent || e.data?.type !== "stea-preview-mode") return;
  const card = e.data.mode === "card";
  document.documentElement.classList.toggle("card", card);
  document.documentElement.classList.toggle("modal", !card);
  document.body.classList.toggle("mode-card", card);
  document.body.classList.toggle("mode-detail", !card);
  window.dispatchEvent(new Event("resize"));
  const fitCover = window.__fit || window.fit;
  if (typeof fitCover === "function") fitCover.call(window);
});
</script>`;

export default function BookProductPreview({ product, onBuy, mode = "detail", className = "", style, ...rest }) {
  const iframeRef = useRef(null);
  const identity = product?.slug || product?.id || "";
  // "loading" → "ready" (author HTML) | "empty" (no cover) | "offline" (fallback)
  const [state, setState] = useState("loading");
  const [salesPageHtml, setSalesPageHtml] = useState("");
  const [cardCoverHtml, setCardCoverHtml] = useState("");

  useEffect(() => {
    let cancelled = false;
    if (!identity) {
      setState("empty");
      return;
    }
    setState("loading");
    getSteaCodeEbookSalesPage(identity)
      .then((res) => {
        if (cancelled) return;
        const page = typeof res?.salesPageHtml === "string" ? res.salesPageHtml : "";
        const card = typeof res?.cardCoverHtml === "string" ? res.cardCoverHtml : "";
        setSalesPageHtml(page);
        setCardCoverHtml(card);
        if (page.trim() || card.trim()) {
          setState("ready");
        } else {
          setState("empty");
        }
      })
      .catch(() => {
        if (!cancelled) setState("offline");
      });
    return () => { cancelled = true; };
  }, [identity]);

  // The card prefers the standalone cover; the modal always gets the full sales
  // page. Evaluated at render time so switching `mode` picks the other document
  // without refetching.
  const chosenHtml = mode === "card" && cardCoverHtml.trim() ? cardCoverHtml : salesPageHtml;
  const useBundledCover = state === "offline";
  const srcDoc = (useBundledCover ? bookPreviewHtml : chosenHtml) + coverBridge;

  const applyMode = () => {
    iframeRef.current?.contentWindow?.postMessage({ type: "stea-preview-mode", mode }, "*");
  };

  // iframe → host: forward the "Get the book" CTA.
  useEffect(() => {
    if (typeof onBuy !== "function") return;
    const handler = (event) => {
      if (iframeRef.current && event.source === iframeRef.current.contentWindow && event.data?.type === "stea-ebook-buy") {
        onBuy(product);
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [onBuy, product]);

  // Re-apply mode whenever the srcDoc loads (iframe reload resets body class).
  useEffect(() => {
    applyMode();
    // Mode only matters while mounted; no external deps needed beyond mode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, srcDoc]);

  // The grid reflows the card after load (breakpoints, sidebar, font swap), which
  // changes the iframe's viewport. A cover that measured itself once keeps the
  // old scale, so re-apply whenever the frame actually changes size. The iframe is
  // sized 100% by CSS, so content cannot feed back into this observer.
  useEffect(() => {
    const el = iframeRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => applyMode());
    observer.observe(el);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, srcDoc]);

  if (state === "loading") {
    // Resolving — keep the frame transparent so the surface beneath shows.
    return (
      <div className={className} style={{ width: "100%", height: "100%", background: "transparent", ...style }} />
    );
  }

  // No document for THIS mode → placeholder. Covers both "author pasted
  // nothing" and "author pasted only a card cover, this is the modal".
  if (state === "empty" || (state === "ready" && !chosenHtml.trim())) {
    return <BookPreviewPlaceholder product={product} className={className} style={style} />;
  }

  return (
    <iframe
      {...rest}
      ref={iframeRef}
      title={product?.titleEn || product?.title || "STEACODE eBook"}
      srcDoc={srcDoc}
      className={className}
      onLoad={applyMode}
      style={{
        width: "100%",
        height: "100%",
        minHeight: mode === "card" ? 0 : 300,
        border: "none",
        background: "transparent",
        display: "block",
        // Card previews are purely visual — clicks must pass through to the card.
        pointerEvents: mode === "card" ? "none" : undefined,
        ...style,
      }}
      sandbox="allow-scripts"
      loading="lazy"
    />
  );
}

/**
 * Static placeholder shown when an eBook has no cover authored yet.
 */
export function BookPreviewPlaceholder({ product, className = "", style }) {
  return (
    <div
      className={className}
      style={{
        width: "100%",
        height: "100%",
        minHeight: 220,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        background: "#f7f7f8",
        color: "#4b5563",
        textAlign: "center",
        padding: 24,
        ...style,
      }}
    >
      <div style={{ fontSize: 30 }} aria-hidden="true">📕</div>
      <div style={{ fontWeight: 700, fontSize: 15, color: "#111111" }}>
        {product?.titleEn || product?.title || "Untitled eBook"}
      </div>
      <div style={{ fontSize: 13, color: "#6b7280" }}>Preview coming soon</div>
    </div>
  );
}
