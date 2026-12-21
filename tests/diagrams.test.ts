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

describe("diagrams as text (fallback and what search engines read)", () => {
  it("every diagram turns into readable lines, with no mermaid syntax left", async () => {
    const { mermaidToText } = await import("../src/mermaidText");
    const bad: string[] = [];
    let n = 0;
    for (const l of academy.lessons) {
      for (const s of getLessonExtra(l.id)!.article) for (const b of s.blocks) {
        const code = b.type === "mermaid" ? b.code : b.type === "diagram" ? b.mermaid : null;
        if (!code) continue;
        n++;
        const lines = mermaidToText(code);
        const txt = lines.join("\n");
        if (!lines.length || /-->|->>|<br|\|"|\["|"\]|\(\[|\]\)|:::|flowchart|sequenceDiagram|participant /.test(txt)) bad.push(`${l.id} «${(b as { title?: string }).title}»:\n${txt}`);
      }
    }
    expect(n).toBeGreaterThan(100);
    expect(bad).toEqual([]);
  });

  it("reads a flowchart and a sequence the way a person would", async () => {
    const { mermaidToText } = await import("../src/mermaidText");
    expect(mermaidToText('flowchart LR\nA["Bloque muy grande<br/>10 páginas"] -->|"el vector promedia"| B["Se diluye"]')).toEqual([
      "Bloque muy grande — 10 páginas → el vector promedia → Se diluye",
    ]);
    expect(mermaidToText("sequenceDiagram\nparticipant U as Usuario\nparticipant A as Agente\nU->>A: pregunta\nNote over A: busca\nA-->>U: responde")).toEqual([
      "Usuario → Agente: pregunta", "Nota: busca", "Agente → Usuario: responde",
    ]);
  });
});
