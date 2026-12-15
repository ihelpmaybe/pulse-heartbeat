import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/** Local desk default; CI sets VITE_BASE=/pulse-heartbeat/viz/ for Pages. */
const base = process.env.VITE_BASE || "/viz/";

export default defineConfig({
  base,
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    port: 5188,
    strictPort: true,
  },
  preview: {
    host: "127.0.0.1",
    port: 5188,
  },
  build: {
    outDir: "../public/viz",
    emptyOutDir: true,
    sourcemap: false,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "react",
              test: /node_modules[\\/](react|react-dom|react-router-dom)[\\/]/,
            },
            { name: "viem", test: /node_modules[\\/]viem[\\/]/ },
          ],
        },
      },
    },
  },
});
