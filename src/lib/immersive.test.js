import { describe, expect, it } from "bun:test";
import {
  checkModelFile,
  checkPanorama,
  isEquirectangular,
  matchLedMaterials,
  sceneHasMedia,
  ledFrame,
  isTaggedLed,
  sanitizeLedPreset,
} from "./immersive";

describe("immersive rules", () => {
  it("accepts only 2:1 spherical panoramas", () => {
    expect(isEquirectangular(8192, 4096)).toBe(true);
    expect(isEquirectangular(12000, 3000)).toBe(false); // phone horizontal pano
  });
  it("rejects a horizontal iPhone panorama", () => {
    const r = checkPanorama({ type: "image/jpeg", size: 1e6 }, 16000, 3500);
    expect(r.ok).toBe(false);
  });
  it("rejects panoramas over 50MB and non jpeg/webp", () => {
    expect(checkPanorama({ type: "image/jpeg", size: 51 * 1024 * 1024 }, 8192, 4096).ok).toBe(
      false,
    );
    expect(checkPanorama({ type: "image/png", size: 1e6 }, 8192, 4096).ok).toBe(false);
  });
  it("warns but accepts small 2:1 panoramas from 2048px", () => {
    expect(checkPanorama({ type: "image/webp", size: 1e6 }, 2048, 1024).warning).toBeTruthy();
    expect(checkPanorama({ type: "image/webp", size: 1e6 }, 2000, 1000).ok).toBe(false);
  });
  it("requires .glb models", () => {
    expect(checkModelFile({ name: "car.gltf", size: 10 }).ok).toBe(false);
    expect(checkModelFile({ name: "car.glb", size: 10 }).ok).toBe(true);
  });
  it("hides scenes without media", () => {
    expect(sceneHasMedia("panorama", {}, null)).toBe(false);
    expect(sceneHasMedia("compare", { display: "a" }, null)).toBe(false);
    expect(sceneHasMedia("video", {}, "https://youtu.be/x")).toBe(true);
  });
  it("offers LED colours only for materials present in the model", () => {
    expect(matchLedMaterials(["LED_Strip"], ["Seat", "Dash"])).toEqual([]);
    expect(matchLedMaterials(["LED_Strip"], ["LED_Strip", "Dash"])).toEqual(["LED_Strip"]);
  });
  it("chase lights the head zone brightest and dims others", () => {
    expect(ledFrame("chase", 0, 0, 4).level).toBe(1);
    expect(ledFrame("chase", 0, 2, 4).level).toBeLessThan(0.5);
  });
  it("detects LED tags from glTF extras or LED_ names only", () => {
    expect(isTaggedLed("Seat", { sklightLed: true })).toBe(true);
    expect(isTaggedLed("LED_Door", undefined)).toBe(true);
    expect(isTaggedLed("Sled", undefined)).toBe(false);
  });
  it("drops preset zone colours for unconfigured materials", () => {
    const p = sanitizeLedPreset({
      materials: ["LED_A"],
      presets: [
        {
          name: "Tím",
          effect: "chase",
          color: "#bf5af2",
          zoneColors: { LED_A: "#ffffff", Seat: "#000000" },
        },
      ],
    });
    expect(p.presets[0].zoneColors).toEqual({ LED_A: "#ffffff" });
    expect(p.presets[0].effect).toBe("chase");
  });
});

import { sceneActions, pickSceneForTag, mapSceneForNavigation } from "./immersive";

describe("admin scene actions", () => {
  it("published + changed → hide and republish", () => {
    expect(sceneActions("published", true)).toEqual({
      unpublish: true,
      publish: false,
      republish: true,
    });
  });
  it("published unchanged → hide only", () => {
    expect(sceneActions("published", false)).toEqual({
      unpublish: true,
      publish: false,
      republish: false,
    });
  });
  it("draft → publish only", () => {
    expect(sceneActions("draft", false)).toEqual({
      unpublish: false,
      publish: true,
      republish: false,
    });
  });
});

const S = [
  { id: "dash", title: "Taplo", tag: "" },
  { id: "dashP", title: "Taplo", tag: "purple" },
  { id: "door", title: "Cửa", tag: "" },
  { id: "doorP", title: "Cửa", tag: "purple" },
  { id: "roofR", title: "Trần", tag: "red" },
  { id: "x", title: "", tag: "" },
];

