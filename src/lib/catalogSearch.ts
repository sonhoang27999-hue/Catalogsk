/** Ý tưởng tương tác tham khảo Lucian UX/UI Prompt #027 (MIT, © 2026 Seokwoooo) */
export const RECENT_SEARCH_KEY = "autodeco.search.recent";
export function recentSearches(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const unique = new Map<string, string>();
  for (const entry of value) {
    if (typeof entry !== "string" || entry.trim().length < 2) continue;
    const term = entry.trim();
    if (!unique.has(term.toLocaleLowerCase("vi"))) unique.set(term.toLocaleLowerCase("vi"), term);
  }
  return [...unique.values()].slice(0, 5);
}
export function rememberSearch(current: string[], term: string) {
  if (term.trim().length < 2) return current;
  return recentSearches([term, ...current]);
}
const fold = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLocaleLowerCase("vi");
export function searchTextParts(text: string, query: string): { text: string; match: boolean }[] {
  const needle = fold(query.trim());
  if (!needle) return [{ text, match: false }];
  let normalized = "";
  const offsets: number[] = [];
  let offset = 0;
  for (const char of text) {
    const part = fold(char);
    normalized += part;
    for (let i = 0; i < part.length; i++) offsets.push(offset);
    offset += char.length;
  }
  offsets.push(text.length);
  const parts: { text: string; match: boolean }[] = [];
  let cursor = 0;
  let start = normalized.indexOf(needle);
  while (start >= 0) {
    const from = offsets[start] ?? 0;
    const to = offsets[start + needle.length] ?? text.length;
    if (from > cursor) parts.push({ text: text.slice(cursor, from), match: false });
    parts.push({ text: text.slice(from, to), match: true });
    cursor = to;
    start = normalized.indexOf(needle, start + needle.length);
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), match: false });
  return parts.length ? parts : [{ text, match: false }];
}

/* ---------- Gõ tắt tên xe ("cx5 2020", "mec c300", "vf8") ---------- */

/** Tên gõ tắt phổ biến → tên đầy đủ trong danh mục. Chỉ khớp nguyên từ, không phân biệt dấu/hoa thường. */
const BRAND_ALIASES: Record<string, string> = {
  mec: "mercedes",
  merc: "mercedes",
  benz: "mercedes",
  toyo: "toyota",
  huyndai: "hyundai",
  hundai: "hyundai",
  vin: "vinfast",
  vf: "vinfast",
  mazda: "mazda",
  lexus: "lexus",
};

const YEAR_TOKEN = /^(19|20)\d{2}$/;
const MAX_NAME_VARIANTS = 5;

export type SearchTerms = { names: string[]; years: string[] };

/**
 * Biến một câu gõ tay thành các mẫu tìm có thể khớp tên thật trong danh mục.
 * - Token năm (2018, 2020…) tách riêng để so với "năm sản xuất" của đời xe.
 * - "cx5" ↔ "cx-5" ↔ "cx 5": thử cả ba dạng vì tên trong danh mục không thống nhất.
 * - Từ gõ tắt hãng ("mec") được mở rộng thêm một dạng ("mercedes").
 * Số mẫu bị chặn để không tăng tải truy vấn; số lần gọi database vẫn như cũ.
 */
export function expandSearchTerm(query: string): SearchTerms {
  const tokens = query.trim().split(/\s+/).filter(Boolean);
  const years = tokens.filter((token) => YEAR_TOKEN.test(token));
  const rest = tokens.filter((token) => !YEAR_TOKEN.test(token));
  const base = rest.join(" ").trim();
  if (!base) return { names: years.length ? [] : [query.trim()].filter(Boolean), years };

  const variants = new Set<string>([base]);
  // "cx5" → "cx-5", "cx 5"
  const spaced = base.replace(/([a-zA-Z])(\d)/g, "$1 $2");
  const dashed = base.replace(/([a-zA-Z])(\d)/g, "$1-$2");
  // "cx 5" / "cx-5" → "cx5"
  const joined = base.replace(/([a-zA-Z])[\s-](\d)/g, "$1$2");
  [spaced, dashed, joined].forEach((variant) => variants.add(variant));

  // Gõ tắt hãng: thay từ đầu tiên nếu nằm trong bảng.
  const [first = "", ...others] = rest;
  const alias = BRAND_ALIASES[fold(first)];
  if (alias && alias !== fold(first)) variants.add([alias, ...others].join(" "));

  return { names: [...variants].slice(0, MAX_NAME_VARIANTS), years };
}
