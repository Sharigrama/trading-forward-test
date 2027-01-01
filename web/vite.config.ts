import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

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

// sw.js: the worker with this build's file names in it (a new build = a new worker = the phone fetches the new files)
function worker(): Plugin {
  return {
    name: "worker",
    apply: "build",
    generateBundle(_, bundle) {
      const files = [...Object.keys(bundle).filter((f) => f !== "index.html" && !/cyrillic|greek|vietnamese|math|symbols/.test(f)),
        "icon-192.png", "badge-96.png", "manifest.webmanifest"].sort();
      const src = fs.readFileSync(path.resolve(__dirname, "sw-template.js"), "utf8");
      const html = fs.readFileSync(path.resolve(__dirname, "index.html"), "utf8");
      const build = createHash("sha256").update(files.join("|") + src + html).digest("hex").slice(0, 12);
      this.emitFile({ type: "asset", fileName: "sw.js", source: src.replace("__BUILD__", build).replace("__FILES__", JSON.stringify(files)) });
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss(), repoData(), worker()],
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  build: {
    target: "es2020",
    cssCodeSplit: true,
  },
});
