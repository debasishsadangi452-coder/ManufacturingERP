import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      // One pre-rendered HTML shell per ad-group landing page. Each ships its
      // own title/meta/JSON-LD and crawlable body copy; vercel.json rewrites
      // the clean URL to the matching file.
      input: {
        main: path.resolve(__dirname, "index.html"),
        firstTimeErp: path.resolve(__dirname, "erp-for-first-time-buyers.html"),
        replaceLegacyErp: path.resolve(__dirname, "replace-legacy-erp.html"),
        // Spanish. Language is a path prefix on the same domain, so each
        // translated page needs its own pre-rendered shell for crawlers that
        // do not execute JavaScript. Vite keeps the es/ directory in dist.
        esMain: path.resolve(__dirname, "es/index.html"),
        esFirstTimeErp: path.resolve(__dirname, "es/erp-for-first-time-buyers.html"),
        esReplaceLegacyErp: path.resolve(__dirname, "es/replace-legacy-erp.html"),
        // Mexican Spanish
        esMxMain: path.resolve(__dirname, "es-mx/index.html"),
        esMxFirstTimeErp: path.resolve(__dirname, "es-mx/erp-for-first-time-buyers.html"),
        esMxReplaceLegacyErp: path.resolve(__dirname, "es-mx/replace-legacy-erp.html"),
        // Brazilian Portuguese
        ptBrMain: path.resolve(__dirname, "pt-br/index.html"),
        ptBrFirstTimeErp: path.resolve(__dirname, "pt-br/erp-for-first-time-buyers.html"),
        ptBrReplaceLegacyErp: path.resolve(__dirname, "pt-br/replace-legacy-erp.html"),
        // French
        frMain: path.resolve(__dirname, "fr/index.html"),
        frFirstTimeErp: path.resolve(__dirname, "fr/erp-for-first-time-buyers.html"),
        frReplaceLegacyErp: path.resolve(__dirname, "fr/replace-legacy-erp.html"),
        // Japanese
        jaMain: path.resolve(__dirname, "ja/index.html"),
        jaFirstTimeErp: path.resolve(__dirname, "ja/erp-for-first-time-buyers.html"),
        jaReplaceLegacyErp: path.resolve(__dirname, "ja/replace-legacy-erp.html"),
        // Korean
        koMain: path.resolve(__dirname, "ko/index.html"),
        koFirstTimeErp: path.resolve(__dirname, "ko/erp-for-first-time-buyers.html"),
        koReplaceLegacyErp: path.resolve(__dirname, "ko/replace-legacy-erp.html"),
      },
    },
  },
}));
