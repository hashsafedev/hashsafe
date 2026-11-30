// builds the webgl islands (react bits, from the shared workspace in ~/.claude/tools/react-bits) into web/.islands
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { resolve } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
const here = fileURLToPath(new URL(".", import.meta.url));
const RB = resolve(homedir(), ".claude/tools/react-bits/src");
export default defineConfig({
  root: here,
  base: "/islands/",
  logLevel: "warn",
  plugins: [react(), tailwind()],
  resolve: { alias: { "@rb": RB + "/components/react-bits", "@": RB } },
  build: {
    outDir: resolve(here, "../../.islands"), emptyOutDir: true, cssCodeSplit: false, sourcemap: false, chunkSizeWarningLimit: 1400,
    rollupOptions: {
      input: { islands: resolve(here, "main.tsx") },
      output: { entryFileNames: "[name].js", chunkFileNames: "[name]-[hash].js", assetFileNames: "[name][extname]" },
    },
  },
});
