/**
 * downloadImage.js — copy / download a product image on the user's device.
 *
 * Copy strategy (the part that used to break):
 *   1. The ClipboardItem MUST be constructed synchronously inside the click
 *      handler, holding a PROMISE for the blob. Safari/iOS revoke clipboard
 *      permission if the write happens after an `await` (fetch) — passing a
 *      promise keeps the user-gesture chain alive in every browser.
 *   2. Chrome/Firefox only accept `image/png` in the clipboard, so every blob
 *      (jpeg, webp, svg…) is rasterized/converted to PNG before the write.
 *   3. If the async clipboard API is missing or rejects, fall back to a
 *      contentEditable selection + document.execCommand("copy").
 *
 * Download strategy: fetch as a Blob → object URL → temporary anchor with
 * the `download` attribute. Works same-origin and cross-origin (as long as
 * the media host sends CORS headers, which /api/stea-code/media does).
 * If the fetch is blocked, the image opens in a new tab so the visitor can
 * right-click → Save Image, and we rethrow so the caller can say so.
 */

const MIME_EXT = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
  "image/avif": "avif",
  "image/bmp": "bmp",
};

function slugify(name) {
  return String(name || "steacode-image")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "steacode-image";
}

function extensionFromUrl(url) {
  try {
    const path = new URL(url, window.location.origin).pathname;
    const match = path.match(/\.([a-z0-9]{2,5})(?:[?#]|$)/i);
    return match ? match[1].toLowerCase() : null;
  } catch {
    return null;
  }
}

function triggerAnchorDownload(href, fileName, openInNewTab) {
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = fileName;
  anchor.rel = "noopener";
  if (openInNewTab) anchor.target = "_blank";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

/**
 * Convert any image blob to PNG — the only raster type every browser accepts
 * in the async clipboard. Returns the original blob when it is already PNG.
 * Drawing happens through a blob: URL, so the canvas is never tainted even
 * for cross-origin sources (we already hold the raw bytes).
 */
async function toPngBlob(blob) {
  const type = (blob.type || "").toLowerCase();
  if (type === "image/png") return blob;

  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("IMAGE_DECODE_FAILED"));
      el.src = objectUrl;
    });
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || 1200;
    canvas.height = img.naturalHeight || 900;
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    const png = await new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG_ENCODE_FAILED"))), "image/png")
    );
    return png;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/** Legacy fallback: select a rendered image and copy it with execCommand. */
async function execCommandCopyBlob(blob) {
  const objectUrl = URL.createObjectURL(blob);
  const holder = document.createElement("div");
  holder.contentEditable = "true";
  holder.style.cssText =
    "position:fixed;left:-9999px;top:0;opacity:0;pointer-events:none;";
  const img = document.createElement("img");
  img.src = objectUrl;
  holder.appendChild(img);
  document.body.appendChild(holder);

  let copied = false;
  try {
    // Give the <img> a beat to start decoding — an empty image never copies.
    await new Promise((r) => setTimeout(r, 60));
    const range = document.createRange();
    range.selectNodeContents(holder);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copied = document.execCommand("copy");
    selection.removeAllRanges();
  } finally {
    holder.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }

  if (!copied) throw new Error("CLIPBOARD_BLOCKED");
  return "image/png";
}

/**
 * Fetch the raw image bytes as a Blob. Exported so callers can warm a cache:
 * the SECOND copy/download of the same image then needs zero network time.
 * @returns {Promise<Blob>}
 */
export async function fetchImageBlob(imageUrl) {
  const response = await fetch(imageUrl, {
    credentials: "same-origin",
    redirect: "follow",
    mode: "cors",
  });
  if (!response.ok) throw new Error(`FETCH_FAILED ${response.status}`);
  return response.blob();
}

/**
 * Copy an image to the system clipboard as PNG.
 *
 * @param {string} imageUrl - full URL or same-origin media path to the image.
 * @param {Blob} [prefetchedBlob] - optional already-fetched bytes. When given,
 *   no network request happens at all — the clipboard write starts instantly
 *   (useful for repeat clicks). When omitted the fetch starts synchronously
 *   inside this call, which keeps Safari's user-gesture chain alive.
 * @returns {Promise<string>} the MIME type that was copied (always image/png).
 * @throws {Error} when the image can't be fetched or the clipboard is blocked.
 */
export function copyImageToClipboard(imageUrl, prefetchedBlob) {
  if (!imageUrl || typeof imageUrl !== "string") {
    return Promise.reject(new Error("No image URL provided"));
  }

  // Start the fetch NOW (still inside the user gesture) and convert to PNG.
  // Safari requires the ClipboardItem to be built synchronously with this
  // promise — awaiting anything before the write loses the permission.
  const pngPromise = prefetchedBlob
    ? Promise.resolve(toPngBlob(prefetchedBlob))
    : fetchImageBlob(imageUrl).then((raw) => toPngBlob(raw));

  const asyncClipboardReady =
    typeof ClipboardItem !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.write === "function";

  if (asyncClipboardReady) {
    return navigator.clipboard
      .write([new ClipboardItem({ "image/png": pngPromise })])
      .then(() => "image/png")
      .catch(async (err) => {
        console.warn("[copy-image] clipboard.write rejected, trying execCommand:", err);
        // The write failed (permission, focus, unsupported type…) — the blob
        // promise is already running, reuse it for the legacy fallback.
        const blob = await pngPromise;
        return execCommandCopyBlob(blob);
      });
  }

  return pngPromise.then((blob) => execCommandCopyBlob(blob));
}

/**
 * Download an image file to the user's device.
 * @param {string} imageUrl - full URL or same-origin media path to the image.
 * @param {string} [baseName] - preferred file name (extension is derived
 *   from the blob MIME type or the URL path).
 * @returns {Promise<{ fileName: string, blobType: string }>}
 * @throws {Error} when the image cannot be fetched or decoded.
 */
export async function downloadImageFile(imageUrl, baseName) {
  if (!imageUrl || typeof imageUrl !== "string") {
    throw new Error("No image URL provided");
  }

  const base = slugify(baseName);
  let objectUrl = null;

  try {
    const blob = await fetchImageBlob(imageUrl);
    const extension =
      MIME_EXT[blob.type] || extensionFromUrl(imageUrl) || "png";
    const fileName = `${base}.${extension}`;

    objectUrl = URL.createObjectURL(blob);
    triggerAnchorDownload(objectUrl, fileName, false);
    return { fileName, blobType: blob.type || "image/png" };
  } catch (err) {
    // The blob fetch failed (CORS, 403, network). Open the raw image in a new
    // tab so the visitor can right-click → Save Image. window.open is tried
    // first because it's the most reliable way to surface the image; if the
    // browser blocks it as a popup (the await above dropped the user-gesture
    // context), fall back to a target=_blank anchor click. Either way we
    // rethrow so the caller shows a Save-Image hint instead of a false success.
    console.error("[download-image] fetch failed, opening fallback tab:", err);
    const fallbackExt = extensionFromUrl(imageUrl) || "png";
    const win = window.open(imageUrl, "_blank", "noopener,noreferrer");
    if (!win) {
      triggerAnchorDownload(imageUrl, `${base}.${fallbackExt}`, true);
    }
    throw err;
  } finally {
    if (objectUrl) {
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    }
  }
}
