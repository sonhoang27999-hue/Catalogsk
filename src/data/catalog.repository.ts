/**
 * Tiện ích dùng chung cho catalog: chuẩn hoá chuỗi, định dạng giá, bộ lọc năm SX/nhóm.
 * Dữ liệu được nạp theo phạm vi ở `catalog.queries.ts`; tìm kiếm chạy ở database
 * (`search.queries.ts`) — KHÔNG còn tải toàn bộ cây catalog xuống trình duyệt.
 */
import type { Category } from "./catalog";

export const formatPrice = (value: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value);

/** Thuế VAT áp cho giá khuyến mãi (giá khuyến mãi lưu trong DB là giá chưa VAT). */
export const SALE_VAT_RATE = 0.08;

/**
 * Giá khuyến mãi đã gồm VAT. Ưu tiên giá lấy nguyên văn từ bảng giá Excel
 * (cột "Giá lắp đặt khuyến mãi đã gồm VAT", lưu ở install_price), không làm tròn.
 * Chỉ khi sản phẩm chưa có số đó mới tạm tính = giá chưa VAT × 1,08, làm tròn 100.000 đồng.
 */
export const salePriceWithVat = (salePrice: number, exactWithVat?: number | null) =>
  exactWithVat != null && exactWithVat > 0
    ? exactWithVat
    : Math.round((salePrice * (1 + SALE_VAT_RATE)) / 100000) * 100000;

/** Chữ hiện thay giá khi sản phẩm chưa niêm yết giá (giá = 0). */
export const CONTACT_PRICE_LABEL = "Liên hệ";

/** Giá niêm yết > 0 mới là giá thật; 0 / trống nghĩa là "Liên hệ". */
export const hasListedPrice = (value: number | null | undefined): value is number =>
  value != null && Number.isFinite(value) && value > 0;

/* -------------------------------------------------------------------------- */
/* Tìm kiếm & lọc                                                             */
/* -------------------------------------------------------------------------- */

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();

export type SearchResult = {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  level: "category" | "series" | "model" | "product";
  params: {
    categoryId: string;
    seriesId?: string;
    modelId?: string;
    nodeId?: string;
    productId?: string;
  };
};

/**
 * Tên "năm sản xuất" trong kết quả tìm: thêm năm khi có năm thật và tên chưa chứa năm đó.
 * Năm để trống được lưu là "—", không hiện ra.
 */
export const modelTitle = (name: string, years: string | null | undefined): string => {
  const y = (years ?? "").trim();
  if (!y || !/\d/.test(y) || normalize(name).includes(normalize(y))) return name;
  return `${name} · ${y}`;
};

/**
 * "Năm sản xuất" mặc định: tạo kèm đời xe, chưa ghi năm (lưu "—"). Trong kết quả tìm,
 * loại này hiện thành đời xe (tên mới) thay vì tên năm sản xuất cũ.
 */
export const isDefaultModel = (years: string | null | undefined): boolean =>
  !/\d/.test(years ?? "");

/** Tách năm bắt đầu / kết thúc từ chuỗi kiểu "2014-2021" hoặc "2018-Nay". */
export const parseYears = (years: string): { from: number; to: number } | null => {
  const nums = years.match(/\d{4}/g)?.map(Number) ?? [];
  const first = nums[0];
  if (first === undefined) return null;
  const isNow = /nay/i.test(years);
  return { from: first, to: isNow ? new Date().getFullYear() : (nums[1] ?? first) };
};

/** Các mốc năm sản xuất dùng cho bộ lọc ở tầng 3. */
export const YEAR_BUCKETS = [
  { id: "all", label: "Tất cả" },
  { id: "2020", label: "Từ 2020" },
  { id: "2015", label: "2015 - 2019" },
  { id: "old", label: "Trước 2015" },
] as const;

export type YearBucketId = (typeof YEAR_BUCKETS)[number]["id"];

export const matchYearBucket = (years: string, bucket: YearBucketId): boolean => {
  if (bucket === "all") return true;
  const parsed = parseYears(years);
  if (!parsed) return false;
  const { from, to } = parsed;
  if (bucket === "2020") return to >= 2020;
  if (bucket === "2015") return to >= 2015 && from <= 2019;
  return from < 2015;
};

/** Nhóm danh mục ở trang chủ: hãng xe vs nhóm phụ kiện. */
export const CATEGORY_GROUPS = [
  { id: "all", label: "Tất cả" },
  { id: "brand", label: "Hãng xe" },
  { id: "accessory", label: "Nhóm phụ kiện" },
] as const;

export type CategoryGroupId = (typeof CATEGORY_GROUPS)[number]["id"];

export const matchCategoryGroup = (category: Category, group: CategoryGroupId) =>
  group === "all" ? true : group === "brand" ? category.icon === "car" : category.icon !== "car";
