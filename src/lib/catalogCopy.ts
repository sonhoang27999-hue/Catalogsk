/**
 * Chữ dùng chung cho trang công khai của catalog: ghi chú giá, tiêu đề tab, mô tả khi chia sẻ.
 * Viết một chỗ để trang dòng xe, trang mục (node) và trang báo giá chia sẻ luôn nói giống nhau.
 */

/** Dòng ghi chú dưới bảng giá (giá đã gồm VAT và công lắp: chủ xác nhận 10/12/2026). */
export const PRICE_NOTE =
  "Giá khuyến mãi đã gồm VAT tính theo VAT 10% · Giá niêm yết đã gồm VAT và công lắp tại đại lý SK · Bảo hành 24 tháng từ ngày kích hoạt";

/** Chữ trên nút dẫn sang trang sản phẩm ở sklight.vn. */
export const DETAIL_LINK_LABEL = "Xem sản phẩm lên xe thực tế";

export const SITE_NAME = "SK Ambient Light";

/** Danh mục không phải hãng xe: không ghép chữ "Dòng xe" trước tên. */
const NON_BRAND_CATEGORIES = new Set(["dung-chung-moi-xe", "khac"]);

export const isBrandCategory = (slug: string) => !NON_BRAND_CATEGORIES.has(slug);

/** Tiêu đề đầu trang danh mục: "Dòng xe Toyota" hoặc chỉ "Dùng chung mọi xe". */
export const categoryHeading = (slug: string, name: string) =>
  isBrandCategory(slug) ? `Dòng xe ${name}` : name;

/** Gợi ý trong ô tìm dòng xe của trang danh mục. */
export const categorySearchPlaceholder = (slug: string, name: string) =>
  isBrandCategory(slug) ? `Tìm dòng xe ${name}…` : "Tìm bộ đèn…";

/** Tiêu đề tab trang danh mục. */
export const categoryTitle = (slug: string, name: string) =>
  isBrandCategory(slug)
    ? `LED nội thất ${name} – báo giá theo dòng xe | ${SITE_NAME}`
    : `${name} – báo giá LED nội thất | ${SITE_NAME}`;

export const categoryDescription = (slug: string, name: string) =>
  isBrandCategory(slug)
    ? `Báo giá LED nội thất, ốp thay zin theo từng dòng xe ${name}. Giá đã gồm VAT 10% và công lắp tại đại lý SK, bảo hành 24 tháng.`
    : `Báo giá ${name}: LED nội thất SK lắp được cho nhiều dòng xe. Giá đã gồm VAT 10% và công lắp tại đại lý SK, bảo hành 24 tháng.`;

/** Tên đầy đủ "Toyota Camry 2019-2024": thêm tên hãng nếu tên dòng xe chưa có. */
export const fullSeriesName = (categorySlug: string, brand: string, series: string) => {
  if (!isBrandCategory(categorySlug)) return series;
  return series.toLowerCase().startsWith(brand.toLowerCase()) ? series : `${brand} ${series}`;
};

/** Tiêu đề tab trang dòng xe. */
export const seriesTitle = (categorySlug: string, brand: string, series: string) =>
  `LED nội thất ${fullSeriesName(categorySlug, brand, series)} – báo giá | ${SITE_NAME}`;

// Không ghi "giá từ": món rẻ nhất thường là món phụ (điều khiển giọng nói, vành loa), dễ hiểu nhầm.
export const seriesDescription = (categorySlug: string, brand: string, series: string) =>
  `Báo giá LED nội thất ${fullSeriesName(categorySlug, brand, series)}, ốp thay zin. Giá đã gồm VAT 10% và công lắp tại đại lý SK, bảo hành 24 tháng.`;

/** Mô tả chung của catalog (trang chủ, thẻ chia sẻ mặc định). */
export const SITE_DESCRIPTION =
  "Xem báo giá đèn nội thất, đèn trần sao, loa treble và phụ kiện theo đúng hãng xe, đời xe. Giá đã gồm VAT 10% và công lắp tại đại lý SK.";

/** Điều kiện mật khẩu khi đăng ký đại lý. Trả về câu báo lỗi, hoặc null nếu hợp lệ. */
export const dealerPasswordProblem = (username: string, password: string): string | null => {
  if (password.length < 8) return "Mật khẩu cần ít nhất 8 ký tự.";
  if (password.length > 72) return "Mật khẩu tối đa 72 ký tự.";
  if (password.trim().toLowerCase() === username.trim().toLowerCase())
    return "Mật khẩu phải khác tên đăng nhập.";
  return null;
};
