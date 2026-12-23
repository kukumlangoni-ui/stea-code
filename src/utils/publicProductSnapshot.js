// The Pages handler emits this marker only after confirming a published
// product. Capture plain public text before createRoot clears the shell.
export function capturePublicProductSnapshot(doc, path) {
  if (!/^\/products\/[A-Za-z0-9][A-Za-z0-9_-]{0,190}\/?$/.test(path || "") ||
      !doc?.documentElement?.hasAttribute("data-steacode-product")) return null;
  const name = doc.querySelector("#root > main > h1")?.textContent?.trim();
  const description = doc.querySelector("#root > main > p")?.textContent?.trim();
  if (!name || !description) return null;
  const details = { path, name, description };
  const category = doc.querySelector("#root [data-product-category] span")?.textContent?.trim();
  const frameworks = Array.from(doc.querySelectorAll("#root [data-product-frameworks] span"), el => el.textContent.trim()).filter(Boolean);
  const guide = Array.from(doc.querySelectorAll("#root [data-product-guide] p"), el => el.textContent.trim()).filter(Boolean);
  if (category) details.category = category;
  if (frameworks.length) details.frameworks = frameworks;
  // A fixed, previously public demo; never trust arbitrary embedded URLs.
  if (path.replace(/\/$/, "") === "/products/venom-button-2" && doc.querySelector("#root [data-product-demo]")) {
    details.demo = true;
    details.guide = guide;
  }
  return details;
}

export function createProductSnapshotReader(snapshot) {
  return (path) => {
    // Once the SPA leaves this path, never show the original product again.
    if (snapshot?.path !== path) snapshot = null;
    return snapshot;
  };
}

export const readInitialProductSnapshot = createProductSnapshotReader(
  typeof document !== "undefined" && typeof window !== "undefined"
    ? capturePublicProductSnapshot(document, window.location.pathname)
    : null
);

export function classifyProductFailure(error) {
  // A proxy/HTML 404, malformed response, blocked or failed request is not
  // proof that a product was removed. Only valid product-API JSON 404 is.
  return error?.status === 404 &&
    !["INVALID_RESPONSE_TYPE", "MALFORMED_JSON"].includes(error.code)
    ? "missing" : "unavailable";
}
