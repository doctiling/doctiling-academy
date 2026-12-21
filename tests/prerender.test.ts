import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { allRoutes, getLesson } from "../src/content";

// US4 / SC-003. Runs over dist/ when the build exists (the gate builds before testing it: see harness.config.json).
const dist = path.resolve(__dirname, "../dist");
const built = fs.existsSync(path.join(dist, "sitemap.xml"));

describe.skipIf(!built)("pre-rendered dist/ (US4)", () => {
  const read = (url: string) => fs.readFileSync(url === "/" ? path.join(dist, "index.html") : path.join(dist, `${url.slice(1)}.html`), "utf8");

  it("every route has its own HTML with title, description, canonical and visible content", () => {
    for (const url of allRoutes()) {
      const html = read(url);
      expect(html, url).toMatch(/<title>[^<]+<\/title>/);
      expect(html, url).toMatch(/<meta name="description" content="[^"]+"/);
      expect(html, url).toContain(`<link rel="canonical" href="https://doctiling.academy${url === "/" ? "/" : url}"`);
      expect(html, url).not.toContain("<!--app-->");
      expect(html, url).toMatch(/<h1[^>]*>/);
    }
  });

  it("lesson HTML contains the lesson text without JavaScript", () => {
    const l = getLesson("rag-en-una-leccion")!;
    const html = read(`/lecciones/${l.id}`);
    expect(html).toContain(l.concepts[0].term);
    expect(html).toContain("Así lo hace Doctiling");
    expect(html).toContain("La lección, por escrito");
    expect(html).toContain('<script type="application/json" id="lesson-extra">');
    // Shared links preview the lesson's illustration, and the file is there.
    expect(html).toContain(`content="https://doctiling.academy/img/lecciones/og/${l.id}.jpg"`);
    expect(fs.existsSync(path.join(dist, `img/lecciones/og/${l.id}.jpg`))).toBe(true);
  });

  it("pathways carry Course JSON-LD", () => {
    expect(read("/rutas/fundamentos")).toContain('"@type":"Course"');
  });

  it("sitemap lists every route; robots points to it; 404 is noindex", () => {
    const sm = fs.readFileSync(path.join(dist, "sitemap.xml"), "utf8");
    for (const url of allRoutes()) expect(sm).toContain(`<loc>https://doctiling.academy${url}</loc>`);
    expect(fs.readFileSync(path.join(dist, "robots.txt"), "utf8")).toContain("Sitemap: https://doctiling.academy/sitemap.xml");
    expect(fs.readFileSync(path.join(dist, "404.html"), "utf8")).toContain('content="noindex"');
  });
});