describe("LED colour scene picking", () => {
  it("picks same viewpoint with the colour", () => {
    expect(pickSceneForTag(S, S[0], "purple")).toBe("dashP");
  });
  it("never jumps to another viewpoint", () => {
    expect(pickSceneForTag(S, S[0], "red")).toBe(null);
  });
  it("untitled current scene keeps old fallback", () => {
    expect(pickSceneForTag(S, S[5], "red")).toBe("roofR");
  });
  it("hotspot keeps colour when target viewpoint has it", () => {
    expect(mapSceneForNavigation(S, "dashP", "door")).toBe("doorP");
  });
  it("hotspot falls back to target when colour missing", () => {
    expect(mapSceneForNavigation(S, "dashP", "roofR")).toBe("roofR");
    expect(mapSceneForNavigation(S, "dash", "doorP")).toBe("doorP");
  });
});

import { planSceneRetention } from "./immersive";
describe("planSceneRetention", () => {
  it("keeps current + previous only", () => {
    expect(planSceneRetention(["b", "a"], "c")).toEqual({ keep: ["c", "b"], drop: ["a"] });
  });
  it("returning to previous scene keeps both, drops nothing", () => {
    expect(planSceneRetention(["c", "b"], "b")).toEqual({ keep: ["b", "c"], drop: [] });
  });
  it("first scene keeps itself", () => {
    expect(planSceneRetention([], "a")).toEqual({ keep: ["a"], drop: [] });
  });
  it("long navigation never keeps more than 2", () => {
    let recent = [];
    for (const id of ["a", "b", "c", "d", "e"]) recent = planSceneRetention(recent, id).keep;
    expect(recent).toEqual(["e", "d"]);
  });
});

describe("photoZoomWidth", () => {
  it("skips the zoom copy when the photo is not larger than the display copy", async () => {
    const { photoZoomWidth } = await import("./immersive");
    expect(photoZoomWidth(1600)).toBe(null);
    expect(photoZoomWidth(1200)).toBe(null);
  });
  it("keeps the source width up to 4096 and never upscales", async () => {
    const { photoZoomWidth } = await import("./immersive");
    expect(photoZoomWidth(3000)).toBe(3000);
    expect(photoZoomWidth(8064)).toBe(4096);
  });
});

describe("video 360°", () => {
  it("chỉ meta.video360 === true mới là video 360°", async () => {
    const { isVideo360 } = await import("./immersive");
    expect(isVideo360({ video360: true })).toBe(true);
    expect(isVideo360({ video360: "true" })).toBe(false);
    expect(isVideo360({})).toBe(false);
  });
  it("góc nhìn bị chặn trong 30–100 độ", async () => {
    const { clampVideoFov } = await import("./immersive");
    expect(clampVideoFov(10)).toBe(30);
    expect(clampVideoFov(75)).toBe(75);
    expect(clampVideoFov(500)).toBe(100);
    expect(clampVideoFov(NaN)).toBe(75);
  });
  it("kéo ngang quay vòng 0–360, kéo dọc bị chặn ±85", async () => {
    const { dragToLook } = await import("./immersive");
    expect(dragToLook({ lon: 0, lat: 0 }, 100, 0, 75, 750)).toEqual({ lon: 350, lat: 0 });
    expect(dragToLook({ lon: 350, lat: 0 }, -200, 0, 75, 750).lon).toBeCloseTo(10);
    expect(dragToLook({ lon: 0, lat: 80 }, 0, 500, 75, 750).lat).toBe(85);
  });
});

describe("directVideoUrl", () => {
  it("chỉ nhận link https trỏ thẳng tới file mp4", async () => {
    const { directVideoUrl } = await import("./video");
    expect(directVideoUrl("https://cdn.example.com/mg5/cabin.mp4?v=2")).toBe(
      "https://cdn.example.com/mg5/cabin.mp4?v=2",
    );
    expect(directVideoUrl("http://cdn.example.com/a.mp4")).toBe(null);
    expect(directVideoUrl("https://youtu.be/abc123")).toBe(null);
    expect(directVideoUrl('<iframe src="https://x.com/a.mp4"></iframe>')).toBe(null);
    expect(directVideoUrl("")).toBe(null);
  });
});

