export const TABS = {
  components: {
    id: "components",
    label: "Components",
    description: "Copy-paste pieces",
    categories: [
      { id: "All", label: "All", tooltip: null },
      { id: "Buttons", label: "Buttons", tooltip: null },
      { id: "Inputs", label: "Inputs", tooltip: null },
      { id: "Forms", label: "Forms", tooltip: "Login, sign-up, subscribe forms" },
      { id: "Toggle Switches", label: "Toggle Switches", tooltip: null },
      { id: "Feedback", label: "Feedback", tooltip: "Loaders, spinners, toasts" },
      { id: "Text", label: "Text", tooltip: "Animated text, gradients" },
      { id: "Cards", label: "Cards", tooltip: "Hover cards, profile cards, product cards" },
      { id: "Navigation", label: "Navigation", tooltip: "Navbars, tabs, breadcrumbs" },
      // NOTE: stable id stays "Overlays" — it is the value stored on every
      // existing product (products.category = "Overlays"). Only the
      // human-facing label was renamed to "Animations" (same pattern as the
      // layouts → "Templates" rename). Do NOT rename the id, or every stored
      // product disappears from its category until a DB migration runs.
      { id: "Overlays", label: "Animations", tooltip: "Animation effects — keyframe, hover, entrance" },
      { id: "Backgrounds", label: "Backgrounds", tooltip: "Animated gradients, particles, waves" },
    ],
  },
  layouts: {
    // NOTE: the stable id stays "layouts" — it is the value stored on every
    // existing product (D1 `products.tab`) and used by the server-side catalog
    // filter (`&tab=layouts`). Only the human-facing label was renamed to
    // "Templates". Do NOT rename the id, or every stored product disappears
    // from the grid until a DB migration runs.
    id: "layouts",
    label: "Templates",
    description: "Full-page sections",
    categories: [
      { id: "All", label: "All", tooltip: null },
      { id: "Pricing Tables", label: "Pricing Tables", tooltip: null },
      { id: "Hero Sections", label: "Hero Sections", tooltip: null },
      { id: "Feature Grids", label: "Feature Grids", tooltip: null },
      { id: "Testimonials", label: "Testimonials", tooltip: null },
      { id: "FAQ Blocks", label: "FAQ Blocks", tooltip: null },
      { id: "Footers", label: "Footers", tooltip: null },
      { id: "Dashboards", label: "Dashboards", tooltip: null },
      { id: "Landing Pages", label: "Landing Pages", tooltip: null },
      { id: "E-commerce", label: "E-commerce", tooltip: null },
      { id: "Portfolios", label: "Portfolios", tooltip: null },
      { id: "Onboarding", label: "Onboarding", tooltip: null },
      { id: "Illustrations", label: "Illustrations", tooltip: null },
      { id: "Animations", label: "Animations", tooltip: null },
      { id: "Mobile Apps", label: "Mobile Apps", tooltip: null },
    ],
  },
  kits: {
    id: "kits",
    label: "Kits",
    description: "Full working products",
    categories: [
      { id: "All", label: "All", tooltip: null },
      { id: "Apps", label: "Apps", tooltip: null },
      { id: "Websites", label: "Websites", tooltip: null },
      { id: "Games", label: "Games", tooltip: null },
    ],
  },
  library: {
    id: "library",
    label: "Library",
    description: "eBooks & learning",
    categories: [
      { id: "All", label: "All", tooltip: null },
      { id: "Ebooks", label: "Ebooks", tooltip: "Free eBooks & masterclasses" },
      { id: "Courses", label: "Courses", tooltip: "Guided learning tracks" },
      { id: "Cheat Sheets", label: "Cheat Sheets & Notes", tooltip: "Quick references" },
    ],
  },
  // Icons is a local static gallery (src/data/iconsData.js), not a catalog
  // tab — its category pills are rendered by <IconGallery /> itself, so the
  // shared pill row stays empty here.
  icons: {
    id: "icons",
    label: "Icons",
    description: "Free SVG icons",
    categories: [],
  },
  // Blog is also a self-contained panel (<BlogGallery />) — it fetches the
  // public /api/blog feed, so it has no catalog categories of its own.
  blog: {
    id: "blog",
    label: "Blog",
    description: "Guides & articles",
    categories: [],
  },
};

export const SUBCATEGORIES = {
  // Kits only
  Apps: ["Mobile", "Desktop"],
  Websites: ["Dashboards", "Landing Pages", "Portfolios", "E-commerce", "Auth Flows"],
  Games: ["Arcade", "Puzzle", "Interactive"],
};

export const DEFAULT_TAB = "components";
export const DEFAULT_CATEGORY = "All";

const PATH_TABS = {
  "/components": "components",
  "/templates": "layouts",
  "/layouts": "layouts",
  "/kits": "kits",
  "/icons": "icons",
};

export function resolveCatalogFilters(pathname, search = "") {
  const path = pathname.replace(/\/+$/, "") || "/";
  const pathTab = Object.hasOwn(PATH_TABS, path) ? PATH_TABS[path] : undefined;
  const params = new URLSearchParams(search);
  const requestedTab = params.get("tab");
  const tab = pathTab === "icons"
    ? "icons"
    : Object.hasOwn(TABS, requestedTab) ? requestedTab : pathTab || DEFAULT_TAB;
  const requestedCat = params.get("category");
  const cat = TABS[tab].categories.some(({ id }) => id === requestedCat) ? requestedCat : DEFAULT_CATEGORY;
  const requestedSub = params.get("sub");
  const sub = tab === "kits" && Object.hasOwn(SUBCATEGORIES, cat) && SUBCATEGORIES[cat].includes(requestedSub)
    ? requestedSub : DEFAULT_CATEGORY;
  return { tab, cat, sub };
}
