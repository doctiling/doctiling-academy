import { describe, expect, it, vi } from "vitest";
import { STORAGE_KEY, pathwayProgress, readDone, writeDone } from "../src/progress";

describe("progress in localStorage (FR-005)", () => {
  it("round-trips the completed lessons", () => {
    writeDone(new Set(["a", "b"]));
    expect([...readDone()].sort()).toEqual(["a", "b"]);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual({ done: ["a", "b"] });
  });

  it("survives corrupt data", () => {
    localStorage.setItem(STORAGE_KEY, "{not json");
    expect(readDone().size).toBe(0);
  });

  it("works without storage (strict private mode)", () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("denied"); });
    expect(() => writeDone(new Set(["a"]))).not.toThrow();
    expect(readDone().size).toBe(0);
    spy.mockRestore();
  });

  it("computes percent, next lesson and badge", () => {
    expect(pathwayProgress(["a", "b", "c", "d"], new Set(["a", "b"]))).toMatchObject({ percent: 50, nextId: "c", earned: false });
    expect(pathwayProgress(["a", "b"], new Set(["a", "b"]))).toMatchObject({ percent: 100, nextId: undefined, earned: true });
  });
});