describe("link ngoài cho ảnh và mô hình", () => {
  it("kiểm tra https và đuôi tệp theo loại cảnh", async () => {
    const { checkMediaLink } = await import("./immersive");
    expect(checkMediaLink("panorama", " https://cdn.example.com/mg5/red.jpg ")).toEqual({
      ok: true,
      url: "https://cdn.example.com/mg5/red.jpg",
    });
    expect(checkMediaLink("panorama", "https://cdn.example.com/a.png").ok).toBe(false);
    expect(checkMediaLink("photo", "https://cdn.example.com/a.PNG").ok).toBe(true);
    expect(checkMediaLink("model", "https://cdn.example.com/a.glb?v=1").ok).toBe(true);
    expect(checkMediaLink("model", "http://cdn.example.com/a.glb").ok).toBe(false);
    expect(checkMediaLink("photo", "khong phai link").ok).toBe(false);
  });
  it("cảnh chỉ có link vẫn tính là có dữ liệu; video không dùng linkUrl", async () => {
    const { sceneHasMedia, sceneLink } = await import("./immersive");
    const meta = { linkUrl: "https://cdn.example.com/a.jpg" };
    expect(sceneHasMedia("panorama", {}, null, meta)).toBe(true);
    expect(sceneHasMedia("panorama", {}, null, {})).toBe(false);
    expect(sceneHasMedia("model", {}, null, meta)).toBe(false);
    expect(sceneLink("video", meta)).toBe(null);
  });
});

describe("link Google Drive", () => {
  const share =
    "https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345/view?usp=drive_link";
  it("lấy mã tệp từ các dạng link Drive", async () => {
    const { driveFileId } = await import("./immersive");
    expect(driveFileId(share)).toBe("1AbCdEfGhIjKlMnOpQrStUvWxYz012345");
    expect(driveFileId("https://drive.google.com/open?id=1AbCdEfGhIjKlMnOpQrStUvWxYz012345")).toBe(
      "1AbCdEfGhIjKlMnOpQrStUvWxYz012345",
    );
    expect(driveFileId("https://example.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345/view")).toBe(
      null,
    );
    expect(driveFileId("https://drive.google.com/drive/folders/")).toBe(null);
  });
  it("ảnh lấy bản thu nhỏ theo chiều ngang; mô hình không nhận link Drive", async () => {
    const { sceneLink, linkPanoWidth, checkMediaLink } = await import("./immersive");
    const meta = { linkUrl: share, linkWidth: 8192 };
    expect(checkMediaLink("panorama", share).ok).toBe(true);
    expect(sceneLink("panorama", meta)).toBe(
      "https://lh3.googleusercontent.com/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345=w4096",
    );
    expect(sceneLink("photo", meta)).toBe(
      "https://lh3.googleusercontent.com/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345=w1600",
    );
    expect(sceneLink("photo", meta, 4096)).toBe(
      "https://lh3.googleusercontent.com/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345=w4096",
    );
    expect(checkMediaLink("model", share).ok).toBe(false);
    expect(sceneLink("model", meta)).toBe(null);
    expect(linkPanoWidth(meta)).toBe(4096);
    expect(linkPanoWidth({ linkUrl: "https://cdn.example.com/a.jpg", linkWidth: 6000 })).toBe(6000);
  });
  it("video trên Drive không phát trực tiếp được nên vẫn nhúng trình phát Drive", async () => {
    const { directVideoUrl } = await import("./video");
    expect(directVideoUrl(share)).toBe(null);
  });
});

describe("panoFovLimits", () => {
  it("khung dọc dùng góc nhìn hẹp hơn khung ngang", async () => {
    const { panoFovLimits } = await import("./immersive");
    expect(panoFovLimits(390, 844)).toEqual({ initial: 70, max: 80, portrait: true });
    expect(panoFovLimits(844, 390)).toEqual({ initial: 95, max: 110, portrait: false });
    expect(panoFovLimits(400, 300).portrait).toBe(false);
    expect(panoFovLimits(400, 400).portrait).toBe(false);
  });
});

