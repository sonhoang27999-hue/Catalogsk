import { describe, expect, test } from "bun:test";
import { productDetailUrl } from "./carPage";

describe("productDetailUrl", () => {
  test("ô link trống thì lấy trang xe trên sklight.vn theo đúng dòng xe", () => {
    expect(productDetailUrl(null, "vinfast", "vf7")).toBe(
      "https://sklight.vn/mau-xe/led-noi-that-vinfast-vf7/",
    );
    expect(productDetailUrl("  ", "toyota", "camry-19-24")).toBe(
      "https://sklight.vn/mau-xe/toyota-camry-2018-2024/",
    );
  });
  test("xe có món riêng trên catalog dẫn về đúng bài của xe đó", () => {
    const pages = {
      "ford/territory-2022-2026": "led-vien-noi-that-ford",
      "hyundai/creta-2020-2026": "led-vien-noi-that-dang-cap-cho-hyundai-creta-2021-2025",
      "hyundai/santa-fe-2024-2026": "led-vien-noi-that-hyundai-santafe-2024-2026",
      "hyundai/tucson-l-2021-2024": "led-noi-that-hyundai-tucson-2020-2024",
      "isuzu/d-max-2014-2018": "led-vien-noi-that-isuzu-d-max",
      "isuzu/d-max-2020-2024": "led-vien-noi-that-isuzu-d-max",
      "kia/k3-2019-2024": "kia-k3-cerato-2019-2024",
      "mitsubishi/pajero-sport-2016-2020": "led-vien-noi-that-mitsubishi-pajero-sport",
      "toyota/vios-yaris-2014-2022": "toyota-vios-2018-2024",
    };
    for (const [key, page] of Object.entries(pages)) {
      const [category, series] = key.split("/");
      expect(productDetailUrl(null, category, series)).toBe(`https://sklight.vn/mau-xe/${page}/`);
    }
  });
  test("link admin đã nhập luôn được giữ nguyên", () => {
    expect(productDetailUrl("https://example.com/x", "vinfast", "vf7")).toBe(
      "https://example.com/x",
    );
  });
  test("dòng xe chưa có trang riêng thì không có link", () => {
    expect(productDetailUrl(null, "audi", "q3-2019-2024")).toBeNull();
    expect(productDetailUrl(undefined, "dung-chung-moi-xe", "s2pro")).toBeNull();
    expect(productDetailUrl(null, "constructor", "name")).toBeNull();
  });
});
