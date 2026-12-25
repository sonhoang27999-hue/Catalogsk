import { describe, it, expect } from "vitest";
import { isPreviewHost } from "@/routes/demo.immersive";
describe("demo chỉ bật trên máy dev", () => {
  it("bật trên localhost", () => {
    for (const h of ["localhost", "127.0.0.1"]) expect(isPreviewHost(h)).toBe(true);
  });
  it("tắt trên production và host lạ", () => {
    for (const h of [
      "carcat-explorer.lovable.app",
      "preview--carcat-explorer.lovable.app",
      "catalog.sklight.vn",
      "sklight.vercel.app",
      "evil.com",
    ])
      expect(isPreviewHost(h)).toBe(false);
  });
});
