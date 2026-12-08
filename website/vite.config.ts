import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages project sites are served from a sub-path. Set VITE_BASE
// (e.g. "/bootjey/") in CI; local dev uses "/".
const base = process.env.VITE_BASE ?? "/";

export default defineConfig({
  base,
  plugins: [react()],
  server: {
    fs: {
      // Docs are authored once in /docs and rendered by the site.
      allow: ["..", "../.."],
    },
  },
  build: {
    target: "es2020",
    sourcemap: false,
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
