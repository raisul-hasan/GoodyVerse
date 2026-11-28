import { describe, expect, it } from "vitest";
import {
  contentBlocksSchema,
  createContentBlocksSchema,
} from "../../src/lib/content-blocks";
import { formatDhakaDate, formatDhakaDateTime } from "../../src/lib/dates";
import { isSafeLink } from "../../src/lib/links";

describe("CMS navigation boundaries", () => {
  it.each([
    "/shop",
    "/search?q=poetry&page=2",
    "#main-content",
    "/about#story",
  ])("accepts safe internal links: %s", (href) =>
    expect(isSafeLink(href)).toBe(true),
  );

  it.each([
    "",
    "javascript:alert(1)",
    "data:text/html,hello",
    "http://example.com/",
    "https://example.com/",
    "//example.com/",
    "/\\example.com/",
    "/%5cexample.com/",
    "/%255cexample.com/",
    "/%2fexample.com/",
    "/%0d%0aLocation:evil",
    "/path\n",
    " /shop",
    "#",
    "/bad%encoding",
    "../admin",
  ])("rejects unapproved or ambiguous destinations", (href) => {
    expect(isSafeLink(href)).toBe(false);
  });

  it("requires an exact HTTPS host allowlist without credentials or custom ports", () => {
    const allowed = ["example.com"];
    expect(isSafeLink("https://example.com/books", allowed)).toBe(true);
    expect(isSafeLink("https://sub.example.com/books", allowed)).toBe(false);
    expect(isSafeLink("https://example.com.evil.test/", allowed)).toBe(false);
    expect(isSafeLink("https://name:pass@example.com/", allowed)).toBe(false);
    expect(isSafeLink("https://example.com:8443/", allowed)).toBe(false);
  });
});

describe("structured editorial content", () => {
  it("accepts text, lists and identified media without raw HTML", () => {
    const result = contentBlocksSchema.parse([
      { type: "heading", level: 2, text: "About the shop" },
      { type: "paragraph", text: "A short description." },
      { type: "list", items: ["Books", "Stationery"] },
      { type: "link", label: "Browse", href: "/shop" },
      {
        type: "image",
        mediaAssetId: "d87ff786-9b43-42ed-ae23-dc17834c8805",
      },
    ]);
    expect(result).toHaveLength(5);
    expect(result[2]).toEqual({
      type: "list",
      ordered: false,
      items: ["Books", "Stationery"],
    });
  });

  it.each([
    [{ type: "html", html: "<script>alert(1)</script>" }],
    [{ type: "paragraph", text: "text", html: "<b>injected</b>" }],
    [{ type: "heading", level: 1, text: "second page heading" }],
    [{ type: "image", mediaAssetId: "https://unapproved.test/image.jpg" }],
    [{ type: "link", label: "Unsafe", href: "javascript:alert(1)" }],
    [{ type: "paragraph", text: " " }],
  ])("rejects unsafe structure or data", (blocks) => {
    expect(contentBlocksSchema.safeParse(blocks).success).toBe(false);
  });

  it("only permits explicitly approved external links", () => {
    const blocks = [
      { type: "link", label: "External", href: "https://example.com/" },
    ];
    expect(contentBlocksSchema.safeParse(blocks).success).toBe(false);
    expect(
      createContentBlocksSchema(["example.com"]).safeParse(blocks).success,
    ).toBe(true);
  });

  it("bounds long content and list counts", () => {
    expect(
      contentBlocksSchema.safeParse([
        { type: "paragraph", text: "x".repeat(4_001) },
      ]).success,
    ).toBe(false);
    expect(
      contentBlocksSchema.safeParse([
        { type: "list", items: Array(51).fill("item") },
      ]).success,
    ).toBe(false);
  });
});

describe("Bangladesh display time", () => {
  it("changes the calendar day at the Dhaka midnight boundary", () => {
    expect(formatDhakaDate(new Date("2026-11-27T18:00:00Z"))).toBe(
      "28 Nov 2026",
    );
    expect(formatDhakaDate(new Date("2026-11-27T17:59:59Z"))).toBe(
      "27 Nov 2026",
    );
    expect(formatDhakaDateTime(new Date("2026-11-27T20:30:00Z"))).toContain(
      "02:30 am",
    );
  });

  it("does not display invalid dates", () => {
    expect(() => formatDhakaDate(new Date(NaN))).toThrow(RangeError);
  });
});
