import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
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
      },
    },
  },
}));
