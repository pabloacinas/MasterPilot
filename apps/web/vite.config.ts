import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [tailwindcss()],
  server: {
    proxy: { "/api": "http://127.0.0.1:8787" },
    host: "127.0.0.1",
    port: 5173,
    strictPort: true
  }
});
