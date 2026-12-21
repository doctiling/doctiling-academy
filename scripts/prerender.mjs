#!/usr/bin/env node
// FR-006: writes one HTML per route from the SSR bundle, plus 404.html, sitemap.xml and robots.txt.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const template = fs.readFileSync(path.join(dist, "index.html"), "utf8");
if (!template.includes("<!--app-->") || !template.includes("<!--head-->")) {
  console.error("dist/index.html sin los marcadores <!--app--> / <!--head-->: ¿ya se pre-renderizó?");
  process.exit(1);
}
const { render, allRoutes, appRoutes, site } = await import(pathToFileURL(path.join(root, "dist-ssr/entry-server.js")).href);

const page = (url) => {
  const { html, head } = render(url);
  return template.replace("<!--head-->", head).replace("<!--app-->", html);
};

const routes = allRoutes();
for (const url of [...routes, ...appRoutes()]) {
  // `rutas/x.html`: Vercel (cleanUrls) and `vite preview` both serve it at /rutas/x.
  const file = url === "/" ? path.join(dist, "index.html") : path.join(dist, `${url.slice(1)}.html`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, page(url));
}
fs.writeFileSync(path.join(dist, "404.html"), page("/404"));

const today = new Date().toISOString().slice(0, 10);
const base = site.url.replace(/\/$/, "");
fs.writeFileSync(
  path.join(dist, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes
    .map((u) => `  <url><loc>${base}${u === "/" ? "/" : u}</loc><lastmod>${today}</lastmod></url>`)
    .join("\n")}\n</urlset>\n`,
);
fs.writeFileSync(path.join(dist, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`);
fs.rmSync(path.join(root, "dist-ssr"), { recursive: true, force: true });
console.log(`pre-renderizadas ${routes.length} rutas + 404, sitemap.xml, robots.txt`);
