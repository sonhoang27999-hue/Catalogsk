import { describe, expect, test } from "bun:test";
import { CONTACT_PRICE_LABEL, hasListedPrice } from "../data/catalog.repository";

describe("giá liên hệ", () => {
  test("giá 0 hoặc trống là chưa niêm yết", () => {
    expect(hasListedPrice(0)).toBe(false);
    expect(hasListedPrice(null)).toBe(false);
    expect(hasListedPrice(undefined)).toBe(false);
    expect(hasListedPrice(Number.NaN)).toBe(false);
  });
  test("giá dương là giá thật", () => {
    expect(hasListedPrice(1_500_000)).toBe(true);
  });
  test("nhãn hiển thị", () => {
    expect(CONTACT_PRICE_LABEL).toBe("Liên hệ");
  });
});
