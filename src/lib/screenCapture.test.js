import { describe, expect, test } from "bun:test";
import { captureFileName, captureImageUrl, captureScale, pageCuts, TOUCH_MAX_PIXELS } from "./screenCapture";

describe("captureScale", () => {
  test("ảnh chụp luôn nằm trong giới hạn điểm ảnh", () => {
    for (const [w, h] of [[320, 568], [390, 844], [844, 390], [1024, 1366]]) {
      const s = captureScale(w, h, TOUCH_MAX_PIXELS);
      expect(w * s * (h * s)).toBeLessThanOrEqual(TOUCH_MAX_PIXELS);
      expect(s).toBeGreaterThan(3);
    }
  });
  test("không bao giờ thu nhỏ", () => expect(captureScale(9000, 9000, TOUCH_MAX_PIXELS)).toBe(1));
});

describe("captureImageUrl", () => {
  test("ảnh Drive dùng lh3 vì link thumbnail bị chặn CORS", () => {
    expect(captureImageUrl("https://drive.google.com/thumbnail?id=AB_c-1&sz=w1600", 2000.2)).toBe(
      "https://lh3.googleusercontent.com/d/AB_c-1=w2001",
    );
    expect(captureImageUrl("https://lh3.googleusercontent.com/d/AB=w1600", 9000)).toBe(
      "https://lh3.googleusercontent.com/d/AB=w4000",
    );
    expect(captureImageUrl("https://drive.google.com/uc?export=view&id=XY", 100)).toBe(
      "https://lh3.googleusercontent.com/d/XY=w100",
    );
  });
  test("ảnh Supabase dùng bản gốc, nguồn khác giữ nguyên", () => {
    expect(captureImageUrl("https://a.supabase.co/storage/v1/render/image/public/b/c.webp?width=600", 1)).toBe(
      "https://a.supabase.co/storage/v1/object/public/b/c.webp",
    );
    expect(captureImageUrl("https://catalog.sklight.vn/assets/x.jpg", 1)).toBe("https://catalog.sklight.vn/assets/x.jpg");
  });
});

test("captureFileName", () => {
  const at = new Date(2026, 11, 24, 9, 5, 7);
  expect(captureFileName("/c/honda/civic-gen-11", at)).toBe("sk-light-civic-gen-11-20261224-090507.png");
  expect(captureFileName("/", at)).toBe("sk-light-trang-chu-20261224-090507.png");
});

describe("pageCuts", () => {
  const one = [{ top: 100, bottom: 700 }, { top: 720, bottom: 1300 }, { top: 1320, bottom: 1900 }];
  test("trang ngắn giữ một ảnh", () => expect(pageCuts(one, 0, 1900, 2000)).toEqual([{ top: 0, bottom: 1900 }]));
  test("cắt giữa hai sản phẩm", () =>
    expect(pageCuts(one, 0, 1900, 1400)).toEqual([{ top: 0, bottom: 1300 }, { top: 1300, bottom: 1900 }]));
  test("hai cột lệch chiều cao: không cắt xuyên thẻ bên cạnh", () => {
    const two = [{ top: 0, bottom: 500 }, { top: 0, bottom: 600 }, { top: 620, bottom: 1100 }, { top: 620, bottom: 1200 }];
    expect(pageCuts(two, 0, 1200, 700)).toEqual([{ top: 0, bottom: 600 }, { top: 600, bottom: 1200 }]);
  });
  test("thẻ quá cao vẫn dừng được và phủ hết trang", () => {
    const parts = pageCuts([{ top: 0, bottom: 1000 }], 0, 1000, 300);
    expect(parts.length).toBe(4);
    expect(parts.at(-1)).toEqual({ top: 900, bottom: 1000 });
  });
});
