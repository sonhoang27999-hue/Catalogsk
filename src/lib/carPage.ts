/**
 * Trang xe tương ứng trên sklight.vn, dùng cho nút "Xem sản phẩm lên xe thực tế"
 * khi sản phẩm chưa được nhập link riêng.
 *
 * Khoá: `<slug hãng>/<slug dòng xe>` của catalog. Giá trị: slug trang /mau-xe/ trên web chính.
 * Chỉ thêm dòng xe khi trang bên web đúng đời xe và đúng loại bộ đèn đang bán ở catalog.
 */
const CAR_PAGES = new Map<string, string>([
  ["bmw/bmw", "led-noi-that-bmw"],
  ["ford/everest", "led-vien-noi-that-ford-everest"],
  ["ford/next-gen-22-25", "led-vien-noi-that-ford-ranger"],
  ["ford/territory-2022-2026", "led-vien-noi-that-ford"],
  ["honda/accord-19-24", "honda-accord-2018-2024"],
  ["honda/accord-2023-2026", "honda-accord-2018-2024"],
  ["honda/city-21-26", "honda-city-2021-2024"],
  ["honda/civic-gen-10", "led-vien-noi-that-honda-civic-gen-10-2016-2021"],
  ["honda/civic-gen-11", "honda-civic-gen-11-2021-2025"],
  ["honda/crv-18-23", "led-vien-noi-that-honda-crv-2017-2022"],
  ["honda/crv-24-27", "led-vien-noi-that-honda-crv-2023-2027"],
  ["honda/hrv-22-25", "led-noi-that-honda-hr-v-2022-2026"],
  ["hyundai/creta-2020-2026", "led-vien-noi-that-dang-cap-cho-hyundai-creta-2021-2025"],
  ["hyundai/elantra", "led-vien-noi-that-hyundai-elantra-2021-2025"],
  ["hyundai/santa-fe-2024-2026", "led-vien-noi-that-hyundai-santafe-2024-2026"],
  ["hyundai/tucson-l-2021-2024", "led-noi-that-hyundai-tucson-2020-2024"],
  ["isuzu/d-max-2014-2018", "led-vien-noi-that-isuzu-d-max"],
  ["isuzu/d-max-2020-2024", "led-vien-noi-that-isuzu-d-max"],
  ["kia/k3-2019-2024", "kia-k3-cerato-2019-2024"],
  ["lexus/lexus-es", "led-vien-noi-that-lexus-es-gen-6-2018-2022"],
  ["lexus/lexus-rx", "led-vien-noi-that-lexus-rx-2016-2022"],
  ["mazda/cx5-cx8-18-24", "mazda-cx-5-cx-8-2017-2025"],
  ["mazda/mazda3-15-19", "mazda3-2014-2018"],
  ["mazda/mazda3-20-24", "mazda3-2019-2025"],
  ["mercedes/mercedes-c-glc-w205-w253", "led-noi-that-mercedes-c-w205-glc-x253"],
  ["mg/mg5-2022-2025", "led-vien-noi-that-mg5"],
  ["mitsubishi/pajero-sport-2016-2020", "led-vien-noi-that-mitsubishi-pajero-sport"],
  ["mitsubishi/xpander-2017-2021", "led-noi-that-xpander-2018-2022"],
  ["mitsubishi/xpander-2022-2025", "led-noi-that-xpander-2022-2025"],
  ["toyota/camry-19-24", "toyota-camry-2018-2024"],
  ["toyota/camry-25", "toyota-camry-2025"],
  ["toyota/corolla-altis", "toyota-corolla-altis-2022-2025"],
  ["toyota/corolla-cross", "toyota-corolla-cross-2019-2025"],
  ["toyota/fortuner", "toyota-fortuner-2017-2024"],
  ["toyota/innova-cross", "led-noi-that-toyota-innova-cross-2023-2026"],
  ["toyota/inova", "led-noi-that-toyota-innova-2016-2023"],
  ["toyota/vios-yaris-2014-2022", "toyota-vios-2018-2024"],
  ["vinfast/limo-greenmvp", "led-noi-that-vinfast-limo-green"],
  ["vinfast/vf3", "led-noi-that-vinfast-vf3"],
  ["vinfast/vf5", "led-noi-that-vinfast-vf5"],
  ["vinfast/vf6", "led-noi-that-vinfast-vf6"],
  ["vinfast/vf7", "led-noi-that-vinfast-vf7"],
  ["vinfast/vf8", "led-noi-that-vinfast-vf8"],
]);

/** Link admin nhập được ưu tiên; để trống thì dùng trang xe; không có trang thì null (ẩn nút). */
export function productDetailUrl(
  detailUrl: string | null | undefined,
  categorySlug: string,
  seriesSlug: string,
): string | null {
  const own = detailUrl?.trim();
  if (own) return own;
  const page = CAR_PAGES.get(`${categorySlug}/${seriesSlug}`);
  return page ? `https://sklight.vn/mau-xe/${page}/` : null;
}
