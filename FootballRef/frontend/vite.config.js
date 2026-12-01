import { defineConfig } from "vite";

export default defineConfig({
  server: {
    port: 5173,
    open: true, // otvori browser automatski na http://localhost:5173
    // API je za browser na istoj adresi, pa kolacic prijave radi bez CORS-a
    proxy: { "/api": "http://localhost:5015" },
  },
});
