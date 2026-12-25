/**
 * Vẽ toàn bộ sản phẩm của một trang thành MỘT ảnh bảng báo giá.
 *
 * Zalo thu nhỏ ảnh theo cạnh dài, nên ảnh dọc dài sẽ mờ hết chữ. Ở đây sản phẩm được xếp nhiều cột
 * sao cho ảnh gần vuông và mỗi thẻ to nhất có thể; giá in cỡ lớn để vẫn đọc được sau khi Zalo nén.
 * Giá nhập chỉ có khi nơi gọi truyền `dealerLines` (tài khoản đang xem được giá nhập trên trang).
 */
import {
  CONTACT_PRICE_LABEL,
  formatPrice,
  hasListedPrice,
  salePriceWithVat,
  VAT_LABEL,
} from "@/data/catalog.repository";
import { IMG } from "@/data/images";
import { NO_DEALER_PRICE, type DealerPriceLine } from "@/lib/dealerPriceLines";
import { PRICE_NOTE, SITE_NAME } from "@/lib/catalogCopy";
import { imageCandidates } from "@/lib/imageUrl";

export type SheetProduct = {
  id: string;
  name: string;
  image: string;
  price: number;
  salePrice?: number | null;
  /** Giá khuyến mãi đã gồm VAT. */
  installPrice?: number | null;
  /** Các dòng giá nhập tài khoản này đang thấy trên trang. */
  dealerLines?: DealerPriceLine[];
};

/** Safari iOS chỉ vẽ được canvas tối đa 16.777.216 điểm ảnh = 4096 × 4096. */
export const MAX_SIDE = 4096;
const MAX_CARD = 1600;
/** Tỉ lệ cao/rộng của ảnh bảng chi tiết SK, dùng khi chưa biết ảnh thật. */
const DEFAULT_RATIO = 1.44;

// Kích thước tính theo bề rộng thẻ = 1.
const GAP = 0.05;
const NAME_H = 0.25;
const PRICE_H = 0.47;
const DEALER_H = 0.13;
const HEADER_H = 0.42;
const FOOTER_H = 0.14;

export type SheetLayout = {
  cols: number;
  card: number;
  width: number;
  height: number;
  imageHeights: number[];
};

/** Chọn số cột để thẻ to nhất mà cả bảng vẫn nằm trong khung `maxSide` × `maxSide`. */
export const sheetLayout = (ratios: number[], dealerRows = 0, maxSide = MAX_SIDE): SheetLayout => {
  let best: SheetLayout | null = null;
  for (let cols = 1; cols <= ratios.length; cols++) {
    const rows: number[] = [];
    for (let i = 0; i < ratios.length; i += cols) rows.push(Math.max(...ratios.slice(i, i + cols)));
    const w = cols + GAP * (cols + 1);
    const h =
      HEADER_H +
      FOOTER_H +
      rows.reduce((sum, r) => sum + r + NAME_H + PRICE_H + dealerRows * DEALER_H + GAP, 0);
    const card = Math.floor(Math.min(MAX_CARD, maxSide / w, maxSide / h));
    if (best && card <= best.card) continue;
    best = {
      cols,
      card,
      width: Math.floor(w * card),
      height: Math.floor(h * card),
      imageHeights: rows.map((r) => r * card),
    };
  }
  if (!best) throw new Error("Không có sản phẩm để chụp.");
  return best;
};

/** Phần tên xe lặp lại ở hầu hết sản phẩm được đưa lên tiêu đề, để tên trên thẻ ngắn và in to hơn. */
export const splitCommonName = (
  names: string[],
  fallback: string,
): { title: string; names: string[] } => {
  const count = new Map<string, number>();
  for (const name of names) {
    const cut = name.indexOf(" - ");
    if (cut > 0) count.set(name.slice(0, cut), (count.get(name.slice(0, cut)) ?? 0) + 1);
  }
  const [title, times] = [...count].sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
  if (times < 2 || times * 2 < names.length) return { title: fallback, names };
  return {
    title,
    names: names.map((name) =>
      name.startsWith(`${title} - `) ? name.slice(title.length + 3) : name,
    ),
  };
};

