import test from "node:test";
import assert from "node:assert/strict";
import { resolveCatalogFilters, SUBCATEGORIES } from "../src/data/stea-code/tabs.js";

test("every nested Kits filter resolves from a pasteable URL", () => {
  for (const [cat, children] of Object.entries(SUBCATEGORIES)) {
    for (const sub of children) {
      assert.deepEqual(resolveCatalogFilters("/kits", new URLSearchParams({ category: cat, sub })), { tab: "kits", cat, sub });
    }
  }
});
test("malformed tabs and mismatched children fail back to the correct default", () => {
  for (const tab of ["constructor", "__proto__", "toString", "unknown"]) {
    assert.deepEqual(resolveCatalogFilters("/kits", "?tab=" + tab + "&category=Apps&sub=Portfolios"), { tab: "kits", cat: "Apps", sub: "All" });
  }
  assert.deepEqual(resolveCatalogFilters("/templates", "?category=Hero+Sections&sub=Mobile"), { tab: "layouts", cat: "Hero Sections", sub: "All" });
});
test("exact Icons remains isolated from catalog filters; public Library uses its query tab", () => {
  assert.deepEqual(resolveCatalogFilters("/icons", "?tab=kits&category=Apps&sub=Mobile"), { tab: "icons", cat: "All", sub: "All" });
  assert.deepEqual(resolveCatalogFilters("/", "?tab=library&category=Ebooks"), { tab: "library", cat: "Ebooks", sub: "All" });
});
