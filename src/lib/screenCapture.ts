/**
 * Chụp đúng phần nội dung đang hiện trên màn hình ở độ phân giải cao nhất máy chịu được.
 *
 * Trình duyệt điện thoại không cho web chụp màn hình thật, nên trang được vẽ lại vào canvas:
 * chữ và khung vẽ ở tỉ lệ cao, ảnh sản phẩm thay bằng bản lớn từ nguồn. Thư viện vẽ chỉ tải khi bấm chụp.
 */

/** Safari iOS không tạo được canvas lớn hơn 16.777.216 điểm ảnh; máy cảm ứng dùng chung mức này. */
export const TOUCH_MAX_PIXELS = 16_777_216;
export const DESKTOP_MAX_PIXELS = 33_177_600;
/** Cả trang trên máy tính: đủ bộ nhớ để gom vào một ảnh dài. Cạnh ảnh không vượt mức Firefox/Chrome vẽ được. */
const DESKTOP_PAGE_PIXELS = 64_000_000;
const MAX_SIDE = 32_000;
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

export type Box = { top: number; bottom: number };

/**
 * Chia trang dài thành các đoạn cao tối đa `maxHeight`, chỉ cắt ở chỗ không xuyên qua thẻ sản phẩm nào.
 * Thẻ cao hơn cả một đoạn thì đành cắt ngang.
 */
export const pageCuts = (boxes: Box[], top: number, bottom: number, maxHeight: number): Box[] => {
  const safe = boxes
    .map((b) => b.bottom)
    .filter((y) => !boxes.some((b) => b.top < y - 1 && b.bottom > y + 1))
    .sort((a, b) => a - b);
  const parts: Box[] = [];
  let start = top;
  while (bottom - start > maxHeight) {
    const cut = safe.filter((y) => y > start + 1 && y <= start + maxHeight).pop() ?? start + maxHeight;
    parts.push({ top: start, bottom: cut });
    start = cut;
  }
  parts.push({ top: start, bottom });
  return parts;
};

