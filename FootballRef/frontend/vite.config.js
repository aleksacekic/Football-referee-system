import { defineConfig } from "vite";

// Svaka stranica je poseban HTML, pa nova mora da se doda i ovde.
const PAGES = ["index", "dashboard", "match", "profile", "club-representative"];

export default defineConfig({
  build: {
    rolldownOptions: { input: PAGES.map((page) => `${page}.html`) },
  },
  server: {
    port: 5173,
    open: true, // otvori browser automatski na http://localhost:5173
    // API je za browser na istoj adresi, pa kolacic prijave radi bez CORS-a
    proxy: { "/api": "http://localhost:5015" },
  },
});
