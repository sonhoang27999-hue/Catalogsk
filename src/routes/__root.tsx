import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  retainSearchParams,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Toaster } from "@/components/ui/sonner";
import { ThemeApplier } from "@/components/ThemeApplier";
import { supabase } from "@/integrations/supabase/client";
import { useCatalogRealtime } from "@/data/catalog.realtime";
import { useAccessLog } from "@/hooks/useAccessLog";
import { settingsQueryOptions } from "@/data/settings.api";
import { WorkflowProvider } from "@/components/catalog/WorkflowProvider";
import { PublicCatalogShell } from "@/components/catalog/PublicCatalogShell";
import { HomeScreenInvite } from "@/components/HomeScreenInvite";
import { SCHEME_BOOT_SCRIPT } from "@/lib/colorScheme";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Mã đại lý cấp 1 (?dl=<mã>) đi theo mọi liên kết trong catalog, để người nhận link
  // xem tiếp hoặc gửi lại trang con vẫn ra đúng nút tư vấn của đại lý đó.
  validateSearch: (search: Record<string, unknown>): { dl?: string } => {
    const dl = search["dl"];
    return typeof dl === "string" && dl ? { dl } : {};
  },
  search: { middlewares: [retainSearchParams(["dl"])] },
  // Nạp cấu hình giao diện (ảnh bìa, màu sắc) ngay từ server để khách và admin
  // thấy giao diện GIỐNG HỆT NHAU ở lần vẽ đầu tiên. Lỗi mạng không làm sập trang.
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(settingsQueryOptions).catch(() => null),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#09090b" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "SK" },
      { title: "Báo giá phụ kiện ô tô | SK Ambient Light" },
      {
        name: "description",
        content: "Xem báo giá đèn nội thất, đèn trần sao, loa treble và phụ kiện theo đúng hãng xe, đời xe. Nhắn Zalo để được tư vấn.",
      },
      { name: "author", content: "SK" },
      { property: "og:title", content: "Báo giá phụ kiện ô tô | SK Ambient Light" },
      {
        property: "og:description",
        content: "Xem báo giá đèn nội thất, đèn trần sao, loa treble và phụ kiện theo đúng hãng xe, đời xe. Nhắn Zalo để được tư vấn.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@skambientlight" },
    ],
    scripts: [
      // Áp lựa chọn sáng/tối của khách trước khi vẽ để không bị nháy màu.
      { children: SCHEME_BOOT_SCRIPT },
      // Google Analytics 4 (SK Light, dùng chung một ID cho mọi subdomain sklight.vn)
      { src: "https://www.googletagmanager.com/gtag/js?id=G-EJEG49VGVF", async: true },
      {
        children:
          "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-EJEG49VGVF');",
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "manifest", href: "/manifest.json" },
      { rel: "apple-touch-icon", href: "/icon-192.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" className="dark" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // Đồng bộ thời gian thực: khi dữ liệu catalog đổi, chỉ làm mới đúng phần bị ảnh hưởng.
  useCatalogRealtime(queryClient);
  // Ghi nhật ký truy cập của tài khoản đã đăng nhập (quản trị viên xem trong Cài đặt chuyên sâu).
  useAccessLog();
  // Trang quản trị dùng toàn bộ chiều rộng màn hình (desktop), không dùng khung mobile 480px.
  const isFullWidth = pathname.startsWith("/admin") || pathname.startsWith("/auth");
  const isCatalog = pathname === "/" || pathname.startsWith("/c/") || pathname.startsWith("/chia-se/") || pathname === "/yeu-thich";

  // Đăng nhập/đăng xuất làm thay đổi quyền xem giá nhập → nạp lại dữ liệu catalog.
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      // queryClient.clear() huỷ các truy vấn đang chạy → useSuspenseQuery ném
      // CancelledError và làm trắng trang. Chỉ cần đánh dấu dữ liệu cũ và nạp lại.
      queryClient.invalidateQueries();
      void router.invalidate();
    });
    return () => sub.subscription.unsubscribe();
  }, [queryClient, router]);

  // Offline nhẹ: chỉ ở bản production, và không bao giờ làm hỏng trang nếu trình duyệt từ chối.
  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sk-sw.js", { scope: "/" }).catch(() => {});
  }, []);

  // Nếu người dùng KHÔNG chọn "ghi nhớ đăng nhập", phiên chỉ tồn tại trong lần mở trình duyệt này.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (localStorage.getItem("autodeco.remember") !== "0") return;
    if (sessionStorage.getItem("autodeco.session") === "1") return;
    sessionStorage.setItem("autodeco.session", "1");
    void supabase.auth.signOut();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <WorkflowProvider>
      <ThemeApplier />
      <HomeScreenInvite />
      {isCatalog ? (
        <PublicCatalogShell pathname={pathname}>
          <Outlet />
        </PublicCatalogShell>
      ) : isFullWidth ? (
        <div className="min-h-screen bg-background">
          {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
          <Outlet />
        </div>
      ) : (
        <>
          {/* Điện thoại/tablet: khung 480px như cũ. Desktop: khung app nổi trên nền gradient. */}
          <div className="min-h-screen lux-ambient lg:flex lg:items-start lg:justify-center lg:bg-[radial-gradient(120%_120%_at_50%_0%,color-mix(in_oklab,var(--brand)_18%,var(--background))_0%,var(--background)_60%)] lg:py-8">
            <div className="mx-auto min-h-screen w-full max-w-[480px] bg-background pb-10 shadow-sm lg:min-h-[calc(100vh-4rem)] lg:overflow-hidden lg:rounded-[28px] lg:pb-16 lg:lux-frame">
              <Outlet />
            </div>
          </div>
          <footer className="fixed bottom-0 left-1/2 z-50 w-full max-w-[480px] -translate-x-1/2 border-t border-border bg-background py-2.5 text-center text-[11px] font-medium tracking-wide text-muted-foreground lg:bottom-8 lg:rounded-b-[28px] lg:border-x">
            ~ Sản phẩm do SK Ambient Light Luxury phát triển ~
          </footer>
        </>
      )}
      </WorkflowProvider>
      <Toaster position="top-center" />
    </QueryClientProvider>
  );
}
