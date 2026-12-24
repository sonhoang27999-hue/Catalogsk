import { useEffect, useRef, useState } from "react";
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
import { captureFileName, captureScreen } from "@/lib/screenCapture";

type Shot = { file: File; url: string; width: number; height: number };

const download = (shot: Shot) => {
  const a = document.createElement("a");
  a.href = shot.url;
  a.download = shot.file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
};

/** Chụp phần nội dung đang hiện trên màn hình. Máy tính tải về ngay; điện thoại mở khung xem để lưu/chia sẻ. */
export function ScreenshotButton() {
  const busy = useRef(false);
  const [shot, setShot] = useState<Shot | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => () => { if (shot) URL.revokeObjectURL(shot.url); }, [shot]);

  const capture = async () => {
    if (busy.current) return;
    busy.current = true;
    const id = toast.loading("Đang chụp màn hình nét cao…");
    try {
      const { blob, width, height } = await captureScreen();
      const file = new File([blob], captureFileName(window.location.pathname, new Date()), { type: "image/png" });
      const next = { file, url: URL.createObjectURL(blob), width, height };
      setShot(next);
      if (window.matchMedia("(pointer: coarse)").matches) {
        // iPhone và trình duyệt trong Zalo/Facebook chỉ cho lưu ảnh khi người dùng tự bấm.
        toast.dismiss(id);
        setOpen(true);
      } else {
        download(next);
        toast.success(`Đã tải ảnh chụp ${width} × ${height}`, { id });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không chụp được màn hình.", { id });
    } finally {
      busy.current = false;
    }
  };

  const canShare = Boolean(shot && typeof navigator.canShare === "function" && navigator.canShare({ files: [shot.file] }));

  return (
    <>
      <button
        type="button"
        aria-label="Chụp màn hình"
        title="Chụp màn hình"
        onClick={() => void capture()}
        className="flex size-9 shrink-0 items-center justify-center rounded-full text-foreground transition-colors active:bg-secondary"
      >
        <Camera className="size-5" strokeWidth={2} />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[92dvh] w-[calc(100vw-24px)] max-w-[440px] flex-col rounded-2xl p-4 sm:rounded-2xl">
          <DialogHeader>
            <DialogTitle>Ảnh chụp màn hình</DialogTitle>
            <DialogDescription>
              {shot ? `${shot.width} × ${shot.height} điểm ảnh. ` : ""}Bấm nút bên dưới hoặc nhấn giữ ảnh để lưu.
            </DialogDescription>
          </DialogHeader>
          {shot ? (
            <>
              <img src={shot.url} alt="Ảnh chụp màn hình" className="min-h-0 flex-1 rounded-lg border border-border object-contain" />
              <div className="flex shrink-0 gap-2">
                {canShare ? (
                  <Button
                    className="h-11 flex-1"
                    onClick={() => {
                      navigator.share({ files: [shot.file] }).catch((error: Error) => {
                        if (error.name !== "AbortError") toast.error("Không mở được bảng chia sẻ. Hãy dùng nút Tải về.");
                      });
                    }}
                  >
                    <Share2 className="size-4" /> Lưu / Chia sẻ
                  </Button>
                ) : null}
                <Button variant={canShare ? "outline" : "default"} className="h-11 flex-1" onClick={() => download(shot)}>
                  <Download className="size-4" /> Tải về
                </Button>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
