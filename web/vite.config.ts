import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    open: true,
    proxy: {
      "/api": "http://127.0.0.1:3789",
    },
    watch: {
      // Windows 上 chokidar 偶发漏事件，轮询保证 HMR 可靠
      usePolling: true,
      interval: 300,
    },
  },
});
