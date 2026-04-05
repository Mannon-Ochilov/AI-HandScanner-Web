import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import * as path from "path";
// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [{ find: "@", replacement: path.resolve(__dirname, "src") }],
  },
  optimizeDeps: {
    exclude: ["js-big-decimal"],
  },
  build: {
    sourcemap: false,
    outDir: "frontend",
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) {
            return id
              .toString()
              .split("node_modules/")[1]
              .split("/")[0]
              .toString();
          }
        },
        chunkFileNames: "static/js/frontend/kids-[hash].js",
        entryFileNames: "static/js/frontend/kids-[hash].js",

        assetFileNames: ({ name }) => {
          // if (/\.(gif|jpe?g|png|svg)$/.test(name ?? "")) {
          //   return "static/images/[name]-[hash][extname]";
          // }

          if (/\.css$/.test(name ?? "")) {
            return "static/css/frontend/kids-[hash][extname]";
          }

          // default value
          // ref: https://rollupjs.org/guide/en/#outputassetfilenames
          return "static/media/frontend/[name]-[hash][extname]";
        },
      },
    },
  },
  server: {
    host: "0.0.0.0",
    port: 3000,
  },
});
