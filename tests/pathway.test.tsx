import { describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { renderAt } from "./render";
import { lessonsOf, pathways } from "../src/content";
import { STORAGE_KEY } from "../src/progress";

const p = pathways[0];
const ids = lessonsOf(p).map((l) => l.id);

describe("pathway map (US2)", () => {
  it("draws one node per lesson, in content order, each linking to its lesson", () => {
    renderAt(`/rutas/${p.id}`);
    const nodes = screen.getAllByTestId("map-node");
    expect(nodes.map((n) => n.querySelector("a")!.getAttribute("href"))).toEqual(ids.map((id) => `/lecciones/${id}`));
    for (const m of p.modules) expect(screen.getByText(new RegExp(`· ${m.title}$`))).toBeInTheDocument();
  });

  it("marks done, next and pending; lessons are never locked", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ done: [ids[0], ids[1]] }));
    renderAt(`/rutas/${p.id}`);
    await waitFor(() => expect(screen.getAllByTestId("map-node")[0]).toHaveAttribute("data-state", "hecha"));
    const states = screen.getAllByTestId("map-node").map((n) => n.dataset.state);
    expect(states.slice(0, 3)).toEqual(["hecha", "hecha", "siguiente"]);
    expect(states.slice(3).every((s) => s === "pendiente")).toBe(true);
    expect(screen.getAllByTestId("map-node").every((n) => n.querySelector("a[href]"))).toBe(true);
  });

  it("earns the badge when every lesson is done", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ done: ids }));
    renderAt(`/rutas/${p.id}`);
    await waitFor(() => expect(screen.getByTestId("badge")).toHaveAttribute("data-earned", "true"));
    expect(screen.getByText(/¡Ganada!/)).toBeInTheDocument();
  });

  it("unknown pathway → 404 page", () => {
    renderAt("/rutas/no-existe");
    expect(screen.getByText("404")).toBeInTheDocument();
  });
});
