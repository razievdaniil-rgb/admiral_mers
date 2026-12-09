import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: "/",
  define: {
    "import.meta.env.VITE_CMS_MODE": JSON.stringify(
      mode === "hosting" ? "api" : "static",
    ),
  },
  build: {
    sourcemap: false,
    rollupOptions: { input: { site: "index.html", admin: "admin/index.html" } },
  },
  server: {
    proxy: {
      "/api": "http://127.0.0.1:8087",
      "/uploads": "http://127.0.0.1:8087",
    },
  },
}));
