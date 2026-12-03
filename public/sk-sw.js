/*
 * Offline nhẹ cho catalog công khai (đại lý mở lại danh sách khi mất sóng ở garage/hầm xe).
 * Chủ ý GIỚI HẠN:
 *  - Chỉ GET cùng nguồn cho tệp /assets/* (có hash, bất biến), ảnh, và trang công khai đã từng mở.
 *  - Không bao giờ lưu dữ liệu Supabase/API/đăng nhập (khác nguồn, không phải ảnh) và không lưu /auth, /admin.
 *  - Trang HTML: mạng trước (luôn thấy bản mới khi có sóng), cache chỉ là phương án dự phòng.
 *  - Mỗi nhóm cache có trần số mục để không phình dung lượng điện thoại.
 */
const VERSION = "v1";
const ASSETS = `sk-assets-${VERSION}`;
const IMAGES = `sk-images-${VERSION}`;
const PAGES = `sk-pages-${VERSION}`;
const KEEP = new Set([ASSETS, IMAGES, PAGES]);
const LIMITS = { [IMAGES]: 80, [PAGES]: 25 };
const OFFLINE_URL = "/offline.html";
const PUBLIC_PAGE = /^\/(?:$|c\/|chia-se\/|yeu-thich$)/;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(PAGES).then((cache) => cache.add(OFFLINE_URL)).catch(() => {}).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.allSettled(
        names.filter((n) => /^(?:sk-|autodeco-)/.test(n) && !KEEP.has(n)).map((n) => caches.delete(n)),
      );
      await self.clients.claim();
    })(),
  );
});

async function trim(name) {
  const max = LIMITS[name];
  if (!max) return;
  const cache = await caches.open(name);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

async function put(name, request, response) {
  if (!response || (response.status !== 200 && response.type !== "opaque")) return;
  const cache = await caches.open(name);
  await cache.put(request, response.clone());
  void trim(name);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;

  // Tệp build có hash: cache trước, không bao giờ đổi nội dung.
  if (sameOrigin && url.pathname.startsWith("/assets/")) {
    event.respondWith(
      caches.match(request).then(
        (hit) => hit || fetch(request).then((res) => (put(ASSETS, request, res), res)),
      ),
    );
    return;
  }

  // Ảnh sản phẩm (cả nguồn ngoài): hiện bản đã lưu ngay, đồng thời làm mới nền.
  if (request.destination === "image") {
    event.respondWith(
      caches.match(request).then((hit) => {
        const refresh = fetch(request)
          .then((res) => (put(IMAGES, request, res), res))
          .catch(() => hit);
        return hit || refresh;
      }),
    );
    return;
  }

  // Trang công khai: mạng trước, rớt mạng thì dùng bản đã mở, cuối cùng là trang báo offline.
  if (request.mode === "navigate" && sameOrigin && PUBLIC_PAGE.test(url.pathname)) {
    event.respondWith(
      fetch(request)
        .then((res) => (put(PAGES, request, res), res))
        .catch(async () => (await caches.match(request)) || (await caches.match(OFFLINE_URL)) || Response.error()),
    );
  }
});
