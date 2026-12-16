import test from "node:test";
import assert from "node:assert/strict";
import { visibleBlogDate } from "../src/services/blogApi.js";

const now = new Date("2026-12-16T02:00:00Z");

test("includes valid date-only and timestamp forms without changing the stored day", () => {
  assert.equal(visibleBlogDate("2026-11-10", now), "2026-11-10");
  assert.equal(visibleBlogDate("2026-12-16 23:59:59", now), "2026-12-16");
  assert.equal(visibleBlogDate("2026-12-16T23:59:59.123Z", now), "2026-12-16");
  assert.equal(visibleBlogDate("2024-02-29", now), "2024-02-29");
});

test("omits dates beyond the current UTC calendar day", () => {
  assert.equal(visibleBlogDate("2026-12-17", now), "");
  assert.equal(visibleBlogDate("2027-01-30", now), "");
});

test("does not invent dates for missing, invalid, or noncanonical values", () => {
  for (const invalid of [undefined, null, "", "tomorrow", 123, "2026-02-29", "2026-13-01", "2026-12-16garbage"]) {
    assert.equal(visibleBlogDate(invalid, now), "");
  }
});
