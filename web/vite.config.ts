import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import fs from "node:fs";
import path from "node:path";

// In dev, serve ../data and ../config.json (the files the engine pushes) as if they were next to the page.
function repoData(): Plugin {
  const root = path.resolve(__dirname, "..");
  return {
    name: "repo-data",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = (req.url || "").split("?")[0];
        if (url.startsWith("/data/") || url === "/config.json") {
          const file = path.join(root, decodeURIComponent(url));
          if (file.startsWith(root) && fs.existsSync(file)) {
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            fs.createReadStream(file).pipe(res);
            return;
          }
        }
        next();
      });
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss(), repoData()],
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  build: {
    target: "es2020",
    cssCodeSplit: true,
  },
});
