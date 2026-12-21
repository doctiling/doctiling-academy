// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import mermaid from "mermaid";
import { academy } from "../src/content";
import { getLessonExtra } from "../src/lessonExtra";

// Every diagram of the written lessons must draw: a syntax error would leave the reader with the text fallback.
describe("lesson diagrams (mermaid)", () => {
  mermaid.initialize({ startOnLoad: false });
  const all = academy.lessons.flatMap((l) =>
    getLessonExtra(l.id)!.article.flatMap((s) =>
      s.blocks.flatMap((b) =>
        b.type === "mermaid" ? [{ where: `${l.id} › ${s.title} › ${b.title}`, code: b.code }]
          : b.type === "diagram" && b.mermaid ? [{ where: `${l.id} › ${s.title} › ${b.title}`, code: b.mermaid }] : [],
      ),
    ),
  );

  it("there are diagrams to draw", () => expect(all.length).toBeGreaterThan(30));

  it.each(all)("$where parses", async ({ code }) => {
    await expect(mermaid.parse(code)).resolves.toBeTruthy();
  });
});
