# SK Light Catalog

Catalog sản phẩm SK Ambient Light (TanStack Start + React + Supabase), triển khai trên Vercel.

## Chạy trên máy

```sh
bun install
bun run dev      # http://localhost:8080
bun run build
bun test src
```

Biến môi trường cần có: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (phía trình duyệt),
`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (phía máy chủ). Không commit file `.env`.

Xem thêm tài liệu trong thư mục `docs/`.
