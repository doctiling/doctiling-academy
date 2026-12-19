import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderAt } from "./render";
import { pathways } from "../src/content";
import { STORAGE_KEY } from "../src/progress";

describe("home (US1)", () => {
  it("shows the hero, one card per pathway and the first-pathway CTA", () => {
    renderAt("/");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Aprende IA/);
    expect(screen.getAllByTestId("pathway-card")).toHaveLength(pathways.length);
    expect(screen.getByRole("link", { name: `Empieza por ${pathways[0].badge.name}` })).toHaveAttribute("href", `/rutas/${pathways[0].id}`);
  });

  it("shows progress and «Continuar» to the next pending lesson", async () => {
    const first = pathways[0];
    const [a, b] = first.modules[0].lessons;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ done: [a] }));
    renderAt("/");
    const card = screen.getAllByTestId("pathway-card")[0];
    const link = await within(card).findByRole("link", { name: /Continuar/ });
    expect(link).toHaveAttribute("href", `/lecciones/${b}`);
  });

  it("product links carry utm_source=academy (FR-008)", () => {
    renderAt("/");
    const cta = screen.getByRole("link", { name: /Pruébalo gratis/ });
    expect(cta.getAttribute("href")).toMatch(/^https:\/\/www\.doctiling\.app\/\?utm_source=academy&utm_medium=cta&utm_campaign=home$/);
  });
});
