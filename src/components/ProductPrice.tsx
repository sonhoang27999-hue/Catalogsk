/**
 * Khối hiển thị giá sản phẩm: giá niêm yết, giá khuyến mãi và giá nhập.
 * Giá nhập chỉ hiển thị với tài khoản được cấp quyền xem giá.
 */
import { CONTACT_PRICE_LABEL, formatPrice, hasListedPrice, salePriceWithVat } from "@/data/catalog.repository";
import { useAdmin } from "@/hooks/useAdmin";

type Props = {
  price: number;
  salePrice?: number | null | undefined;
  /** Giá khuyến mãi đã gồm VAT lấy nguyên văn từ bảng giá (install_price). */
  salePriceVat?: number | null | undefined;
  dealerPrice?: number | null | undefined;
  /** Giá nhập đã gồm VAT nhập từ file Excel. */
  dealerPriceVat?: number | null | undefined;
  canViewDealerPrice?: boolean | undefined;
};

export function ProductPrice({
  price,
  salePrice,
  salePriceVat,
  dealerPrice,
  dealerPriceVat,
  canViewDealerPrice,
}: Props) {
  const { priceMode: mode } = useAdmin();
  const listed = hasListedPrice(price);
  const onSale = listed && salePrice != null && salePrice > 0 && salePrice < price;

  return (
    <div className="sk-price-panel @container">
      {/* Khung hẹp (điện thoại, 2 cột trên máy tính bảng): giá gồm VAT xuống dòng riêng, căn trái thẳng hàng. */}
      <div className="flex flex-col gap-3 py-2.5 @min-[26rem]:flex-row @min-[26rem]:items-end @min-[26rem]:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              {onSale ? "Giá khuyến mãi chưa VAT" : listed ? "Giá niêm yết" : "Giá bán"}
            </p>
            {onSale ? (
              <span className="sk-discount rounded-md px-2 py-0.5 text-xs font-extrabold text-primary-foreground">
                -{Math.round(((price - salePrice) / price) * 100)}%
              </span>
            ) : null}
          </div>
          <p
            className={`mt-0.5 text-3xl leading-tight font-extrabold tabular-nums ${
              onSale ? "sk-gradient-text" : "text-foreground"
            }`}
          >
            {listed ? formatPrice(onSale ? salePrice : price) : CONTACT_PRICE_LABEL}
          </p>
          {onSale ? (
            <p className="mt-0.5 text-sm font-medium text-muted-foreground line-through tabular-nums">
              {formatPrice(price)}
            </p>
          ) : null}
        </div>

        {onSale ? (
          <div className="@min-[26rem]:shrink-0 @min-[26rem]:text-right">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Giá khuyến mãi <br className="hidden @min-[26rem]:inline" />
              đã gồm VAT
            </p>
            <p className="mt-0.5 text-2xl leading-tight font-extrabold tabular-nums text-foreground">
              {formatPrice(salePriceWithVat(salePrice, salePriceVat))}
            </p>
          </div>
        ) : null}
      </div>

      {canViewDealerPrice && (dealerPrice != null || dealerPriceVat != null) ? (
        <div className="mt-2 border-t border-border pt-2">
          {mode !== "incl" ? (
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                GIÁ NHẬP CHƯA GỒM VAT
              </span>
              <span className="text-base font-bold tabular-nums text-success">
                {dealerPrice != null ? formatPrice(dealerPrice) : "Chưa có giá"}
              </span>
            </div>
          ) : null}
          {mode !== "excl" ? (
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                GIÁ NHẬP ĐÃ GỒM VAT
              </span>
              <span className="text-base font-bold tabular-nums text-success">
                {dealerPriceVat != null ? formatPrice(dealerPriceVat) : "Chưa có giá"}
              </span>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
