import { describe, expect, test } from "bun:test";
import {
  MAX_SIDE,
  sheetFileName,
  sheetImageUrls,
  sheetLayout,
  splitCommonName,
} from "./productSheet";

describe("sheetLayout", () => {
  test("mọi số lượng sản phẩm đều nằm trong giới hạn canvas của iPhone", () => {
    for (let n = 1; n <= 80; n++) {
      const l = sheetLayout(Array(n).fill(1.44));
      expect(l.width).toBeLessThanOrEqual(MAX_SIDE);
      expect(l.height).toBeLessThanOrEqual(MAX_SIDE);
      expect(l.imageHeights.length).toBe(Math.ceil(n / l.cols));
    }
  });
  test("trang 21 sản phẩm: ảnh gần vuông, thẻ đủ to", () => {
    const l = sheetLayout(Array(21).fill(1.44));
    expect(l.card).toBeGreaterThan(500);
    expect(Math.max(l.width / l.height, l.height / l.width)).toBeLessThan(1.6);
  });
  test("thêm 2 dòng giá nhập vẫn nằm trong giới hạn", () => {
    for (let n = 1; n <= 80; n++) {
      const l = sheetLayout(Array(n).fill(1.44), 2);
      expect(Math.max(l.width, l.height)).toBeLessThanOrEqual(MAX_SIDE);
    }
  });
  test("không có sản phẩm thì báo lỗi", () => expect(() => sheetLayout([])).toThrow());
});

describe("splitCommonName", () => {
  test("đưa tên xe lặp lại lên tiêu đề, giữ tên món phụ", () => {
    expect(
      splitCommonName(
        ["Honda Civic - 20 chi tiết - Sao", "Honda Civic - Cốc nước", "Giọng nói AI"],
        "Civic",
      ),
    ).toEqual({
      title: "Honda Civic",
      names: ["20 chi tiết - Sao", "Cốc nước", "Giọng nói AI"],
    });
  });
  test("không có tên chung thì giữ nguyên", () => {
    const names = ["A - 1", "B - 2", "C"];
    expect(splitCommonName(names, "Phụ kiện")).toEqual({ title: "Phụ kiện", names });
    expect(splitCommonName(["A - 1"], "A")).toEqual({ title: "A", names: ["A - 1"] });
  });
});

describe("sheetImageUrls", () => {
  test("ảnh Drive dùng lh3 vì drive.google.com chặn đọc dữ liệu", () => {
    const urls = sheetImageUrls("https://drive.google.com/file/d/AB_c-1/view", 700.2);
    expect(urls[0]).toBe("https://lh3.googleusercontent.com/d/AB_c-1=w701");
    expect(urls.some((u) => u.startsWith("https://drive.google.com"))).toBe(false);
  });
  test("host khác có link dự phòng qua proxy", () => {
    const urls = sheetImageUrls("https://sklight.vn/a.jpg", 700);
    expect(urls[0]).toBe("https://sklight.vn/a.jpg");
    expect(urls.some((u) => u.includes("images.weserv.nl"))).toBe(true);
  });
});

test("sheetFileName", () => {
  const at = new Date(2026, 11, 24, 9, 5, 7);
  const stamp = "20261224-090507";
  expect(sheetFileName("/c/honda/civic-gen-11", at)).toBe(`sk-light-civic-gen-11-${stamp}.jpg`);
  expect(sheetFileName("/", at)).toBe(`sk-light-trang-chu-${stamp}.jpg`);
});