describe("lời giới thiệu cảnh 360°", () => {
  it("soạn nháp từ tên xe, sản phẩm và màu LED", async () => {
    const { draftNarration } = await import("./immersive");
    const text = draftNarration("MG5 2022-nay", ["LED taplo", "LED cửa", "LED taplo", " "], "red");
    expect(text).toContain("nội thất MG5 2022-nay");
    expect(text).toContain("Xe lắp 2 sản phẩm, gồm: LED taplo, LED cửa.");
    expect(text).toContain("màu đỏ");
    expect(draftNarration("MG5", ["Trần sao"], null)).toContain("Xe lắp sản phẩm Trần sao.");
    expect(draftNarration("MG5", [], "purple")).toContain("màu tím");
  });
  it("file giọng nói: MP3/M4A, tối đa 5MB", async () => {
    const { checkAudioFile } = await import("./immersive");
    expect(checkAudioFile({ name: "a.mp3", type: "audio/mpeg", size: 300_000 }).ok).toBe(true);
    expect(checkAudioFile({ name: "a.m4a", type: "", size: 300_000 }).ok).toBe(true);
    expect(checkAudioFile({ name: "a.wav", type: "audio/wav", size: 300_000 }).ok).toBe(false);
    expect(checkAudioFile({ name: "a.mp3", type: "audio/mpeg", size: 6 * 1024 * 1024 }).ok).toBe(
      false,
    );
  });
});

describe("mức ảnh 360° và link giọng nói", () => {
  const scene = {
    id: "s",
    title: "",
    url: "d",
    width: 4096,
    hotspots: [],
    previewUrl: "p",
    previewWidth: 640,
    hdUrl: "h",
    hdWidth: 8192,
    xhdUrl: "x",
    xhdWidth: 12000,
  };
  it("điện thoại nạp tới 8192px, máy tính nạp thêm bản 12000px", async () => {
    const { panoLevels } = await import("../components/immersive/PanoramaViewer");
    const widths = (o) => panoLevels(scene, o).map((l) => l.width);
    expect(widths({ maxTex: 16384, coarse: true, saveData: false })).toEqual([640, 4096, 8192]);
    expect(widths({ maxTex: 16384, coarse: false, saveData: false })).toEqual([
      640, 4096, 8192, 12000,
    ]);
    expect(widths({ maxTex: 4096, coarse: true, saveData: false })).toEqual([640, 4096]);
    expect(widths({ maxTex: 16384, coarse: false, saveData: true })).toEqual([640, 4096]);
  });
  it("link giọng nói: https .mp3/.m4a, không nhận Google Drive", async () => {
    const { checkAudioLink, sceneAudioLink } = await import("./immersive");
    expect(checkAudioLink("https://cdn.example.com/mg5.mp3").ok).toBe(true);
    expect(
      checkAudioLink("https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345/view").ok,
    ).toBe(false);
    expect(checkAudioLink("https://cdn.example.com/mg5.wav").ok).toBe(false);
    expect(sceneAudioLink({ audioUrl: "https://cdn.example.com/mg5.m4a" })).toBe(
      "https://cdn.example.com/mg5.m4a",
    );
    expect(sceneAudioLink({})).toBe(null);
  });
});

describe("video 360° trên YouTube", () => {
  it("lấy mã video và tạo link mở thẳng", async () => {
    const { youtubeId, youtubeWatchUrl } = await import("./video");
    for (const u of [
      "https://www.youtube.com/watch?v=NvrUcWdDYik&utm_source=chatgpt.com",
      "https://youtu.be/NvrUcWdDYik",
      "https://www.youtube.com/shorts/NvrUcWdDYik",
      '<iframe src="https://www.youtube.com/embed/NvrUcWdDYik"></iframe>',
    ])
      expect(youtubeId(u)).toBe("NvrUcWdDYik");
    expect(youtubeId("https://www.tiktok.com/@a/video/7405559094435794183")).toBe(null);
    expect(youtubeId("")).toBe(null);
    expect(youtubeWatchUrl("NvrUcWdDYik")).toBe("https://www.youtube.com/watch?v=NvrUcWdDYik");
  });
});
