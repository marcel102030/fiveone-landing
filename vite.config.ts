import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // base "/" gera caminhos absolutos (/assets/...) — necessário para rotas
  // aninhadas como /insights/:slug e /cursos/apologetica funcionarem em
  // acesso direto. Com "" (relativo), ./assets quebrava em sub-rotas.
  base: "/",
  build: {
    rollupOptions: {
      output: {
        // "v2-": em 30/12/2026 a CDN guardou o index.html no lugar de um .js por
        // 1 ano. Trocar o prefixo dá nomes novos e abandona cópias ruins.
        entryFileNames: "assets/v2-[name]-[hash].js",
        chunkFileNames: "assets/v2-[name]-[hash].js",
        assetFileNames: "assets/v2-[name]-[hash][extname]",
      },
    },
  },
  server: {
    proxy: {
      "/api": {
        // Permite trocar o alvo do proxy via env ao desenvolver.
        // Ex.: VITE_API_TARGET=http://127.0.0.1:8788 para usar wrangler pages dev
        target: process.env.VITE_API_TARGET || "https://fiveonemovement.com",
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
