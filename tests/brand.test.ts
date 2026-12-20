import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { darkColors } from "@doctiling/brand";

const css = fs.readFileSync(path.resolve(__dirname, "../src/styles.css"), "utf8");
const v = (name: string) => new RegExp(`--color-${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(css)?.[1]?.toUpperCase();

describe("tema noche = @doctiling/brand darkColors (FR-007)", () => {
  const pairs: [string, keyof typeof darkColors][] = [
    ["bg", "background"], ["ink", "foreground"], ["card", "card"], ["primary", "primary"],
    ["primary-ink", "primaryForeground"], ["secondary", "secondary"], ["muted", "muted"],
    ["muted-ink", "mutedForeground"], ["sand", "accent"], ["alert", "destructive"], ["line", "border"],
  ];
  for (const [css, token] of pairs) {
    it(`--color-${css} = ${token}`, () => expect(v(css)).toBe(darkColors[token].toUpperCase()));
  }

  it("components never hard-code a colour outside the palette", () => {
    const allowed = new Set([...Object.values(darkColors), "#303E3C", "#263234", "#8FA0AE", "#3A4E61", "#798A75", "#B0B7A8", "#BE4037"].map((x) => x.toUpperCase()));
    const dir = path.resolve(__dirname, "../src");
    const files = fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => /\.(tsx?|css)$/.test(f));
    const stray: string[] = [];
    for (const f of files) {
      for (const m of fs.readFileSync(path.join(dir, f), "utf8").matchAll(/#[0-9A-Fa-f]{6}\b/g)) {
        if (!allowed.has(m[0].toUpperCase())) stray.push(`${f}: ${m[0]}`);
      }
    }
    expect(stray).toEqual([]);
  });
});
