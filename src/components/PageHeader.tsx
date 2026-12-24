import type { CSSProperties } from "react";
import { useRouter } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { HeaderMenu } from "./HeaderMenu";
import { ScreenshotButton, type CaptureProduct } from "./ScreenshotButton";
import { Button } from "@/components/ui/button";
import { useHideOnScroll } from "@/hooks/useHideOnScroll";

/** `captureProducts`: sản phẩm của trang; có sản phẩm thì hiện nút chụp cả trang. */
export function PageHeader({
  title,
  captureProducts = [],
}: {
  title: string;
  captureProducts?: CaptureProduct[];
}) {
  const router = useRouter();
  const { ref, hidden } = useHideOnScroll<HTMLElement>();

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.history.back();
    } else {
      router.navigate({ to: "/" });
    }
  };

  return (
    <header
      ref={ref}
      data-scroll-hidden={hidden}
      className="sk-scroll-header sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card/95 px-2 backdrop-blur"
    >
      <Button
        variant="ghost"
        type="button"
        aria-label="Quay lại"
        onClick={goBack}
        className="flex size-10 shrink-0 items-center justify-center rounded-full text-foreground transition-colors active:bg-secondary"
      >
        <ChevronLeft className="size-6" />
      </Button>
      <h1
        className="sk-title-sweep min-w-0 flex-1 truncate px-2 text-center text-base font-bold tracking-tight"
        data-text={title}
        style={{ "--sk-sweep-delay": "1.1s" } as CSSProperties}
      >
        {title}
      </h1>
      <div className="flex shrink-0 items-center">
        {captureProducts.length > 0 ? (
          <ScreenshotButton title={title} products={captureProducts} />
        ) : null}
        <HeaderMenu />
      </div>
    </header>
  );
}
