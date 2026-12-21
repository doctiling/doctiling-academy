import { describe, expect, it } from "vitest";
import raw from "../content/academy.json";
// @ts-expect-error plain ESM script without types
import { validate } from "../scripts/validate-content.mjs";

const clone = () => structuredClone(raw) as typeof raw;

describe("content/academy.json (FR-001)", () => {
  it("is valid", () => {
    expect(validate(raw)).toEqual([]);
  });

  it("the first pathway is complete: every lesson has concepts, Doctiling and a quiz (SC-004)", () => {
    const first = raw.pathways[0];
    const ids = first.modules.flatMap((m) => m.lessons);
    expect(ids.length).toBeGreaterThanOrEqual(8);
    for (const id of ids) {
      const l = raw.lessons.find((x) => x.id === id)!;
      expect(l.concepts.length, id).toBeGreaterThanOrEqual(2);
      expect(l.quiz, id).toBeTruthy();
    }
  });

  it("rejects a repeated lesson id", () => {
    const c = clone();
    c.lessons.push({ ...c.lessons[0] });
    expect(validate(c).join("\n")).toMatch(/id repetido/);
  });

  it("rejects an orphan lesson", () => {
    const c = clone();
    c.lessons.push({ ...c.lessons[0], id: "huerfana" });
    expect(validate(c).join("\n")).toMatch(/huérfana/);
  });

  it("rejects a missing prerequisite", () => {
    const c = clone();
    c.lessons[1].requires = ["no-existe"];
    expect(validate(c).join("\n")).toMatch(/no existe/);
  });

  it("rejects a malformed YouTube id", () => {
    const c = clone();
    (c.lessons[0] as { videoId: string | null }).videoId = "https://youtu.be/abc";
    expect(validate(c).join("\n")).toMatch(/videoId/);
  });

  it("rejects a malformed annex (demo) YouTube id", () => {
    const c = clone();
    (c.lessons[0] as { demoVideoId?: string | null }).demoVideoId = "demo";
    expect(validate(c).join("\n")).toMatch(/demoVideoId/);
  });

  it("rejects a quiz answer out of range", () => {
    const c = clone();
    c.lessons[0].quiz!.answer = 9;
    expect(validate(c).join("\n")).toMatch(/quiz.answer/);
  });

  it("rejects doctiling.com anywhere", () => {
    const c = clone();
    c.lessons[0].resources = [{ title: "x", url: "https://doctiling.com" }];
    expect(validate(c).join("\n")).toMatch(/doctiling\.com/);
  });
});
