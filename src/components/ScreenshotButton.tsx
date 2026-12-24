import { useEffect, useRef, useState } from "react";
import { useIsFetching } from "@tanstack/react-query";
import { Camera, Download, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { catalogKeys } from "@/data/catalog.queries";
import { useAdmin } from "@/hooks/useAdmin";
import { useDealerPrices } from "@/hooks/useDealerPrices";
import { dealerPriceLines } from "@/lib/dealerPriceLines";
import { drawProductSheet, sheetFileName, type SheetProduct } from "@/lib/productSheet";

type Shot = { file: File; url: string; width: number; height: number };

const download = (shot: Shot) => {
  const a = document.createElement("a");
  a.href = shot.url;
  a.download = shot.file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
};

export type CaptureProduct = SheetProduct & { dbId: string; dealerPrice?: number | null };

/** Đang lọc thì chỉ lấy sản phẩm còn hiện trên trang. */
const shownProducts = (products: SheetProduct[]) => {
  const shown = new Set(
    [...document.querySelectorAll<HTMLElement>("[data-jump-product]")].map(
      (el) => el.dataset["jumpProduct"],
    ),
  );
  const kept = products.filter((p) => shown.has(p.id));
  return kept.length ? kept : products;
};

/** Gom cả trang sản phẩm vào một ảnh. Máy tính tải về ngay; điện thoại mở khung xem để lưu/chia sẻ. */
export function ScreenshotButton({
  title,
  products,
}: {
  title: string;
  products: CaptureProduct[];
}) {
  const { ready, canViewDealerPrice, priceMode } = useAdmin();
  // Cùng danh sách id với trang nên dùng chung dữ liệu đã tải, không gọi thêm mạng.
  const ids = products.map((p) => p.dbId);
  const dealerPrices = useDealerPrices(canViewDealerPrice, ids);
  const dealerPricesVat = useDealerPrices(canViewDealerPrice, ids, "vat");
  const fetching = useIsFetching({ queryKey: catalogKeys.dealerPrices }) > 0;
  const latest = useRef<{ pending: boolean; products: SheetProduct[] }>({
    pending: true,
    products,
  });
  latest.current = {
    pending: !ready || (canViewDealerPrice && fetching),
    products: products.map((p) => ({
      ...p,
      dealerLines: dealerPriceLines(
        canViewDealerPrice,
        priceMode,
        dealerPrices[p.dbId] ?? p.dealerPrice,
        dealerPricesVat[p.dbId],
      ),
    })),
  };
  const busy = useRef(false);
  const [shot, setShot] = useState<Shot | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(
    () => () => {
      if (shot) URL.revokeObjectURL(shot.url);
    },
    [shot],
  );

  const capture = async () => {
    if (busy.current) return;
    busy.current = true;
    const id = toast.loading("Đang tạo ảnh cả trang…");
    try {
      // Bấm ngay khi trang vừa mở: chờ quyền và giá nhập tải xong để ảnh không thiếu giá.
      for (let i = 0; latest.current.pending && i < 50; i++)
        await new Promise((done) => setTimeout(done, 200));
      if (latest.current.pending) throw new Error("Chưa tải xong giá. Bạn thử lại sau giây lát.");
      const list = shownProducts(latest.current.products);
      const hasDealerPrice = list.some((p) => p.dealerLines?.length);
      const { blob, width, height, missing } = await drawProductSheet(title, list, (done, total) =>
        toast.loading(`Đang tải ảnh sản phẩm ${done}/${total}…`, { id }),
      );
      const file = new File([blob], sheetFileName(window.location.pathname, new Date()), {
        type: blob.type,
      });
      const next = { file, url: URL.createObjectURL(blob), width, height };
      setShot(next);
      if (window.matchMedia("(pointer: coarse)").matches) {
        // iPhone và trình duyệt trong Zalo/Facebook chỉ cho lưu ảnh khi người dùng tự bấm.
        toast.dismiss(id);
        setOpen(true);
      } else {
        download(next);
        toast.success("Đã tải ảnh cả trang", {
          id,
          description: "Gửi Zalo nhớ chọn HD để ảnh nét nhất.",
        });
      }
      if (hasDealerPrice)
        toast.info("Ảnh này có giá nhập", { description: "Chỉ gửi nội bộ, đừng gửi cho khách." });
      if (missing.length)
        toast.warning(`Ảnh thiếu hình của: ${missing.join(", ")}`, {
          description: "File ảnh đã bị xoá, chưa mở công khai hoặc mạng bị chặn.",
          duration: 12_000,
        });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không tạo được ảnh.", { id });
    } finally {
      busy.current = false;
    }
  };

  const canShare = Boolean(
    shot && typeof navigator.canShare === "function" && navigator.canShare({ files: [shot.file] }),
  );

  return (
    <>
      <button
        type="button"
        aria-label="Chụp cả trang"
        title="Chụp cả trang"
        onClick={() => void capture()}
        className="flex size-9 shrink-0 items-center justify-center rounded-full text-foreground transition-colors active:bg-secondary"
      >
        <Camera className="size-5" strokeWidth={2} />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[92dvh] w-[calc(100vw-24px)] max-w-[560px] flex-col rounded-2xl p-4 sm:rounded-2xl">
          <DialogHeader>
            <DialogTitle>Ảnh cả trang</DialogTitle>
            <DialogDescription>
              Bấm nút bên dưới hoặc nhấn giữ ảnh để lưu. Gửi Zalo nhớ chọn HD để ảnh nét nhất.
            </DialogDescription>
          </DialogHeader>
          {shot ? (
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <img
                src={shot.url}
                width={shot.width}
                height={shot.height}
                alt="Ảnh cả trang"
                className="mx-auto h-auto w-full rounded-lg border border-border"
              />
            </div>
          ) : null}
          <div className="flex shrink-0 gap-2">
            {shot && canShare ? (
              <Button
                className="h-11 flex-1"
                onClick={() => {
                  navigator.share({ files: [shot.file] }).catch((error: Error) => {
                    if (error.name !== "AbortError")
                      toast.error("Không mở được bảng chia sẻ. Hãy dùng nút Tải về.");
                  });
                }}
              >
                <Share2 className="size-4" /> Lưu / Chia sẻ
              </Button>
            ) : null}
            <Button
              variant={canShare ? "outline" : "default"}
              className="h-11 flex-1"
              onClick={() => {
                if (shot) download(shot);
              }}
            >
              <Download className="size-4" /> Tải về
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
