/// <reference types="node" />
import { resolve } from "node:path";
import { defineConfig } from "vite";

// Two self-contained ES modules (Lit bundled in, no shared chunks, no hashes):
//   vite build --mode panel  -> chore-nag-panel.js
//   vite build --mode card   -> chore-nag-card.js
// A single multi-entry Rollup build would split shared code into a hashed chunk,
// so each bundle is built separately. The output dir is never emptied, which keeps
// dist/.gitkeep; the fixed file names are simply overwritten.
const ENTRIES: Record<string, string> = {
  panel: "src/panel.ts",
  card: "src/card.ts",
};

export default defineConfig(({ mode }) => {
  const name = ENTRIES[mode] ? mode : "panel";
  return {
    build: {
      outDir: resolve(__dirname, "../custom_components/chore_nag/frontend/dist"),
      emptyOutDir: false,
      target: "es2021",
      minify: true,
      sourcemap: false,
      reportCompressedSize: false,
      lib: {
        entry: resolve(__dirname, ENTRIES[name]),
        formats: ["es"],
        fileName: () => `chore-nag-${name}.js`,
      },
      rollupOptions: {
        output: { inlineDynamicImports: true },
      },
    },
  };
});
