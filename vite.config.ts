import { defineConfig, loadEnv, type PluginOption } from "vite";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";
import viteReact from "@vitejs/plugin-react";
import { existsSync, rmSync } from "node:fs";
import { resolve } from "node:path";

// Build production (Vercel hoặc VITE_IMMERSIVE_DEMO=off): loại file demo khỏi bản build.
const stripDemo = process.env["VERCEL"] === "1" || process.env["VITE_IMMERSIVE_DEMO"] === "off";
const demoStripPlugin = {
  name: "sk-strip-immersive-demo",
  apply: "build" as const,
  closeBundle() {
    if (!stripDemo) return;
    for (const dir of ["dist", "dist/client", ".output/public", ".vercel/output/static"]) {
      const p = resolve(process.cwd(), dir, "demo");
      if (existsSync(p)) rmSync(p, { recursive: true, force: true });
    }
  },
};

export default defineConfig(({ command, mode }) => {
  // Đưa mọi biến VITE_* vào import.meta.env (kể cả khi chạy SSR).
  const define: Record<string, string> = {};
  for (const [key, value] of Object.entries(loadEnv(mode, process.cwd(), "VITE_"))) {
    define[`import.meta.env.${key}`] = JSON.stringify(value);
  }

  const plugins: PluginOption[] = [
    tailwindcss(),
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    tanstackStart({
      // Không cho code phía trình duyệt import file trong thư mục server.
      importProtection: {
        behavior: "error",
        client: { files: ["**/server/**"], specifiers: ["server-only"] },
      },
      // Dùng src/server.ts (bọc lỗi SSR) làm server entry.
      server: { entry: "server" },
    }),
  ];
  // Trên Vercel, nitro tự nhận preset "vercel"; build ở máy khác mặc định ra Cloudflare.
  if (command === "build") plugins.push(nitro({ defaultPreset: "cloudflare-module" }));
  plugins.push(viteReact(), demoStripPlugin);

  return {
    define,
    css: { transformer: "lightningcss" },
    resolve: {
      alias: { "@": `${process.cwd()}/src` },
      dedupe: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
        "@tanstack/react-query",
        "@tanstack/query-core",
      ],
    },
    optimizeDeps: {
      include: [
        "react",
        "react-dom",
        "react-dom/client",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
      ],
    },
    server: { host: "::", port: 8080 },
    plugins,
  };
});