export const captureFileName = (pathname: string, now: Date, part?: number): string => {
  const page = pathname.split("/").filter(Boolean).pop() ?? "trang-chu";
  const p = (n: number) => String(n).padStart(2, "0");
  return `sk-light-${page.replace(/[^\w-]+/g, "-")}-${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}${p(now.getSeconds())}${part ? `-${part}` : ""}.png`;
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

/** Vùng cần chụp theo toạ độ trang (đã cộng phần cuộn). */
type Area = { left: number; top: number; width: number; height: number };

async function captureArea(area: Area, scale: number, wholePage: boolean): Promise<Capture> {
  const [{ createContext, destroyContext, domToCanvas }, cssText] = await Promise.all([
    import("modern-screenshot"),
    loadFontCss(),
  ]);

  const { width, height } = area;
  // Tính lại mỗi lần gọi: người dùng có thể cuộn trong lúc đang vẽ.
  const onScreen = (r: DOMRect) => {
    const top = r.top + window.scrollY - area.top;
    const left = r.left + window.scrollX - area.left;
    return top < height && top + r.height > 0 && left < width && left + r.width > 0;
  };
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
    const shiftTop = origin.top + window.scrollY - area.top;
    const shiftLeft = origin.left + window.scrollX - area.left;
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
      style: { position: "static", margin: `${shiftTop}px 0 0 ${shiftLeft}px` },
      features: { restoreScrollPosition: true },
      // Phần tử ngoài màn hình chỉ giữ khung rỗng (đúng kích thước) để bố cục không xê dịch.
      filter: (node) => {
        if (node instanceof Element && node.matches("[data-sonner-toaster], [data-radix-popper-content-wrapper], iframe")) return false;
        // Cả trang: thanh đáy, nút về đầu trang... đi theo màn hình nên không thuộc về trang.
        if (wholePage && node instanceof Element && getComputedStyle(node).position === "fixed") return false;
        const parent = node.parentElement;
        if (!parent) return true;
        const r = parent.getBoundingClientRect();
        return !r.width || !r.height || onScreen(r);
      },
      onCloneEachNode: (node) => {
        if (!(node instanceof HTMLElement)) return;
        if (isSafari) node.style.setProperty("box-shadow", "none", "important");
        // Nút vừa bấm còn viền focus: không đưa vào ảnh.
        if (node instanceof HTMLButtonElement) node.style.setProperty("outline", "none", "important");
        if (node instanceof HTMLInputElement && !node.value && placeholderColor)
          node.style.setProperty("-webkit-text-fill-color", placeholderColor, "important");
        const shift = node.getAttribute(SHIFT_ATTR);
        if (shift === null) return;
        node.style.setProperty("position", "relative", "important");
        node.style.setProperty("inset", `${wholePage ? 0 : shift}px auto auto auto`, "important");
        if (wholePage) node.style.setProperty("transform", "none", "important");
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
    document.documentElement.dataset["shot"] = wholePage ? "page" : "screen";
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

const isTouch = () => window.matchMedia("(pointer: coarse)").matches;

/** Chụp đúng phần đang hiện trên màn hình. */
export async function captureScreen(): Promise<Capture> {
  const width = document.documentElement.clientWidth;
  const height = window.innerHeight;
  const scale = captureScale(width, height, isTouch() ? TOUCH_MAX_PIXELS : DESKTOP_MAX_PIXELS);
  return captureArea({ left: window.scrollX, top: window.scrollY, width, height }, scale, false);
}

/** Ảnh ngoài màn hình chưa tải thì chưa có chiều cao: tải hết trước khi đo và cắt trang. */
const loadImages = async (root: Element, onProgress: (text: string) => void): Promise<void> => {
  const images = [...root.querySelectorAll("img")];
  images.forEach((img) => { img.loading = "eager"; });
  const deadline = Date.now() + 60_000;
  for (;;) {
    const waiting = [...root.querySelectorAll("img")].filter((img) => !img.complete || img.dataset["loaded"] === "false").length;
    if (!waiting || Date.now() > deadline) return;
    onProgress(`Đang tải ảnh sản phẩm ${Math.max(0, images.length - waiting)}/${images.length}…`);
    await new Promise((done) => setTimeout(done, 250));
  }
};

/**
 * Chụp cả trang, từ tiêu đề tới hết danh sách sản phẩm (không lấy phần video bên dưới vì trình duyệt không đọc được).
 * Trang vượt giới hạn điểm ảnh của máy thì tách thành nhiều ảnh nét thay vì một ảnh mờ.
 */
export async function capturePage(onProgress: (text: string) => void): Promise<Capture[]> {
  const page = document.querySelector<HTMLElement>(".sk-page-enter") ?? document.body;
  const lists = page.querySelectorAll(".sk-product-list:has(.sk-product-card)");
  const list = lists[lists.length - 1];
  await loadImages(list ?? page, onProgress);

  const pageRect = page.getBoundingClientRect();
  const top = pageRect.top + window.scrollY;
  const bottom = Math.ceil((list ?? page).getBoundingClientRect().bottom + window.scrollY);
  const left = pageRect.left + window.scrollX;
  const width = Math.round(pageRect.width);
  const boxes = [...page.querySelectorAll(".sk-reveal")].map((el) => {
    const r = el.getBoundingClientRect();
    return { top: r.top + window.scrollY, bottom: r.bottom + window.scrollY };
  });

  const maxPixels = isTouch() ? TOUCH_MAX_PIXELS : DESKTOP_PAGE_PIXELS;
  // Đủ nét để đọc chữ nhỏ trên ảnh sản phẩm: ít nhất 1200 điểm ảnh ngang, màn rộng ít nhất gấp đôi.
  const minScale = Math.max(2, Math.min(3, 1200 / width));
  const scale = Math.min(4, Math.max(minScale, captureScale(width, bottom - top, maxPixels)));
  const parts = pageCuts(boxes, top, bottom, Math.floor(Math.min(MAX_SIDE / scale, maxPixels / (width * scale * scale))));

  const shots: Capture[] = [];
  for (const [i, part] of parts.entries()) {
    onProgress(parts.length > 1 ? `Đang vẽ ảnh ${i + 1}/${parts.length}…` : "Đang vẽ ảnh…");
    shots.push(await captureArea({ left, top: part.top, width, height: Math.ceil(part.bottom - part.top) }, scale, true));
  }
  return shots;
}
