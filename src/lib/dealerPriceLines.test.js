import { describe, expect, test } from "bun:test";
import { dealerPriceLines } from "./dealerPriceLines";

const EX = "Giá nhập chưa gồm VAT";
const VAT = "Giá nhập đã gồm VAT 10%";

describe("dealerPriceLines", () => {
  test("không có quyền thì không bao giờ có giá nhập", () => {
    for (const mode of ["excl", "incl", "both"]) {
      expect(dealerPriceLines(false, mode, 1, 2)).toEqual([]);
      expect(dealerPriceLines(undefined, mode, 1, 2)).toEqual([]);
    }
  });
  test("đại lý chỉ thấy loại giá được cấp", () => {
    expect(dealerPriceLines(true, "excl", 1, 2)).toEqual([{ label: EX, price: 1 }]);
    expect(dealerPriceLines(true, "incl", 100, 108)).toEqual([{ label: VAT, price: 110 }]);
    expect(dealerPriceLines(true, "both", 100, 108)).toEqual([
      { label: EX, price: 100 },
      { label: VAT, price: 110 },
    ]);
  });
  test("thiếu một loại giá thì báo chưa có, không lộ loại kia", () => {
    expect(dealerPriceLines(true, "excl", null, 2)).toEqual([{ label: EX, price: null }]);
    expect(dealerPriceLines(true, "incl", null, 2)).toEqual([
      { label: "Giá nhập đã gồm VAT", price: 2 },
    ]);
    expect(dealerPriceLines(true, "both", null, null)).toEqual([]);
  });
});
