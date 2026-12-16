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
      ["/tools", "Explore developer tools"],
      ["/products/synth-era-floating-jacket-hero", "SYNTH ERA Floating Jacket Hero"],
      ["/products/bento-grid-designer-portfolio", "Bento Grid Designer Portfolio"],
    ],
  },
};

export function steaCodeDirectorySeo(pathname) {
  if (!Object.hasOwn(directoryPages, pathname)) return null;
  return {
    ...directoryPages[pathname],
    canonical: "https://steacode.com" + pathname,
    image: STEACODE_HOME_SEO.image,
    siteName: STEACODE_HOME_SEO.siteName,
  };
}
