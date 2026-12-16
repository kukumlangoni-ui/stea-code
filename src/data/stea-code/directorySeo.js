import { STEACODE_HOME_SEO } from "./homeSeo.js";

const directoryPages = {
  "/icons": {
    heading: "SVG Icons",
    title: "SVG Icons for Web Interfaces | STEACODE",
    description: "Browse and preview SVG icons for navigation, controls, and more. Search by name or filter by category. Sign in to copy the SVG source.",
    links: [
      ["/components", "Browse UI components"],
      ["/templates", "Browse website templates"],
      ["/tools", "Explore developer tools"],
    ],
  },
  "/components": {
    heading: "UI Components",
    title: "UI Components and Interface Effects | STEACODE",
    description: "Browse buttons, forms, cards, and animated interface effects. Open individual components to see how they look and explore the available code.",
    links: [
      ["/templates", "Browse website templates"],
      ["/tools", "Explore developer tools"],
      ["/products/liquid-glow-button", "Liquid Glow Button"],
      ["/products/clean-sign-up-form", "Clean Sign Up Form"],
    ],
  },
  "/templates": {
    heading: "Website Templates",
    title: "Website Templates and Page Layouts | STEACODE",
    description: "Browse website templates and page layouts for portfolio sites, hero sections, and more. Open individual designs to preview their layout and details.",
    links: [
      ["/components", "Browse UI components"],
      ["/templates?category=Hero%20Sections", "Browse hero section templates"],
      ["/templates?category=Pricing%20Tables", "Browse pricing table templates"],
      ["/tools", "Explore developer tools"],
      ["/products/synth-era-floating-jacket-hero", "SYNTH ERA Floating Jacket Hero"],
      ["/products/bento-grid-designer-portfolio", "Bento Grid Designer Portfolio"],
    ],
  },
};

const templateCategories = {
  "Hero Sections": {
    heading: "Website Hero Sections",
    title: "Website Hero Section Templates | STEACODE",
    description: "Compare website hero layouts for software and fashion storefronts. Preview how each design pairs its headline, primary action and artwork.",
    guide: "Start with the page’s main action. Keep the heading and button readable without relying on the artwork; preview narrow screens before choosing a layout.",
    links: [
      ["/products/synth-era-floating-jacket-hero", "SYNTH ERA Floating Jacket Hero"],
      ["/products/saas-chat-automation-hero", "SaaS Chat Automation Hero"],
      ["/templates", "Browse all website templates"],
      ["/tools/gradient-generator", "Create a CSS gradient"],
    ],
  },
  "Pricing Tables": {
    heading: "Pricing Table Templates",
    title: "Pricing Table and Plan Comparison Templates | STEACODE",
    description: "Explore pricing layouts for comparing multiple plans or switching billing periods. Preview distinct approaches before choosing a plan comparison design.",
    guide: "Keep equivalent features aligned across plans. When a billing toggle changes prices, show the billing period alongside the price. These previews are interface examples, not checkout systems.",
    links: [
      ["/products/pricing-table-toggle-2-2", "Pricing Table Toggle"],
      ["/products/pricing-table-3-tier-2", "Three-Tier Pricing Table"],
      ["/templates", "Browse all website templates"],
      ["/tools/box-shadow-generator", "Create a CSS box shadow"],
    ],
  },
};

export function steaCodeTemplateCategory(pathname, search = "") {
  const query = new URLSearchParams(search);
  const category = query.get("category");
  return pathname === "/templates"
    && Object.hasOwn(templateCategories, category)
    && query.getAll("category").length === 1
    && query.getAll("tab").length <= 1
    && (!query.has("tab") || query.get("tab") === "layouts")
    && [...query.keys()].every((key) => key === "category" || key === "tab" || key.startsWith("utm_"))
    ? category : null;
}

export function steaCodeDirectorySeo(pathname, search = "") {
  if (!Object.hasOwn(directoryPages, pathname)) return null;
  const category = steaCodeTemplateCategory(pathname, search);
  const categoryPage = category ? templateCategories[category] : null;
  return {
    ...(categoryPage || directoryPages[pathname]),
    canonical: "https://steacode.com" + pathname
      + (categoryPage ? "?category=" + encodeURIComponent(category) : ""),
    image: STEACODE_HOME_SEO.image,
    siteName: STEACODE_HOME_SEO.siteName,
  };
}
