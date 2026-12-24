/**
 * Chụp đúng phần nội dung đang hiện trên màn hình ở độ phân giải cao nhất máy chịu được.
 *
 * Trình duyệt điện thoại không cho web chụp màn hình thật, nên trang được vẽ lại vào canvas:
 * chữ và khung vẽ ở tỉ lệ cao, ảnh sản phẩm thay bằng bản lớn từ nguồn. Thư viện vẽ chỉ tải khi bấm chụp.
 */

/** Safari iOS không tạo được canvas lớn hơn 16.777.216 điểm ảnh; máy cảm ứng dùng chung mức này. */
export const TOUCH_MAX_PIXELS = 16_777_216;
export const DESKTOP_MAX_PIXELS = 33_177_600;
const MAX_IMAGE_WIDTH = 4000;

/** Tỉ lệ phóng lớn nhất mà ảnh chụp vẫn nằm trong giới hạn điểm ảnh. */
export const captureScale = (width: number, height: number, maxPixels: number): number =>
  Math.max(1, Math.floor(Math.sqrt(maxPixels / (width * height)) * 100) / 100);

/** Link ảnh nét nhất cho chiều rộng cần vẽ, từ nguồn cho phép trình duyệt đọc dữ liệu ảnh (CORS). */
export const captureImageUrl = (src: string, width: number): string => {
  const driveId =
    /drive\.google\.com\/(?:thumbnail|uc)\?(?:[^#]*&)?id=([^&#]+)/.exec(src)?.[1] ??
    /lh3\.googleusercontent\.com\/d\/([^=/?#]+)/.exec(src)?.[1];
  if (driveId) {
    const w = Math.min(MAX_IMAGE_WIDTH, Math.max(1, Math.ceil(width)));
    return `https://lh3.googleusercontent.com/d/${driveId}=w${w}`;
  }
  if (src.includes("/storage/v1/render/image/public/"))
    return src.replace("/storage/v1/render/image/public/", "/storage/v1/object/public/").replace(/\?.*$/, "");
  return src;
};

export const captureFileName = (pathname: string, now: Date): string => {
  const page = pathname.split("/").filter(Boolean).pop() ?? "trang-chu";
  const p = (n: number) => String(n).padStart(2, "0");
  return `sk-light-${page.replace(/[^\w-]+/g, "-")}-${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}${p(now.getSeconds())}.png`;
};

const toDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("Không đọc được tệp"));
    reader.readAsDataURL(blob);
  });

const fetchDataUrl = async (url: string): Promise<string> => {
  const res = await fetch(url, { referrerPolicy: "no-referrer", credentials: "omit" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const blob = await res.blob();
  if (!blob.type.startsWith("image/")) throw new Error("Không phải ảnh");
  return toDataUrl(blob);
};

/** Ảnh ở host không cho trình duyệt đọc dữ liệu (vd sklight.vn) đi qua proxy ảnh mà SmartImage cũng đang dùng. */
const captureCandidates = (url: string, width: number): Set<string> => {
  const list = [captureImageUrl(url, width), url];
  if (/^https:/.test(url)) list.push(`https://images.weserv.nl/?url=${encodeURIComponent(url)}`);
  return new Set(list);
};

let fontCss: Promise<string> | null = null;

/** Ảnh chụp không tự tải được phông ngoài: nhúng thẳng file phông Google vào CSS. Lỗi thì dùng phông hệ thống. */
const loadFontCss = (): Promise<string> => {
  fontCss ??= (async () => {
    const links = [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href*="fonts.googleapis.com"]')];
    const sheets = await Promise.all(links.map(async (link) => (await fetch(link.href)).text()));
    let css = sheets.join("\n");
    const files = new Set([...css.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1] ?? ""));
    await Promise.all(
      [...files].map(async (file) => {
        const data = await toDataUrl(await (await fetch(file)).blob());
        css = css.replaceAll(file, data);
      }),
    );
    return css;
  })().catch(() => {
    fontCss = null;
    return "";
  });
  return fontCss;
};

const SHIFT_ATTR = "data-shot-shift";

/** Bản sao không cuộn được nên phần tử sticky rơi về chỗ gốc: ghi lại khoảng lệch để đặt đúng chỗ đang thấy. */
const markSticky = (): HTMLElement[] => {
  const marked: HTMLElement[] = [];
  document.body.querySelectorAll<HTMLElement>("*").forEach((el) => {
    if (getComputedStyle(el).position !== "sticky") return;
    const seen = el.getBoundingClientRect().top;
    const inline = el.style.position;
    el.style.position = "static";
    const natural = el.getBoundingClientRect().top;
    el.style.position = inline;
    el.setAttribute(SHIFT_ATTR, String(seen - natural));
    marked.push(el);
  });
  return marked;
};

/** Thiếu bộ nhớ thì canvas trả về ảnh trong suốt chứ không báo lỗi. */
const isBlank = (canvas: HTMLCanvasElement): boolean => {
  const probe = document.createElement("canvas");
  probe.width = probe.height = 8;
  const ctx = probe.getContext("2d");
  if (!ctx) return false;
  ctx.drawImage(canvas, 0, 0, 8, 8);
  return ctx.getImageData(0, 0, 8, 8).data.every((value) => value === 0);
};

export type Capture = { blob: Blob; width: number; height: number };

export async function captureScreen(): Promise<Capture> {
  const [{ createContext, destroyContext, domToCanvas }, cssText] = await Promise.all([
    import("modern-screenshot"),
    loadFontCss(),
  ]);

  const width = document.documentElement.clientWidth;
  const height = window.innerHeight;
  const touch = window.matchMedia("(pointer: coarse)").matches;
  const scale = captureScale(width, height, touch ? TOUCH_MAX_PIXELS : DESKTOP_MAX_PIXELS);

  const onScreen = (r: DOMRect) => r.bottom > 0 && r.top < height && r.right > 0 && r.left < width;
  const imageWidths = new Map<string, number>();
  document.querySelectorAll("img").forEach((img) => {
    const r = img.getBoundingClientRect();
    const src = img.currentSrc || img.src;
    if (!src || !onScreen(r)) return;
    // object-cover: ảnh có thể rộng hơn khung chứa nó.
    const ratio = img.naturalHeight ? img.naturalWidth / img.naturalHeight : 0;
    imageWidths.set(src, Math.max(imageWidths.get(src) ?? 0, r.width, r.height * ratio));
  });

  const input = document.querySelector("input");
  const placeholderColor = input ? getComputedStyle(input, "::placeholder").color : "";
  // Safari vẽ sai chỗ bóng đổ trong ảnh phóng lớn (thành vệt màu cạnh khung).
  const isSafari = /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent) || /iP(hone|ad|od)/.test(navigator.userAgent);

  const render = async (s: number) => {
    const origin = document.body.getBoundingClientRect();
    const marked = markSticky();
    // createContext chờ MỌI ảnh trong trang, kể cả ảnh lazy ngoài màn hình không bao giờ tải:
    // không chờ ở bước này, sau đó mới trả thời gian chờ bình thường cho các bước tải/vẽ.
    const context = await createContext(document.body, {
      width,
      height,
      scale: s,
      timeout: 1,
      font: cssText ? { cssText } : {},
      backgroundColor: getComputedStyle(document.body).backgroundColor,
      style: { position: "static", margin: `${origin.top}px 0 0 ${origin.left}px` },
      features: { restoreScrollPosition: true },
      // Phần tử ngoài màn hình chỉ giữ khung rỗng (đúng kích thước) để bố cục không xê dịch.
      filter: (node) => {
        if (node instanceof Element && node.matches("[data-sonner-toaster], iframe")) return false;
        const parent = node.parentElement;
        if (!parent) return true;
        const r = parent.getBoundingClientRect();
        return !r.width || !r.height || onScreen(r);
      },
      onCloneEachNode: (node) => {
        if (!(node instanceof HTMLElement)) return;
        if (isSafari) node.style.setProperty("box-shadow", "none", "important");
        if (node instanceof HTMLInputElement && !node.value && placeholderColor)
          node.style.setProperty("-webkit-text-fill-color", placeholderColor, "important");
        const shift = node.getAttribute(SHIFT_ATTR);
        if (shift === null) return;
        node.style.setProperty("position", "relative", "important");
        node.style.setProperty("inset", `${shift}px auto auto auto`, "important");
      },
      fetchFn: async (url) => {
        for (const candidate of captureCandidates(url, (imageWidths.get(url) ?? 0) * s || MAX_IMAGE_WIDTH)) {
          try {
            return await fetchDataUrl(candidate);
          } catch {
            // thử link kế tiếp
          }
        }
        return false;
      },
    });
    context.timeout = 30_000;
    // Safari phải vẽ lại vài lần thì ảnh nhúng mới hiện; mặc định mỗi ảnh một lần, quá nặng ở khổ lớn.
    context.onCreateForeignObjectSvg = () => {
      context.drawImageCount = Math.min(context.drawImageCount, 3);
    };
    // Tắt vệt sáng chạy qua tiêu đề/giá để chữ trong ảnh không bị mờ một đoạn.
    document.documentElement.dataset["shot"] = "";
    try {
      return await domToCanvas(context);
    } finally {
      delete document.documentElement.dataset["shot"];
      marked.forEach((el) => el.removeAttribute(SHIFT_ATTR));
      destroyContext(context);
    }
  };

  // Máy yếu có thể không đủ bộ nhớ cho mức cao nhất: lùi dần thay vì báo lỗi ngay.
  for (const s of new Set([scale, Math.max(1, scale / 2), Math.max(1, scale / 4)])) {
    try {
      const canvas = await render(s);
      if (isBlank(canvas)) throw new Error("Ảnh trống");
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
      const size = { width: canvas.width, height: canvas.height };
      canvas.width = canvas.height = 0;
      if (blob) return { blob, ...size };
    } catch (error) {
      console.warn("Chụp màn hình lỗi ở tỉ lệ", s, error);
    }
  }
  throw new Error("Không chụp được màn hình trên máy này.");
}
