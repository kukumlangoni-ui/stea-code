// Only verified public listing fields. No code, credentials, purchases,
// private metadata, guessed framework claims or generic licensing statements.
const plain = (value) => typeof value === "string"
  ? Array.from(value.replace(/\p{Surrogate}/gu, "�").replace(/\s+/g, " ").trim()).slice(0, 2000).join("")
  : "";

const venomGuide = [
  "Move the pointer toward the glossy button: the tendrils extend and grab the glove. Move farther away to see them stretch, detach and return to the button. On a touch device, try dragging a finger across the demo.",
  "The public demo uses a native HTML button, WebGL for the liquid effect and canvas for the glove. It also includes an ordinary button fallback when WebGL cannot start.",
  "Consider this effect for a playful landing-page call to action. Keep the button text meaningful and test the surrounding layout on touch screens and with reduced motion before integrating it. The demo illustrates the interaction, not a complete checkout or navigation flow.",
];

export function verifiedProductGuide(slug) {
  return slug === "venom-button-2" ? [...venomGuide] : [];
}

export function publicProductDetails(product, slug) {
  const category = plain(product.category);
  const frameworks = Array.isArray(product.frameworks) ? product.frameworks.map(plain).filter(Boolean).slice(0, 12) : [];
  const guide = verifiedProductGuide(slug);
  return {
    description: plain(product.shortDescriptionEn || product.description || product.shortDescriptionZh || product.descriptionZh),
    category,
    frameworks,
    guide,
    demo: slug === "venom-button-2" && product.slug === slug && product.titleEn === "Venom Button",
  };
}
