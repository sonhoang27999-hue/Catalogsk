import { imageUrl } from "@/lib/imageUrl";

/**
 * Thẻ og:image/twitter:image cho link chia sẻ (Zalo/Facebook). Chỉ nhận URL https
 * tuyệt đối: ảnh gói sẵn trong app (đường dẫn tương đối) không dùng được ở nơi khác.
 */
export function ogImageMeta(raw: string | null | undefined) {
  if (!raw?.trim()) return [];
  const href = imageUrl(raw, "preview");
  if (!href.startsWith("https://")) return [];
  return [
    { property: "og:image", content: href },
    { name: "twitter:image", content: href },
  ];
}
