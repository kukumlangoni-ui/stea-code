import { serveTextPreview } from "../../../../../scripts/text-preview-bridge.mjs";
export const onRequest = context => serveTextPreview(context, "preview-card");