export const sheetFileName = (pathname: string, now: Date): string => {
  const page =
    pathname
      .split("/")
      .filter(Boolean)
      .pop()
      ?.replace(/[^a-z0-9-]/gi, "") || "trang-chu";
  const p = (n: number) => String(n).padStart(2, "0");
  return `sk-light-${page}-${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}${p(now.getSeconds())}.jpg`;
};

/** Link ảnh mà trình duyệt được phép đọc dữ liệu để vẽ, theo thứ tự ưu tiên. */
export const sheetImageUrls = (raw: string, width: number): string[] => {
  const all = imageCandidates(raw, "detail");
  const drive = all
    .map((u) => /lh3\.googleusercontent\.com\/d\/([^=/?#]+)/.exec(u)?.[1])
    .find(Boolean);
  // drive.google.com không cho web đọc dữ liệu ảnh, chỉ lh3 cho phép.
  const direct = drive
    ? [`https://lh3.googleusercontent.com/d/${drive}=w${Math.ceil(width)}`]
    : all;
  const proxied = all.filter((u) => u.includes("images.weserv.nl"));
  return [...new Set([...direct, ...proxied])];
};

const loadImage = async (raw: string, width: number): Promise<HTMLImageElement | null> => {
  const urls = sheetImageUrls(raw, width);
  // Lượt hai dành cho lỗi mạng chớp nhoáng.
  for (const url of [...urls, ...urls]) {
    try {
      const res = await fetch(url, {
        referrerPolicy: "no-referrer",
        credentials: "omit",
        signal: AbortSignal.timeout(20_000),
      });
      const blob = await res.blob();
      if (!res.ok || !blob.type.startsWith("image/")) continue;
      const objectUrl = URL.createObjectURL(blob);
      try {
        const img = new Image();
        img.src = objectUrl;
        await img.decode();
        if (img.naturalWidth && img.naturalHeight) return img;
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    } catch {
      // thử link kế tiếp
    }
  }
  return null;
};

/** Sản phẩm chưa có ảnh được gán ảnh xe mẫu; trang hiện khung chữ thay ảnh đó nên ảnh tạo ra cũng vậy. */
const photoOf = (p: SheetProduct | undefined) => {
  const src = p?.image.trim() ?? "";
  return src === IMG.car ? "" : src;
};

const font = (weight: number, size: number) =>
  `${weight} ${size}px "Be Vietnam Pro", system-ui, sans-serif`;
const INK = "#0b1220";
const MUTED = "#526074";

/** Ngắt dòng, tự giảm cỡ chữ cho vừa `maxLines` dòng. */
const wrapText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number,
  size: number,
  maxWidth: number,
  maxLines: number,
) => {
  for (let s = size; ; s *= 0.94) {
    ctx.font = font(weight, s);
    const lines: string[] = [];
    let line = "";
    for (const word of text.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > maxWidth) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
    const fits =
      lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxWidth);
    if (fits || s < size * 0.4) return { lines: lines.slice(0, maxLines), size: s };
  }
};

/** Vẽ một dòng, tự giảm cỡ nếu dài hơn `maxWidth`. Trả về bề rộng đã vẽ. */
const drawLine = (
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  weight: number,
  size: number,
  maxWidth: number,
) => {
  ctx.font = font(weight, size);
  const width = ctx.measureText(text).width;
  if (width > maxWidth) ctx.font = font(weight, (size * maxWidth) / width);
  ctx.fillText(text, x, y);
  return Math.min(width, maxWidth);
};

const drawPrice = (
  ctx: CanvasRenderingContext2D,
  p: SheetProduct,
  x: number,
  y: number,
  w: number,
) => {
  const listed = hasListedPrice(p.price);
  const sale =
    listed && p.salePrice != null && p.salePrice > 0 && p.salePrice < p.price ? p.salePrice : null;
  ctx.textAlign = "left";
  if (sale == null) {
    ctx.fillStyle = MUTED;
    drawLine(ctx, listed ? "Giá niêm yết" : "Giá bán", x, y + w * 0.1, 600, w * 0.055, w);
    ctx.fillStyle = INK;
    drawLine(
      ctx,
      listed ? formatPrice(p.price) : CONTACT_PRICE_LABEL,
      x,
      y + w * 0.245,
      800,
      w * 0.13,
      w,
    );
    return;
  }
  // Dòng 1: giá chưa VAT, giá gốc gạch ngang và phần trăm giảm ở bên phải.
  ctx.fillStyle = MUTED;
  drawLine(ctx, "Giá KM chưa VAT", x, y + w * 0.075, 600, w * 0.055, w * 0.6);
  const gradient = ctx.createLinearGradient(x, 0, x + w * 0.65, 0);
  gradient.addColorStop(0, "#2563eb");
  gradient.addColorStop(1, "#c026d3");
  ctx.fillStyle = gradient;
  drawLine(ctx, formatPrice(sale), x, y + w * 0.195, 800, w * 0.12, w * 0.68);

  const badge = `-${Math.round(((p.price - sale) / p.price) * 100)}%`;
  ctx.font = font(800, w * 0.058);
  const bw = ctx.measureText(badge).width + w * 0.05;
  ctx.fillStyle = "#e11d1d";
  ctx.beginPath();
  ctx.roundRect(x + w - bw, y + w * 0.012, bw, w * 0.088, w * 0.02);
  ctx.fill();
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.fillText(badge, x + w - bw / 2, y + w * 0.077);
  ctx.textAlign = "right";
  ctx.fillStyle = MUTED;
  const old = drawLine(ctx, formatPrice(p.price), x + w, y + w * 0.187, 500, w * 0.052, w * 0.3);
  ctx.fillRect(x + w - old, y + w * 0.168, old, Math.max(1, w * 0.005));

  // Dòng 2: giá đã gồm VAT.
  ctx.fillStyle = "#e6edf6";
  ctx.beginPath();
  ctx.roundRect(x - w * 0.02, y + w * 0.245, w * 1.04, w * 0.165, w * 0.025);
  ctx.fill();
  ctx.fillStyle = INK;
  drawLine(
    ctx,
    formatPrice(salePriceWithVat(sale)),
    x + w * 0.99,
    y + w * 0.364,
    800,
    w * 0.105,
    w * 0.62,
  );
  ctx.textAlign = "left";
  ctx.fillStyle = MUTED;
  drawLine(ctx, `Đã gồm ${VAT_LABEL}`, x + w * 0.01, y + w * 0.348, 600, w * 0.055, w * 0.34);
};

const drawDealerLine = (
  ctx: CanvasRenderingContext2D,
  line: DealerPriceLine,
  x: number,
  y: number,
  w: number,
) => {
  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(x, y, w, Math.max(1, w * 0.003));
  ctx.textAlign = "left";
  ctx.fillStyle = MUTED;
  drawLine(ctx, line.label, x, y + w * 0.092, 600, w * 0.055, w * 0.5);
  ctx.textAlign = "right";
  ctx.fillStyle = "#047857";
  drawLine(
    ctx,
    line.price != null ? formatPrice(line.price) : NO_DEALER_PRICE,
    x + w,
    y + w * 0.1,
    800,
    w * 0.085,
    w * 0.47,
  );
};

export type Sheet = { blob: Blob; width: number; height: number; missing: string[] };

/** `missing`: tên sản phẩm có ảnh nhưng không tải được (vd file Google Drive bị xoá hoặc chưa mở công khai). */
export async function drawProductSheet(
  pageTitle: string,
  products: SheetProduct[],
  onProgress: (done: number, total: number) => void,
): Promise<Sheet> {
  const dealerRows = Math.max(0, ...products.map((p) => p.dealerLines?.length ?? 0));
  const estimate = sheetLayout(
    products.map(() => DEFAULT_RATIO),
    dealerRows,
  ).card;
  const images: (HTMLImageElement | null)[] = products.map(() => null);
  let next = 0;
  let done = 0;
  const worker = async () => {
    for (let i = next++; i < products.length; i = next++) {
      const raw = photoOf(products[i]);
      // Ảnh phụ kiện vuông có thể làm thẻ to hơn ước tính: tải dư một chút.
      if (raw) images[i] = await loadImage(raw, estimate * 1.25);
      onProgress(++done, products.length);
    }
  };
  const { title, names } = splitCommonName(
    products.map((p) => p.name),
    pageTitle,
  );
  const sample = `${title}${names.join("")}${PRICE_NOTE}${SITE_NAME}ĐđƯư₫0123456789`;
  await Promise.all([
    ...Array.from({ length: 5 }, worker),
    // Chưa có phông thì chữ rơi về phông hệ thống, vẫn đọc được.
    ...[500, 600, 700, 800].map((w) => document.fonts.load(font(w, 40), sample).catch(() => [])),
  ]);

  const ratios = images.map((img) =>
    img ? Math.min(1.6, img.naturalHeight / img.naturalWidth) : 0.6,
  );
  const { cols, card, width, height, imageHeights } = sheetLayout(ratios, dealerRows);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Máy này không vẽ được ảnh.");
  ctx.imageSmoothingQuality = "high";
  const gap = GAP * card;
  const pad = card * 0.05;

  ctx.fillStyle = "#dfe6ef";
  ctx.fillRect(0, 0, width, height);
  // Cỡ đầu trang theo thẻ nhưng không tràn khi bảng chỉ có một cột.
  const head = HEADER_H * card;
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, width, head - gap);
  const inner = width - gap * 2;
  ctx.textAlign = "left";
  ctx.fillStyle = "#fff";
  drawLine(ctx, title, gap, head * 0.4, 800, card * 0.145, inner);
  ctx.fillStyle = "#b9c6d8";
  drawLine(ctx, PRICE_NOTE, gap, head * 0.7, 500, card * 0.062, inner);

  let y = head;
  imageHeights.forEach((imageHeight, row) => {
    const rowHeight = imageHeight + (NAME_H + PRICE_H + dealerRows * DEALER_H) * card;
    for (let i = row * cols; i < Math.min(products.length, (row + 1) * cols); i++) {
      const p = products[i];
      if (!p) continue;
      const x = gap + (i - row * cols) * (card + gap);
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.roundRect(x, y, card, rowHeight, card * 0.03);
      ctx.fill();

      const name = wrapText(ctx, names[i] ?? p.name, 700, card * 0.082, card - pad * 2, 2);
      ctx.fillStyle = INK;
      ctx.textAlign = "left";
      const lineHeight = name.size * 1.25;
      const first = y + (NAME_H * card - lineHeight * name.lines.length) / 2 + name.size * 0.98;
      name.lines.forEach((line, n) => ctx.fillText(line, x + pad, first + n * lineHeight));

      const top = y + NAME_H * card;
      const img = images[i];
      if (img) {
        const s = Math.min(card / img.naturalWidth, imageHeight / img.naturalHeight);
        const w = img.naturalWidth * s;
        const h = img.naturalHeight * s;
        ctx.drawImage(img, x + (card - w) / 2, top + (imageHeight - h) / 2, w, h);
      } else {
        ctx.fillStyle = "#eef3f9";
        ctx.fillRect(x, top, card, imageHeight);
        ctx.fillStyle = "#94a3b8";
        ctx.textAlign = "center";
        drawLine(ctx, SITE_NAME, x + card / 2, top + imageHeight / 2, 600, card * 0.06, card * 0.8);
      }
      const priceTop = top + imageHeight + pad * 0.6;
      drawPrice(ctx, p, x + pad, priceTop, card - pad * 2);
      p.dealerLines?.forEach((line, n) =>
        drawDealerLine(
          ctx,
          line,
          x + pad,
          priceTop + (0.405 + n * DEALER_H) * card,
          card - pad * 2,
        ),
      );
    }
    y += rowHeight + gap;
  });

  const today = new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date());
  ctx.fillStyle = MUTED;
  ctx.textAlign = "center";
  drawLine(
    ctx,
    `${SITE_NAME} · catalog.sklight.vn · Giá xem ngày ${today}`,
    width / 2,
    y + card * 0.055,
    600,
    card * 0.058,
    inner,
  );

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.93),
  );
  canvas.width = canvas.height = 0;
  if (!blob) throw new Error("Máy không đủ bộ nhớ để tạo ảnh.");
  return {
    blob,
    width,
    height,
    missing: products.filter((p, i) => photoOf(p) && !images[i]).map((p) => p.name),
  };
}
