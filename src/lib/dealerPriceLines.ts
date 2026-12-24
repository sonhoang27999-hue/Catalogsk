import { priceWithVat, VAT_LABEL } from "@/data/catalog.repository";

/** Quy tắc hiện giá nhập, dùng chung cho thẻ sản phẩm và ảnh chụp cả trang để hai nơi luôn khớp nhau. */
export type PriceMode = "excl" | "incl" | "both";
export type DealerPriceLine = { label: string; price: number | null };

export const dealerPriceLines = (
  canView: boolean | undefined,
  mode: PriceMode,
  dealerPrice: number | null | undefined,
  dealerPriceVat: number | null | undefined,
): DealerPriceLine[] => {
  if (!canView || (dealerPrice == null && dealerPriceVat == null)) return [];
  const lines: DealerPriceLine[] = [];
  if (mode !== "incl") lines.push({ label: "Giá nhập chưa gồm VAT", price: dealerPrice ?? null });
  // Tính từ giá chưa VAT; số gồm VAT đã lưu chỉ dùng khi sản phẩm không có giá chưa VAT.
  if (mode !== "excl")
    lines.push(
      dealerPrice != null
        ? { label: `Giá nhập đã gồm ${VAT_LABEL}`, price: priceWithVat(dealerPrice) }
        : { label: "Giá nhập đã gồm VAT", price: dealerPriceVat ?? null },
    );
  return lines;
};

export const NO_DEALER_PRICE = "Chưa có giá";
