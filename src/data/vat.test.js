import { describe, expect, test } from "bun:test";
import { priceWithVat, salePriceWithVat, VAT_LABEL } from "./catalog.repository";
import { dealerPriceLines } from "@/lib/dealerPriceLines";

describe("VAT 10% từ 01/01/2027", () => {
  test("giá khuyến mãi gồm VAT = giá chưa VAT × 1,10, đúng từng đồng", () => {
    expect(salePriceWithVat(4400000)).toBe(4840000);
    expect(salePriceWithVat(7500000)).toBe(8250000);
    expect(salePriceWithVat(2200000)).toBe(2420000);
    expect(salePriceWithVat(1234567)).toBe(1358024);
  });
  test("giá nhập gồm VAT tính từ giá nhập chưa VAT, bỏ qua số cũ 8% còn lưu", () => {
    const [, vat] = dealerPriceLines(true, "both", 1000000, 1080000);
    expect(vat).toEqual({ label: `Giá nhập đã gồm ${VAT_LABEL}`, price: priceWithVat(1000000) });
    expect(vat.price).toBe(1100000);
  });
  test("nhãn ghi rõ mức thuế", () => expect(VAT_LABEL).toBe("VAT 10%"));
});
