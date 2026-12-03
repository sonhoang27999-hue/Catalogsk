import { describe, expect, test } from "bun:test";
import { ogImageMeta } from "./ogImage";
describe("share preview image", () => {
  test("empty or relative images produce no tags", () => {
    expect(ogImageMeta("")).toEqual([]);
    expect(ogImageMeta(null)).toEqual([]);
    expect(ogImageMeta("/assets/car.jpg")).toEqual([]);
  });
  test("https images produce og and twitter tags", () => {
    const tags = ogImageMeta("https://example.com/a.jpg");
    expect(tags.map(t => t.content.startsWith("https://"))).toEqual([true, true]);
    expect(tags[0].property).toBe("og:image");
  });
});
