import { useEffect, useRef, useState } from "react";
import { Camera, Download, FileImage, Share2, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { captureFileName, capturePage, captureScreen } from "@/lib/screenCapture";

type Shot = { file: File; url: string; width: number; height: number };

const download = async (shots: Shot[]) => {
  for (const shot of shots) {
    const a = document.createElement("a");
    a.href = shot.url;
    a.download = shot.file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    // Trình duyệt bỏ qua các lượt tải bấm dồn cùng lúc.
    if (shots.length > 1) await new Promise((done) => setTimeout(done, 400));
  }
};

/** Chụp cả trang hoặc phần đang hiện. Máy tính tải về ngay; điện thoại mở khung xem để lưu/chia sẻ. */
export function ScreenshotButton() {
  const busy = useRef(false);
  const [shots, setShots] = useState<Shot[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => () => shots.forEach((shot) => URL.revokeObjectURL(shot.url)), [shots]);

  const capture = async (wholePage: boolean) => {
    if (busy.current) return;
    busy.current = true;
    const id = toast.loading(wholePage ? "Đang chụp cả trang…" : "Đang chụp màn hình nét cao…");
    try {
      const captures = wholePage
        ? await capturePage((text) => toast.loading(text, { id }))
        : [await captureScreen()];
      const now = new Date();
      const next = captures.map(({ blob, width, height }, i) => ({
        file: new File([blob], captureFileName(window.location.pathname, now, captures.length > 1 ? i + 1 : undefined), {
          type: "image/png",
        }),
        url: URL.createObjectURL(blob),
        width,
        height,
      }));
      setShots(next);
      if (window.matchMedia("(pointer: coarse)").matches) {
        // iPhone và trình duyệt trong Zalo/Facebook chỉ cho lưu ảnh khi người dùng tự bấm.
        toast.dismiss(id);
        setOpen(true);
      } else {
        await download(next);
        toast.success(next.length > 1 ? `Đã tải ${next.length} ảnh chụp` : "Đã tải ảnh chụp", { id });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không chụp được màn hình.", { id });
    } finally {
      busy.current = false;
    }
  };

  const files = shots.map((shot) => shot.file);
  const canShare = Boolean(files.length && typeof navigator.canShare === "function" && navigator.canShare({ files }));
  const count = shots.length > 1 ? ` ${shots.length} ảnh` : "";

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Chụp màn hình"
            title="Chụp màn hình"
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-foreground transition-colors active:bg-secondary"
          >
            <Camera className="size-5" strokeWidth={2} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem className="min-h-11" onSelect={() => void capture(true)}>
            <FileImage className="size-4" /> Chụp cả trang
          </DropdownMenuItem>
          <DropdownMenuItem className="min-h-11" onSelect={() => void capture(false)}>
            <Smartphone className="size-4" /> Chụp phần đang xem
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[92dvh] w-[calc(100vw-24px)] max-w-[440px] flex-col rounded-2xl p-4 sm:rounded-2xl">
          <DialogHeader>
            <DialogTitle>{shots.length > 1 ? `Ảnh chụp cả trang (${shots.length} ảnh)` : "Ảnh chụp màn hình"}</DialogTitle>
            <DialogDescription>
              {shots.length > 1
                ? "Trang dài nên được tách thành nhiều ảnh để giữ độ nét. "
                : shots[0]
                  ? `${shots[0].width} × ${shots[0].height} điểm ảnh. `
                  : ""}
              Bấm nút bên dưới hoặc nhấn giữ ảnh để lưu.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain">
            {shots.map((shot, i) => (
              <img
                key={shot.url}
                src={shot.url}
                width={shot.width}
                height={shot.height}
                alt={shots.length > 1 ? `Ảnh chụp ${i + 1}` : "Ảnh chụp màn hình"}
                className="mx-auto h-auto w-full rounded-lg border border-border"
              />
            ))}
          </div>
          <div className="flex shrink-0 gap-2">
            {canShare ? (
              <Button
                className="h-11 flex-1"
                onClick={() => {
                  navigator.share({ files }).catch((error: Error) => {
                    if (error.name !== "AbortError") toast.error("Không mở được bảng chia sẻ. Hãy dùng nút Tải về.");
                  });
                }}
              >
                <Share2 className="size-4" /> Lưu / Chia sẻ
              </Button>
            ) : null}
            <Button variant={canShare ? "outline" : "default"} className="h-11 flex-1" onClick={() => void download(shots)}>
              <Download className="size-4" /> Tải về{count}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
