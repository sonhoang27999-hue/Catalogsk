/**
 * Ảnh thực tế: bấm để mở khung phóng to. Bản nét (`zoomSrc`) chỉ tải khi khung mở.
 * Dùng chung cử chỉ với lightbox ảnh sản phẩm: chạm 2 lần / nhấp đúp để phóng to rồi kéo, chụm tay vẫn hoạt động.
 */
import { useCallback, useState } from "react";
import { ZoomIn } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useImageGestures } from "@/hooks/useImageGestures";

function ZoomSurface({ src, alt, onDismiss }: { src: string; alt: string; onDismiss: () => void }) {
  const { viewportRef, mediaRef } = useImageGestures(onDismiss);
  return (
    <div ref={viewportRef} className="max-h-[80vh] overflow-auto overscroll-contain">
      <div ref={mediaRef} className="sk-zoom-media" data-zoomed="false">
        <img src={src} alt={alt} decoding="async" className="block h-auto w-full object-contain" />
      </div>
    </div>
  );
}

export function PhotoZoom({
  src,
  zoomSrc,
  alt,
}: {
  src: string | undefined;
  zoomSrc?: string | undefined;
  alt: string;
}) {
  const [open, setOpen] = useState(false);
  const dismiss = useCallback(() => setOpen(false), []);
  if (!src) return null;
  return (
    <>
      <button
        type="button"
        aria-label={`Phóng to ảnh ${alt}`}
        onClick={() => setOpen(true)}
        className="relative block w-full cursor-zoom-in"
      >
        <img src={src} alt={alt} loading="lazy" decoding="async" className="block h-auto w-full" />
        <span className="absolute right-2 bottom-2 flex items-center gap-1 rounded-full bg-background/80 px-2 py-1 text-[11px] font-semibold text-foreground backdrop-blur">
          <ZoomIn className="size-3.5" /> Phóng to
        </span>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          aria-describedby={undefined}
          className="sk-catalog sk-image-lightbox w-[calc(100vw-16px)] max-w-[900px] overflow-hidden rounded-2xl bg-card p-0 sm:rounded-2xl"
        >
          <DialogTitle className="sr-only">{alt}</DialogTitle>
          {open ? <ZoomSurface src={zoomSrc ?? src} alt={alt} onDismiss={dismiss} /> : null}
          <p className="border-t border-border px-3 py-2 text-center text-xs text-muted-foreground">
            Chạm 2 lần (hoặc nhấp đúp) để phóng to, kéo để xem chi tiết
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}
